import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { map, Observable } from 'rxjs';
import { RequestWithContext } from '../types/auth-user.type';

export interface ApiEnvelope<T> {
  success: true;
  data: T;
  requestId: string | null;
  timestamp: string;
}

@Injectable()
export class ResponseEnvelopeInterceptor<T> implements NestInterceptor<T, ApiEnvelope<T>> {
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<ApiEnvelope<T>> {
    const req = context.switchToHttp().getRequest<RequestWithContext>();
    return next.handle().pipe(
      map((data) => ({
        success: true as const,
        data,
        requestId: req.requestId ?? null,
        timestamp: new Date().toISOString(),
      })),
    );
  }
}
