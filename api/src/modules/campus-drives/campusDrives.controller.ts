import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import { CampusDrivesService } from './campusDrives.service'
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard'
import { RolesGuard } from '@/common/guards/roles.guard'
import { Roles } from '@/common/decorators/roles.decorator'
import { CurrentUser } from '@/common/decorators/current-user.decorator'
import { Public } from '@/common/decorators/public.decorator'

@ApiTags('Campus Drives')
@ApiBearerAuth()
@Controller('campus-drives')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CampusDrivesController {
  constructor(private readonly campusDrivesService: CampusDrivesService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'List campus drives' })
  findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('instituteId') instituteId?: string,
    @Query('companyId') companyId?: string,
    @Query('status') status?: string,
    @Query('upcoming') upcoming?: boolean
  ) {
    return this.campusDrivesService.findAllPublic({
      page, limit, instituteId, companyId, status, upcoming,
    })
  }

  @Get('my')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'RECRUITER')
  @ApiOperation({ summary: 'List campus drives created by my company' })
  findMyDrives(
    @CurrentUser() user: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('approvalStatus') approvalStatus?: string,
    @Query('status') status?: string,
  ) {
    return this.campusDrivesService.findEmployerDrives(user.id, { page, limit, approvalStatus, status })
  }

  @Get('admin/requests')
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'List all campus drive approval requests' })
  findAdminRequests(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('approvalStatus') approvalStatus?: string,
    @Query('status') status?: string,
    @Query('companyId') companyId?: string,
  ) {
    return this.campusDrivesService.findAdminRequests({ page, limit, approvalStatus, status, companyId })
  }

  @Get('institute/approved')
  @Roles('TPO', 'PLACEMENT_OFFICER', 'INSTITUTE_ADMIN')
  @ApiOperation({ summary: 'List approved campus drives for my institute' })
  findInstituteApprovedDrives(
    @CurrentUser() user: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: string,
    @Query('upcoming') upcoming?: boolean,
  ) {
    return this.campusDrivesService.findInstituteApprovedDrives(user.id, { page, limit, status, upcoming })
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get campus drive by ID' })
  findOne(@Param('id') id: string) {
    return this.campusDrivesService.findOnePublic(id)
  }

  @Get(':id/participants')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'RECRUITER', 'TPO', 'PLACEMENT_OFFICER', 'INSTITUTE_ADMIN', 'ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Get campus drive participants and linked applications' })
  getParticipants(@Param('id') id: string, @CurrentUser() user: any) {
    return this.campusDrivesService.getDriveParticipants(id, user.id, user.role)
  }

  @Post()
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'TPO', 'PLACEMENT_OFFICER', 'INSTITUTE_ADMIN')
  @ApiOperation({ summary: 'Create a campus drive' })
  create(@CurrentUser() user: any, @Body() body: any) {
    return this.campusDrivesService.create(user.id, body)
  }

  @Post(':id/register')
  @Roles('CANDIDATE', 'STUDENT')
  @ApiOperation({ summary: 'Register for a campus drive' })
  register(@Param('id') id: string, @CurrentUser() user: any) {
    return this.campusDrivesService.register(id, user.id)
  }

  @Patch(':id')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'RECRUITER')
  @ApiOperation({ summary: 'Edit a campus drive request' })
  update(
    @Param('id') id: string,
    @Body() body: any,
    @CurrentUser() user: any,
  ) {
    return this.campusDrivesService.update(id, user.id, body)
  }

  @Patch(':id/review')
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Approve or decline a campus drive request' })
  reviewDrive(
    @Param('id') id: string,
    @Body('approved') approved: boolean,
    @Body('reason') reason: string | undefined,
    @CurrentUser() user: any,
  ) {
    return this.campusDrivesService.reviewDrive(id, approved, reason, user.id)
  }

  @Patch(':id/status')
  @Roles('EMPLOYER', 'EMPLOYER_ADMIN', 'HIRING_MANAGER', 'RECRUITER')
  @ApiOperation({ summary: 'Update campus drive status' })
  updateStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @CurrentUser() user: any,
  ) {
    return this.campusDrivesService.updateStatus(id, status, user.id)
  }
}
