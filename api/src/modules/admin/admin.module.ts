import { Module } from '@nestjs/common'
import { AdminController } from './admin.controller'
import { AdminService } from './admin.service'
import { DatabaseModule } from '@/database/database.module'
import { OpportunitiesModule } from '@/modules/opportunities/opportunities.module'

@Module({
  imports: [DatabaseModule, OpportunitiesModule],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
