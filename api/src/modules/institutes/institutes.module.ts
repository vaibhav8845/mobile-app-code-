import { Module } from '@nestjs/common'
import { InstitutesController } from './institutes.controller'
import { InstitutesService } from './institutes.service'
import { DatabaseModule } from '@/database/database.module'
import { UploadModule } from '@/modules/upload/upload.module'
import { EmailService } from '@/common/services/email.service'

@Module({
  imports: [DatabaseModule, UploadModule],
  controllers: [InstitutesController],
  providers: [InstitutesService, EmailService],
  exports: [InstitutesService],
})
export class InstitutesModule {}
