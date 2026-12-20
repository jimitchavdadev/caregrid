import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { Request, Response } from 'express';
import { getActiveTraceId } from '../../telemetry/otel';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const res = context.switchToHttp().getResponse<Response>();
    const startedAt = Date.now();
    const traceId = getActiveTraceId() ?? 'local';

    return next.handle().pipe(
      tap(() => {
        const durationMs = Date.now() - startedAt;
        if (process.env.NODE_ENV !== 'test') {
          this.logger.log(
            JSON.stringify({
              method: req.method,
              path: req.originalUrl,
              statusCode: res.statusCode,
              durationMs,
              traceId,
            }),
          );
        }
      }),
    );
  }
}
