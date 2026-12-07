import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';
import { RequestWithContext } from '../types/auth-user.type';
import { isPostgresErrorLike } from '../utils/finance';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly configService: ConfigService) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithContext>();
    const isProd = this.configService.get<string>('NODE_ENV') === 'production';

    let statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let errorName = 'InternalServerError';
    let message: string | string[] = 'An unexpected server error occurred';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const resBody = exception.getResponse();
      if (typeof resBody === 'string') {
        message = resBody;
        errorName = exception.name;
      } else if (typeof resBody === 'object' && resBody !== null) {
        const bodyObj = resBody as Record<string, unknown>;
        message = (bodyObj.message as string | string[] | undefined) ?? exception.message;
        errorName = typeof bodyObj.error === 'string' ? bodyObj.error : exception.name;
      }
    } else if (isPostgresErrorLike(exception)) {
      const mapped = this.mapPostgresError(exception.code, exception.message);
      statusCode = mapped.statusCode;
      errorName = mapped.errorName;
      message = mapped.message;
    } else if (exception instanceof Error) {
      message = isProd ? 'An unexpected server error occurred' : exception.message;
    }

    if (statusCode >= 500) {
      this.logger.error(
        `[${request.requestId ?? 'no-req-id'}] ${request.method} ${request.originalUrl} -> ${statusCode}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    response.status(statusCode).json({
      success: false,
      statusCode,
      error: errorName,
      message,
      requestId: request.requestId ?? null,
      path: request.originalUrl,
      timestamp: new Date().toISOString(),
    });
  }

  private mapPostgresError(
    code: string | undefined,
    rawMsg: string | undefined,
  ): { statusCode: number; errorName: string; message: string } {
    const msg = rawMsg ?? 'Database constraint error';
    switch (code) {
      case '23505':
        return {
          statusCode: HttpStatus.CONFLICT,
          errorName: 'Conflict',
          message: 'A record with this unique identifier already exists',
        };
      case '23503':
        return {
          statusCode: HttpStatus.BAD_REQUEST,
          errorName: 'ForeignKeyViolation',
          message: 'Referenced resource does not exist',
        };
      case '23514':
        return {
          statusCode: HttpStatus.BAD_REQUEST,
          errorName: 'ConstraintViolation',
          message: 'Submitted values violate domain validation constraints',
        };
      case '22P02':
        return {
          statusCode: HttpStatus.BAD_REQUEST,
          errorName: 'InvalidIdentifier',
          message: 'Malformed UUID or numeric parameter',
        };
      case 'P0001': {
        const lower = msg.toLowerCase();
        if (lower.includes('authentication required')) {
          return { statusCode: HttpStatus.UNAUTHORIZED, errorName: 'Unauthorized', message: msg };
        }
        if (
          lower.includes('admin privileges required') ||
          lower.includes('only admins') ||
          lower.includes('kyc must be verified') ||
          lower.includes('only the leading/awarded dealer')
        ) {
          return { statusCode: HttpStatus.FORBIDDEN, errorName: 'Forbidden', message: msg };
        }
        if (lower.includes('not found')) {
          return { statusCode: HttpStatus.NOT_FOUND, errorName: 'NotFound', message: msg };
        }
        return {
          statusCode: HttpStatus.BAD_REQUEST,
          errorName: 'DomainRuleViolation',
          message: msg,
        };
      }
      default:
        return {
          statusCode: HttpStatus.BAD_REQUEST,
          errorName: 'DatabaseError',
          message: msg,
        };
    }
  }
}
