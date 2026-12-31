import { StandardSchemaValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { toNodeHandler } from 'better-auth/node';
import { AppModule } from './app.module.js';
import type { Auth } from './auth/auth.js';
import type { Env } from './env.js';
import { AUTH } from './tokens.js';

/** Builds the API without starting it, so the tests, main.ts and later AWS Lambda all run the same app. */
export async function createApp(env: Env): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule.register(env), {
    bodyParser: false,
    logger: ['error', 'warn'],
  });
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();
  // On this computer the shopper app runs on its own port. Live, everything shares one address.
  if (env.isLocal) app.enableCors();
  // Better Auth reads the request itself, so it has to come before the body parser.
  app.use('/api/auth', toNodeHandler(app.get<Auth>(AUTH)));
  app.useBodyParser('json');
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  return app;
}
