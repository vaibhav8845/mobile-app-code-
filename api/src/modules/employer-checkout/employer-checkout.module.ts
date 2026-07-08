import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/auth.module';
import { EmployerCheckoutController } from './employer-checkout.controller';
import { EmployerCheckoutService } from './employer-checkout.service';

@Module({
  imports: [AuthModule],
  controllers: [EmployerCheckoutController],
  providers: [EmployerCheckoutService],
})
export class EmployerCheckoutModule {}
