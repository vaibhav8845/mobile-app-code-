import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '@/common/decorators/public.decorator';
import { CreateEmployerOrderDto } from './dto/create-employer-order.dto';
import { CompleteEmployerCheckoutDto } from './dto/complete-employer-checkout.dto';
import { EmployerCheckoutService } from './employer-checkout.service';

@ApiTags('Employer Checkout')
@Controller('employer-checkout')
export class EmployerCheckoutController {
  constructor(private readonly employerCheckoutService: EmployerCheckoutService) {}

  @Public()
  @Post('order')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create employer registration Razorpay order' })
  createOrder(@Body() dto: CreateEmployerOrderDto) {
    return this.employerCheckoutService.createOrder(dto);
  }

  @Public()
  @Post('verify-register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Verify employer payment and register employer account' })
  verifyAndRegister(@Body() dto: CompleteEmployerCheckoutDto) {
    return this.employerCheckoutService.verifyPaymentAndRegister(dto);
  }
}
