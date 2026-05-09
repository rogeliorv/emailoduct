import type { Request, Response } from 'express';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';

import env from '../env';

/**
 * Global exception filter that produces a consistent JSON error envelope and
 * never leaks stack traces in production.
 *
 * Error envelope shape:
 *   { success: false, message: string, errors?: unknown, statusCode: number }
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errors: unknown = undefined;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (body && typeof body === 'object') {
        const b = body as {
          message?: unknown;
          error?: unknown;
          errors?: unknown;
        };
        if (typeof b.message === 'string') {
          message = b.message;
        } else if (Array.isArray(b.message)) {
          message = 'Validation failed';
          errors = b.message;
        }
        if (b.errors !== undefined) errors = b.errors;
      }
    } else if (exception instanceof Error) {
      message =
        env.NODE_ENV === 'production'
          ? 'Internal server error'
          : exception.message;
    }

    // Always log the full exception server-side; the client never sees stack traces.
    this.logger.error(
      `${request.method} ${request.url} -> ${statusCode}: ${message}`,
      exception instanceof Error ? exception.stack : String(exception),
    );

    response.status(statusCode).json({
      success: false,
      message,
      ...(errors !== undefined ? { errors } : {}),
      statusCode,
    });
  }
}
