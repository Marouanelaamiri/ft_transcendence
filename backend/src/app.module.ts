import { Module } from '@nestjs/common';
import { DocumentModule } from'./modules/documents/document.module';

@Module({
  imports: [DocumentModule,],
  controllers: [],
  providers: [],
})
export class AppModule {}