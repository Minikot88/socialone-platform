import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { expect, it, vi } from 'vitest';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { AuthService } from '../auth/auth.service.js';
import { NotificationController } from './notification.controller.js';
import { NotificationService } from './notification.service.js';

it('keeps the admin notification version contract in sync with OpenAPI and validation', async () => {
  const templateKey = 'order.status';
  const locale = 'th-TH';
  const attemptId = '92b42a7f-9569-462c-91a2-ef988b5df4ce';
  const attempt = { templateKey, locale, expectedVersion: 0, attemptId };
  const body = { ...attempt, title: 'Order', body: 'Order updated', status: 'draft' };
  const receipt = { id: attemptId, template_key: templateKey, channel: 'in_app', locale, version: 1, status: 'draft' };
  const service = {
    adminTemplateVersion: vi.fn().mockResolvedValueOnce({ version: 0 }).mockResolvedValue({ version: 1, state: 'committed', receipt }),
    discardTemplateAttempt: vi.fn().mockResolvedValue({ discarded: true }),
    saveTemplate: vi.fn().mockResolvedValue(receipt),
  };

  const module = await Test.createTestingModule({
    controllers: [NotificationController],
    providers: [
      { provide: NotificationService, useValue: service },
      { provide: AuthService, useValue: { authenticate: (userId: string) => ({ id: userId }) } },
      { provide: AuthorizationService, useValue: { hasPermission: (userId: string, permission: string) => userId === 'editor' && permission === 'notifications.templates.manage' } },
    ],
  }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  try {
    app.enableVersioning({ type: VersioningType.URI });
    await app.init();
    const templates = '/v1/notifications/admin/templates';
    const revision = `${templates}/revision`;
    const discard = `${templates}/discard-attempt`;
    const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Notifications fixture').setVersion('1').build());
    expect(document.paths[revision]?.get?.parameters).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'templateKey', in: 'query', required: true }),
      expect.objectContaining({ name: 'locale', in: 'query', required: true }),
      expect.objectContaining({ name: 'expectedVersion', in: 'query', required: false }),
      expect.objectContaining({ name: 'attemptId', in: 'query', required: false }),
    ]));
    for (const [url, fields] of [[templates, body], [discard, attempt]] as const) {
      expect(document.paths[url]?.post?.requestBody).toMatchObject({ required: true, content: { 'application/json': {
        schema: { required: Object.keys(fields), additionalProperties: false, properties: {
          expectedVersion: { type: 'integer', minimum: 0, maximum: 2147483646 },
          attemptId: { type: 'string', format: 'uuid' },
        } },
      } } });
    }
    expect(document.paths[templates]?.post?.responses['201']).toMatchObject({ content: { 'application/json': {
      schema: { required: Object.keys(receipt), additionalProperties: false },
    } } });
    expect(document.paths[revision]?.get?.responses['200']).toMatchObject({ content: { 'application/json': {
      schema: { oneOf: [
        { required: ['version'] },
        { required: ['version', 'state', 'receipt'], properties: { receipt: { nullable: true } } },
      ] },
    } } });
    expect(document.paths[discard]?.post?.responses['201']).toMatchObject({ content: { 'application/json': {
      schema: { required: ['discarded'], properties: { discarded: { type: 'boolean', enum: [true] } } },
    } } });

    const headers = { cookie: 'session=editor' };
    const address = `${revision}?templateKey=${templateKey}&locale=${locale}`;
    for (const request of [
      { method: 'GET' as const, url: address },
      { method: 'POST' as const, url: templates, payload: body },
      { method: 'POST' as const, url: discard, payload: attempt },
    ]) {
      expect((await app.inject(request)).statusCode).toBe(401);
      expect((await app.inject({ ...request, headers: { cookie: 'session=reader' } })).statusCode).toBe(403);
    }
    for (const suffix of [`&attemptId=${attemptId}`, '&expectedVersion=0', `&expectedVersion=2147483647&attemptId=${attemptId}`]) {
      expect((await app.inject({ url: address + suffix, headers })).statusCode).toBe(400);
    }
    for (const invalid of [{ ...body, expectedVersion: '0' }, { ...body, status: 'paused' }, { ...body, channel: 'email' }]) {
      expect((await app.inject({ method: 'POST', url: templates, headers, payload: invalid })).statusCode).toBe(400);
    }
    expect((await app.inject({ method: 'POST', url: discard, headers, payload: body })).statusCode).toBe(400);
    for (const handler of Object.values(service)) expect(handler).not.toHaveBeenCalled();

    const current = await app.inject({ url: address, headers });
    expect(current.statusCode).toBe(200);
    expect(current.json()).toEqual({ version: 0 });
    expect(service.adminTemplateVersion).toHaveBeenNthCalledWith(1, 'editor', { templateKey, locale });
    const lookup = await app.inject({ url: `${address}&expectedVersion=0&attemptId=${attemptId}`, headers });
    expect(lookup.statusCode).toBe(200);
    expect(lookup.json()).toEqual({ version: 1, state: 'committed', receipt });
    expect(service.adminTemplateVersion).toHaveBeenNthCalledWith(2, 'editor', attempt);
    const write = await app.inject({ method: 'POST', url: templates, headers, payload: body });
    expect(write.statusCode).toBe(201);
    expect(write.json()).toEqual(receipt);
    expect(service.saveTemplate).toHaveBeenCalledExactlyOnceWith('editor', body);
    const discarded = await app.inject({ method: 'POST', url: discard, headers, payload: attempt });
    expect(discarded.statusCode).toBe(201);
    expect(discarded.json()).toEqual({ discarded: true });
    expect(service.discardTemplateAttempt).toHaveBeenCalledExactlyOnceWith('editor', attempt);
  } finally {
    await app.close();
  }
});
