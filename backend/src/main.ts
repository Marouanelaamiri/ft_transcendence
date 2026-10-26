import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common'; 

async function crt0() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  // Run document flush and Prisma shutdown hooks on SIGTERM/SIGINT.
  app.enableShutdownHooks();

  //whitelist : only DTO fields are accepted
  // forbidenNonwhitelisted : unknown fields return 400
  // transform → Nest can transform incoming request data into DTO types
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist:true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.listen(3000);
  console.log('NestJS Backend is running on port 3000');
}
crt0();
