import { UnauthorizedException, VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { expect, it, vi } from 'vitest';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { AuthService } from '../auth/auth.service.js';
import { NotificationService } from '../notification/notification.service.js';

it('scopes customer tickets and allows resolution only with support write permission', async () => {
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('DATABASE_URL', 'postgresql://socialone_app:fixture@127.0.0.1:5432/socialone_db');
  vi.stubEnv('DATABASE_SSL_MODE', 'disable');
  vi.stubEnv('MFA_ENCRYPTION_KEY', 'A'.repeat(43));
  vi.stubEnv('LOG_LEVEL', 'silent');
  const id = '00000000-0000-4000-8000-000000000098';
  const assigneeId = '00000000-0000-4000-8000-000000000099';
  const assignee = { id: assigneeId, username_normalized: 'fixture-staff' };
  const ticket = { id, user_id: 'customer', status: 'open', priority: 'normal', assignee_id: null as string | null, updated_at: new Date() };
  const assetId = '00000000-0000-4000-8000-000000000097';
  const history = [
    { id: 'first', author_type: 'customer', body: 'Initial issue', created_at: new Date(), fromSupportTicketAttachmentsMessageId: [
      { relatedAssetId: { id: assetId, mime_type: 'image/png', byte_size: 123n } },
    ] },
    { id: 'second', author_type: 'staff', body: 'Fixture follow-up', created_at: new Date(), fromSupportTicketAttachmentsMessageId: [] },
  ];
  const publicHistory = [
    { id: 'first', author_type: 'customer', body: 'Initial issue', created_at: history[0].created_at.toISOString(), attachments: [
      { id: assetId, mime_type: 'image/png', byte_size: '123' },
    ] },
    { id: 'second', author_type: 'admin', body: 'Fixture follow-up', created_at: history[1].created_at.toISOString(), attachments: [] },
  ];
  const findTicket = vi.fn(async ({ where, include }: { where: { id: string; user_id?: string }; include?: object }) => {
    if (where.id !== id || where.user_id && where.user_id !== ticket.user_id) return null;
    return include ? { ...ticket, fromSupportTicketMessagesTicketId: history } : ticket;
  });
  const audit = vi.fn().mockResolvedValue({ id: 'audit' });
  const assignmentAudit = vi.fn();
  const notify = vi.fn();
  const tx = {
    supportTickets: {
      findFirst: findTicket,
      findMany: vi.fn().mockResolvedValue([ticket]),
      count: vi.fn().mockResolvedValue(1),
      findUnique: vi.fn(async ({ select }: { select?: { fromSupportTicketMessagesTicketId?: object } }) =>
        select?.fromSupportTicketMessagesTicketId ? { ...ticket, relatedAssigneeId: ticket.assignee_id ? assignee : null, fromSupportTicketMessagesTicketId: history } : ticket),
      create: vi.fn().mockResolvedValue(ticket),
      update: vi.fn(async ({ data }: { data: { status: string } }) => Object.assign(ticket, data)),
    },
    supportTicketMessages: { create: vi.fn(async ({ data }: { data: { author_type: string; body: string } }) =>
      ({ id: 'message', created_at: new Date(), ...data })) },
    systemOutboxEvents: { create: vi.fn().mockResolvedValue({ id: 'outbox' }) },
    auditEvents: { create: audit },
    auditEventChanges: { create: assignmentAudit },
    identityUsers: { findFirst: vi.fn().mockResolvedValue(assignee), findMany: vi.fn().mockResolvedValue([assignee]), count: vi.fn().mockResolvedValue(1) },
    $queryRaw: vi.fn(),
  };
  let app: NestFastifyApplication | undefined;
  try {
    const { AppModule } = await import('../../app.module.js');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService).useValue({ ...tx, $transaction: (operation: ((fixture: typeof tx) => unknown) | Promise<unknown>[]) =>
        typeof operation === 'function' ? operation(tx) : Promise.all(operation) })
      .overrideProvider(AuthService).useValue({
        authenticate: async (token: string) => {
          if (!['customer', 'other', 'support-reader', 'support-agent'].includes(token)) throw new UnauthorizedException();
          return { id: token };
        },
      })
      .overrideProvider(AuthorizationService).useValue({
        hasPermission: async (user: string, permission: string) =>
          user === 'support-agent' || (user === 'support-reader' && permission === 'support.tickets.read'),
      })
      .overrideProvider(NotificationService).useValue({ createInApp: notify })
      .compile();
    app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    await app.init();
    const fastify = app.getHttpAdapter().getInstance();
    await fastify.ready();
    const root = '/v1/support';
    const ownTicket = `${root}/tickets/me/${id}`;
    const adminTicket = `${root}/admin/tickets/${id}`;
    const session = (user: string) => ({ cookie: `session=${user}` });
    const reply = { body: 'Additional details', attachmentAssetIds: [] };

    expect((await fastify.inject({ method: 'GET', url: ownTicket })).statusCode).toBe(401);
    expect((await fastify.inject({ method: 'GET', url: ownTicket, headers: session('other') })).statusCode).toBe(404);
    const created = await fastify.inject({ method: 'POST', url: `${root}/tickets`, headers: session('customer'), payload: { subject: 'Fixture issue', body: 'Initial issue' } });
    expect(created.statusCode).toBe(201);
    expect(created.json()).toMatchObject({ id, messages: [{ author_type: 'customer' }] });
    const detail = await fastify.inject({ method: 'GET', url: ownTicket, headers: session('customer') });
    expect(detail.statusCode).toBe(200);
    expect(detail.headers['cache-control']).toBe('private, no-store');
    expect(detail.json().fromSupportTicketMessagesTicketId).toStrictEqual(publicHistory);
    expect(findTicket).toHaveBeenLastCalledWith(expect.objectContaining({
      where: { id, user_id: 'customer' },
      include: { fromSupportTicketMessagesTicketId: expect.objectContaining({
        where: { visibility: 'public' },
        select: expect.objectContaining({ fromSupportTicketAttachmentsMessageId: {
          where: { relatedAssetId: { scan_status: 'clean', rights_status: 'approved', visibility: 'public' } },
          orderBy: { asset_id: 'asc' },
          select: { relatedAssetId: { select: { id: true, mime_type: true, byte_size: true } } },
        } }),
      }) },
    }));
    const search = await fastify.inject({ method: 'GET', url: `${root}/tickets/me?q=fixture&page=2`, headers: session('customer') });
    expect(search.statusCode).toBe(200);
    expect(search.json()).toMatchObject({ page: 2, pageSize: 25, total: 1 });
    const where = { user_id: 'customer', subject: { contains: 'fixture', mode: 'insensitive' } };
    expect(tx.supportTickets.findMany).toHaveBeenCalledWith(expect.objectContaining({ where, skip: 25, take: 25 }));
    expect(tx.supportTickets.count).toHaveBeenCalledWith({ where });
    expect((await fastify.inject({ method: 'POST', url: `${ownTicket}/messages`, headers: session('other'), payload: reply })).statusCode).toBe(404);
    expect((await fastify.inject({ method: 'POST', url: `${ownTicket}/messages`, headers: session('customer'), payload: reply })).statusCode).toBe(201);
    expect(ticket.status).toBe('waiting_staff');

    const resolve = { status: 'resolved', reason: 'Fixture issue resolved' };
    expect((await fastify.inject({ method: 'GET', url: adminTicket, headers: session('customer') })).statusCode).toBe(403);
    const reader = await fastify.inject({ method: 'GET', url: adminTicket, headers: session('support-reader') });
    expect(reader.statusCode).toBe(200);
    expect(reader.headers['cache-control']).toBe('private, no-store');
    expect(reader.json().fromSupportTicketMessagesTicketId).toStrictEqual(publicHistory);
    expect(reader.json()).toMatchObject({ canManage: false, status: 'in_progress', nextStatuses: ['waiting_customer', 'resolved', 'closed'] });
    const manager = await fastify.inject({ method: 'GET', url: adminTicket, headers: session('support-agent') });
    expect(manager.statusCode).toBe(200);
    expect(manager.json()).toMatchObject({ canManage: true, fromSupportTicketMessagesTicketId: publicHistory });
    expect((await fastify.inject({ method: 'PATCH', url: adminTicket, headers: session('support-reader'), payload: resolve })).statusCode).toBe(403);
    expect(ticket.status).toBe('waiting_staff');
    const staffReply = await fastify.inject({ method: 'POST', url: `${adminTicket}/messages`, headers: session('support-agent'), payload: { body: 'Resolution provided' } });
    expect(staffReply.statusCode).toBe(201);
    expect(staffReply.json()).toMatchObject({ author_type: 'admin' });
    expect(tx.supportTicketMessages.create).toHaveBeenLastCalledWith({ data: expect.objectContaining({ author_type: 'staff' }) });
    expect(audit).toHaveBeenCalledWith({ data: expect.objectContaining({ actor_user_id: 'support-agent', actor_type: 'user', action: 'support.ticket.reply' }) });
    expect(ticket.status).toBe('waiting_customer');
    expect((await fastify.inject({ method: 'PATCH', url: adminTicket, headers: session('support-agent'), payload: resolve })).statusCode).toBe(200);
    expect(ticket.status).toBe('resolved');
    expect(audit).toHaveBeenCalledWith({ data: expect.objectContaining({ actor_user_id: 'support-agent', action: 'support.ticket.update', entity_id: id }) });
    expect(notify).toHaveBeenCalledWith(tx, expect.objectContaining({ userId: 'customer', refId: id }));

    expect((await fastify.inject({ method: 'PATCH', url: adminTicket, headers: session('support-agent'), payload: { ...resolve, status: 'closed' } })).statusCode).toBe(200);
    expect((await fastify.inject({ method: 'POST', url: `${ownTicket}/messages`, headers: session('customer'), payload: reply })).statusCode).toBe(409);
    expect(tx.supportTicketMessages.create).toHaveBeenCalledTimes(3);

    const selector = `${root}/admin/ticket-assignees?q=fixture`;
    expect((await fastify.inject({ method: 'GET', url: selector, headers: session('support-reader') })).statusCode).toBe(403);
    const options = await fastify.inject({ method: 'GET', url: selector, headers: session('support-agent') });
    expect(options.statusCode).toBe(200);
    expect(options.json()).toMatchObject({ data: [assignee] });
    const assign = { assigneeId, expectedAssigneeId: null, reason: 'Fixture assignment' };
    expect((await fastify.inject({ method: 'PATCH', url: adminTicket, headers: session('support-reader'), payload: assign })).statusCode).toBe(403);
    notify.mockClear();
    expect((await fastify.inject({ method: 'PATCH', url: adminTicket, headers: session('support-agent'), payload: assign })).statusCode).toBe(200);
    expect(ticket.assignee_id).toBe(assigneeId);
    expect(assignmentAudit).toHaveBeenCalledExactlyOnceWith({ data: expect.objectContaining({ field_name: 'assignee_id', after_redacted: assigneeId }) });
    expect(notify).not.toHaveBeenCalled();
    expect((await fastify.inject({ method: 'PATCH', url: adminTicket, headers: session('support-agent'), payload: assign })).statusCode).toBe(200);
    expect(assignmentAudit).toHaveBeenCalledTimes(1);
    const clear = { assigneeId: null, expectedAssigneeId: assigneeId, reason: 'Fixture unassignment' };
    expect((await fastify.inject({ method: 'PATCH', url: adminTicket, headers: session('support-agent'), payload: clear })).statusCode).toBe(200);
    expect(ticket.assignee_id).toBeNull();
    expect(assignmentAudit).toHaveBeenCalledTimes(2);
  } finally {
    await app?.close();
    vi.unstubAllEnvs();
  }
});
