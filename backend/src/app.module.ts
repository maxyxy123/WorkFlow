import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EnvSchema } from './common/config/env.validation';
import { LoggerModule } from 'nestjs-pino';
import { randomUUID } from 'crypto';
import { APP_FILTER } from '@nestjs/core';
import { GlobalExceptionFilter } from './common/Filters/Global-ExceptionFilter';
import { HealthModule } from './health/health.module';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '../.env', // tinh tu backend
      validate: (config) => {
        return EnvSchema.parse(config);
      },
    }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const env = configService.getOrThrow<string>('NODE_ENV');

        const isDev = env === 'development';
        const isTest = env === 'test';

        return {
          pinoHttp: {
            genReqId: (req, res) => {
              const id = randomUUID();
              res.setHeader('X-Request-id', id);
              return id;
            },
            redact: {
              paths: [
                'req.headers.authorization',
                'req.headers.cookie',
                'res.headers["set-cookie"]',
              ],
              censor: '[REDACTED]',
            },
            level: isTest ? 'silent' : isDev ? 'debug' : 'info',
            transport: isDev
              ? {
                  target: 'pino-pretty',
                  options: {
                    colorize: true,
                    singleLine: true,
                  },
                }
              : undefined,
          },
        };
      },
    }),
    HealthModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
  ],
})
export class AppModule {}
