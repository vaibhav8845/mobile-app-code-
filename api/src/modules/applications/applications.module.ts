import { Module } from '@nestjs/common'
import { ApplicationsController } from './applications.controller'
import { ApplicationsService } from './applications.service'
import { DatabaseModule } from '@/database/database.module'
import { NotificationsModule } from '../notifications/notifications.module'
import { EmailService } from '@/common/services/email.service'

@Module({
  imports: [DatabaseModule, NotificationsModule],
  controllers: [ApplicationsController],
  providers: [ApplicationsService, EmailService],
  exports: [ApplicationsService],
})
export class ApplicationsModule {}
