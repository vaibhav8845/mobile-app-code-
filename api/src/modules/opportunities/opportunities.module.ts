import { Module } from '@nestjs/common';
import { OpportunitiesController } from './opportunities.controller';
import { OpportunitiesService } from './opportunities.service';
import { DatabaseModule } from '@/database/database.module';
import { EmailService } from '@/common/services/email.service';

@Module({
  imports: [DatabaseModule],
  controllers: [OpportunitiesController],
  providers: [OpportunitiesService, EmailService],
  exports: [OpportunitiesService],
})
export class OpportunitiesModule {}
