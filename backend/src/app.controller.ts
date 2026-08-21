import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  getHello(): string {
    return " Backend is live and ready for WebSockets!";
  }
}