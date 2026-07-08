import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import { CompaniesService } from './companies.service'
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard'
import { RolesGuard } from '@/common/guards/roles.guard'
import { Roles } from '@/common/decorators/roles.decorator'
import { CurrentUser } from '@/common/decorators/current-user.decorator'
import { Public } from '@/common/decorators/public.decorator'

@ApiTags('Companies')
@ApiBearerAuth()
@Controller('companies')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'List verified companies' })
  findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('industryId') industryId?: string
  ) {
    return this.companiesService.findAll({ page, limit, search, industryId })
  }

  @Get('me')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'RECRUITER')
  @ApiOperation({ summary: 'Get my company' })
  getMyCompany(@CurrentUser() user: any) {
    return this.companiesService.getMyCompany(user.id)
  }

  @Get('me/interviews')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'RECRUITER')
  @ApiOperation({ summary: 'Get my company interviews' })
  getMyInterviews(@CurrentUser() user: any) {
    return this.companiesService.getMyInterviews(user.id)
  }

  @Get('me/opportunities')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'RECRUITER')
  @ApiOperation({ summary: 'Get my company opportunities' })
  getMyOpportunities(
    @CurrentUser() user: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.companiesService.getMyOpportunities(user.id, { page, limit, status, search })
  }

  @Get('me/members')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'RECRUITER')
  @ApiOperation({ summary: 'Get my company team members' })
  getMyMembers(@CurrentUser() user: any) {
    return this.companiesService.getMyMembers(user.id)
  }

  @Post('me/members')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER')
  @ApiOperation({ summary: 'Invite a recruiter to my company' })
  inviteMember(
    @CurrentUser() user: any,
    @Body() body: { name: string; email: string; role?: string }
  ) {
    return this.companiesService.inviteMember(user.id, body)
  }

  @Delete('me/members/:memberId')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER')
  @ApiOperation({ summary: 'Remove a team member from my company' })
  removeMember(@CurrentUser() user: any, @Param('memberId') memberId: string) {
    return this.companiesService.removeMember(user.id, memberId)
  }

  @Get(':slug')
  @Public()
  @ApiOperation({ summary: 'Get company by slug' })
  findOne(@Param('slug') slug: string) {
    return this.companiesService.findOne(slug)
  }

  @Post()
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER')
  @ApiOperation({ summary: 'Create a company' })
  create(@CurrentUser() user: any, @Body() body: any) {
    return this.companiesService.create(user.id, body)
  }

  @Patch(':slug')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER')
  @ApiOperation({ summary: 'Update company profile' })
  update(
    @Param('slug') slug: string,
    @CurrentUser() user: any,
    @Body() body: any
  ) {
    return this.companiesService.update(slug, user.id, body)
  }

  @Post(':slug/members')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER')
  @ApiOperation({ summary: 'Add a team member to the company' })
  addMember(
    @Param('slug') slug: string,
    @CurrentUser() user: any,
    @Body() body: { email: string; role: string }
  ) {
    return this.companiesService.addMember(slug, user.id, body.email, body.role)
  }
}
