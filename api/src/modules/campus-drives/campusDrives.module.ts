import { Module } from '@nestjs/common'
import { CampusDrivesController } from './campusDrives.controller'
import { CampusDrivesService } from './campusDrives.service'
import { DatabaseModule } from '@/database/database.module'

@Module({
  imports: [DatabaseModule],
  controllers: [CampusDrivesController],
  providers: [CampusDrivesService],
  exports: [CampusDrivesService],
})
export class CampusDrivesModule {}
