import { Module } from '@nestjs/common'
import { OffersController } from './offers.controller'
import { OffersService } from './offers.service'
import { AuthModule } from '@/modules/auth/auth.module'
import { NotificationsModule } from '@/modules/notifications/notifications.module'

@Module({
  imports: [AuthModule, NotificationsModule],
  controllers: [OffersController],
  providers: [OffersService],
  exports: [OffersService],
})
export class OffersModule {}
