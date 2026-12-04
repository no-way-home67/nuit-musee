import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Behind Render's proxy: lets req.ip be the visitor, for the proposals rate limit.
  app.set('trust proxy', 1);
  const origins = process.env.CORS_ORIGIN?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  // Unset CORS_ORIGIN used to mean "allow every origin"; now it means "no cross-origin access".
  app.enableCors({ origin: origins?.length ? origins : false });
  await app.listen(process.env.PORT ?? 3001);
}
void bootstrap();
