import { Catch, HttpException, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import { ZodError } from 'zod';

type RequestContext = { requestId?: string; correlationId?: string; log: { error: (data: object, message: string) => void } };
type ReplyContext = { status: (code: number) => { send: (body: unknown) => void } };

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<RequestContext>();
    const reply = http.getResponse<ReplyContext>();
    const status = exception instanceof HttpException ? exception.getStatus() : exception instanceof ZodError ? 400 : 500;
    const safeMessages: Record<number, { code: string; message: string }> = {
      400: { code: 'VALIDATION_FAILED', message: 'Request validation failed' },
      401: { code: 'AUTHENTICATION_REQUIRED', message: 'Authentication required' },
      403: { code: 'ACCESS_DENIED', message: 'Access denied' },
      404: { code: 'NOT_FOUND', message: 'Resource not found' },
      409: { code: 'CONFLICT', message: 'Request conflicts with current state' },
      429: { code: 'RATE_LIMITED', message: 'Too many requests' },
      503: { code: 'SERVICE_UNAVAILABLE', message: 'A required service is not configured or is temporarily unavailable' },
    };
    const safeError = safeMessages[status] ?? { code: status >= 500 ? 'INTERNAL_ERROR' : `HTTP_${status}`, message: status >= 500 ? 'Internal server error' : 'Request failed' };
    if (status >= 500) request.log.error({ requestId: request.requestId, errorType: exception instanceof Error ? exception.name : 'UnknownError' }, 'request failed');
    void reply.status(status).send({
      error: safeError,
      requestId: request.requestId,
      correlationId: request.correlationId,
    });
  }
}
