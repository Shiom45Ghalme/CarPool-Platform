import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { setupApp } from './setup-app';

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  setupApp(app);

  const config = app.get(ConfigService);
  const port = config.get<number>('PORT', 4000);
  await app.listen(port);

  logger.log(`CarPool NestJS API listening on http://localhost:${port}/api/v1`);
  if (config.get<string>('NODE_ENV') !== 'production') {
    logger.log(`Swagger OpenAPI UI available at http://localhost:${port}/api/docs`);
  }
}

void bootstrap();
