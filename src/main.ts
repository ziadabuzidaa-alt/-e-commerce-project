import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';
import { port } from './config/config.js';
import { watchingInterceptors } from './common/Interceptors/watching.interceptors.js';
import { LanguageInterceptor } from './common/Interceptors/language.interceptors.js';
import { TransformInterceptor } from './common/Interceptors/response.interceptors.js';
import * as express from 'express';
import { resolve } from 'path';
async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
    rawBody: true,
  });
  app.enableCors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
  app.useGlobalInterceptors(
    new watchingInterceptors(),
    new LanguageInterceptor(),
    new TransformInterceptor(),
  );
  app.use('/uploads', express.static(resolve('./uploads')));
  await app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}🚀`);
  });
}
await bootstrap();
