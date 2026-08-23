import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function crt0() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  await app.listen(3000);
  console.log('NestJS Backend is running on port 3000');
}
crt0();
