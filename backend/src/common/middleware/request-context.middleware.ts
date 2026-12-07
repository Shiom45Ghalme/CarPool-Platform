import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { NextFunction, Response } from 'express';
import { RequestWithContext } from '../types/auth-user.type';

const SAFE_REQUEST_ID = /^[a-zA-Z0-9._-]{8,64}$/;

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: RequestWithContext, res: Response, next: NextFunction): void {
    const startNs = process.hrtime.bigint();
    const headerId = req.headers['x-request-id'];
    const rawId = typeof headerId === 'string' ? headerId.trim() : '';
    const requestId = SAFE_REQUEST_ID.test(rawId) ? rawId : randomUUID();

    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startNs) / 1_000_000;
      const actor = req.user ? `${req.user.role}:${req.user.sub}` : 'anonymous';
      this.logger.log(
        JSON.stringify({
          requestId,
          method: req.method,
          path: req.originalUrl,
          statusCode: res.statusCode,
          durationMs: Number(durationMs.toFixed(2)),
          actor,
        }),
      );
    });

    next();
  }
}
