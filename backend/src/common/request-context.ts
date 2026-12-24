import { randomUUID } from 'node:crypto';
type RequestContext = { headers: Record<string, string | string[] | undefined>; requestId?: string; correlationId?: string };
type ReplyContext = { header: (name: string, value: string) => void };

const uuidId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function attachRequestContext(request: RequestContext, reply: ReplyContext): Promise<void> {
  const incoming = request.headers['x-request-id'];
  const requestId = typeof incoming === 'string' && uuidId.test(incoming) ? incoming : randomUUID();
  const correlation = request.headers['x-correlation-id'];
  const correlationId = typeof correlation === 'string' && uuidId.test(correlation) ? correlation : requestId;
  request.requestId = requestId;
  request.correlationId = correlationId;
  reply.header('x-request-id', requestId);
  reply.header('x-correlation-id', correlationId);
}
