import { Controller, Get, Param, Query, UseGuards, Post, Patch, Delete, Body, UseInterceptors, UploadedFile } from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger'
import { InstitutesService } from './institutes.service'
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard'
import { RolesGuard } from '@/common/guards/roles.guard'
import { Roles } from '@/common/decorators/roles.decorator'
import { CurrentUser } from '@/common/decorators/current-user.decorator'
import { Public } from '@/common/decorators/public.decorator'

@ApiTags('Institutes')
@ApiBearerAuth()
@Controller('institutes')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InstitutesController {
  constructor(private readonly institutesService: InstitutesService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'List institutes' })
  findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string
  ) {
    return this.institutesService.findAll({ page, limit, search })
  }

  @Get('me')
  @Roles('TPO', 'PLACEMENT_OFFICER', 'INSTITUTE_ADMIN')
  @ApiOperation({ summary: 'Get my institute' })
  getMyInstitute(@CurrentUser() user: any) {
    return this.institutesService.getMyInstitute(user.id)
  }

  @Patch('me')
  @Roles('TPO', 'PLACEMENT_OFFICER', 'INSTITUTE_ADMIN')
  @ApiOperation({ summary: 'Update my institute profile' })
  updateMyInstitute(@CurrentUser() user: any, @Body() body: any) {
    return this.institutesService.updateMyInstitute(user.id, body)
  }

  @Get(':slug')
  @Public()
  @ApiOperation({ summary: 'Get institute by slug' })
  findOne(@Param('slug') slug: string) {
    return this.institutesService.findOne(slug)
  }

  @Get(':id/students')
  @Roles('TPO', 'PLACEMENT_OFFICER', 'INSTITUTE_ADMIN', 'ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Get institute students' })
  getStudents(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('branch') branch?: string,
    @Query('placementStatus') placementStatus?: string
  ) {
    return this.institutesService.getStudents(id, user.id, {
      page,
      limit,
      branch,
      placementStatus,
    })
  }

  @Get(':id/placement-stats')
  @Roles('TPO', 'PLACEMENT_OFFICER', 'INSTITUTE_ADMIN', 'ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Get placement statistics for an institute' })
  getPlacementStats(@Param('id') id: string, @CurrentUser() user: any) {
    return this.institutesService.getPlacementStats(id, user.id)
  }

  @Get(':id/companies')
  @Roles('TPO', 'PLACEMENT_OFFICER', 'INSTITUTE_ADMIN', 'ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Get institute companies' })
  getInstituteCompanies(@Param('id') id: string, @CurrentUser() user: any) {
    return this.institutesService.getInstituteCompanies(id, user.id)
  }

  @Get('me/departments')
  @Roles('TPO', 'PLACEMENT_OFFICER', 'INSTITUTE_ADMIN')
  @ApiOperation({ summary: 'Get my institute departments' })
  getMyDepartments(@CurrentUser() user: any) {
    return this.institutesService.getMyDepartments(user.id)
  }

  @Post('me/students')
  @Roles('TPO', 'PLACEMENT_OFFICER', 'INSTITUTE_ADMIN')
  @ApiOperation({ summary: 'Create a student for my institute' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('resume'))
  createStudent(@CurrentUser() user: any, @Body() body: any, @UploadedFile() resume?: Express.Multer.File) {
    return this.institutesService.createStudent(user.id, body, resume)
  }

  @Post('me/departments')
  @Roles('TPO', 'PLACEMENT_OFFICER', 'INSTITUTE_ADMIN')
  @ApiOperation({ summary: 'Create department for my institute' })
  createDepartment(@CurrentUser() user: any, @Body() body: any) {
    return this.institutesService.createDepartment(user.id, body)
  }

  @Patch('me/departments/:id')
  @Roles('TPO', 'PLACEMENT_OFFICER', 'INSTITUTE_ADMIN')
  @ApiOperation({ summary: 'Update department for my institute' })
  updateDepartment(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    return this.institutesService.updateDepartment(user.id, id, body)
  }

  @Delete('me/departments/:id')
  @Roles('TPO', 'PLACEMENT_OFFICER', 'INSTITUTE_ADMIN')
  @ApiOperation({ summary: 'Delete department for my institute' })
  deleteDepartment(@CurrentUser() user: any, @Param('id') id: string) {
    return this.institutesService.deleteDepartment(user.id, id)
  }
}
