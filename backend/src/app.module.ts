import { Module } from '@nestjs/common';
import { AppController } from './app.controller';

@Module({
  imports: [],
  controllers: [AppController], // The controller is now registered
  providers: [],
})
export class AppModule {}