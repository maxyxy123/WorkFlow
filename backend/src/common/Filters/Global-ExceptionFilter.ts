import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { PinoLogger } from 'nestjs-pino';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: PinoLogger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const statusCode =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    let message: string | string[] = 'Internal Server Error';

    if (statusCode < 500 && exception instanceof HttpException) {
      const errorResponse = exception.getResponse();

      if (typeof errorResponse === 'string') {
        message = errorResponse;
      } else if ('message' in errorResponse) {
        const value = errorResponse.message;

        if (typeof value === 'string') {
          message = value;
        } else if (
          Array.isArray(value) &&
          value.every((item) => typeof item === 'string')
        ) {
          message = value;
        }
      } else {
        message = exception.message;
      }
    }

    const requestId = response.getHeader('X-Request-Id');

    if (statusCode >= 500) {
      this.logger.error(
        {
          requestId,
          statusCode,
          path: request.path,
          errorType:
            exception instanceof Error ? exception.name : 'UnknownError',
        },
        'Request failed',
      );
    }

    if (response.headersSent) {
      response.end();
      return;
    }

    response.status(statusCode).json({
      statusCode,
      message,
      path: request.path,
      requestId: requestId ?? null,
      timestamp: new Date().toISOString(),
    });
  }
}
