import {
  Controller, Get, Post, Put, Patch, Delete, Body, Param,
  Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { OpportunitiesService } from './opportunities.service';
import { CreateOpportunityDto } from './dto/create-opportunity.dto';
import { UpdateOpportunityDto } from './dto/update-opportunity.dto';
import { SearchOpportunitiesDto } from './dto/search-opportunities.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Opportunities')
@Controller('opportunities')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OpportunitiesController {
  constructor(private opportunitiesService: OpportunitiesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Search and list opportunities' })
  findAll(@Query() dto: SearchOpportunitiesDto) {
    return this.opportunitiesService.findAll(dto);
  }

  @Public()
  @Get('trending')
  @ApiOperation({ summary: 'Get trending opportunities' })
  getTrending(@Query('limit') limit?: number) {
    return this.opportunitiesService.getTrending(limit);
  }

  @Get('recommended')
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Get AI-recommended opportunities for current user' })
  getRecommended(@CurrentUser('id') userId: string) {
    return this.opportunitiesService.getRecommended(userId);
  }

  @Public()
  @Get(':slugOrId')
  @ApiOperation({ summary: 'Get opportunity details by slug or ID' })
  findOne(@Param('slugOrId') slugOrId: string, @CurrentUser('id') userId?: string) {
    return this.opportunitiesService.findOne(slugOrId, userId);
  }

  @Public()
  @Get(':id/similar')
  @ApiOperation({ summary: 'Get similar opportunities' })
  getSimilar(@Param('id') id: string) {
    return this.opportunitiesService.getSimilar(id);
  }

  @Post()
  @ApiBearerAuth('JWT')
  @Roles(UserRole.EMPLOYER, UserRole.RECRUITER, UserRole.HIRING_MANAGER, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create a new opportunity' })
  create(
    @CurrentUser() user: any,
    @Body() dto: CreateOpportunityDto,
  ) {
    return this.opportunitiesService.create(
      user.employerProfile?.companyId,
      user.id,
      dto,
    );
  }

  @Put(':id')
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Update opportunity' })
  update(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() dto: UpdateOpportunityDto,
  ) {
    return this.opportunitiesService.update(id, user.id, user.role, dto);
  }

  @Patch(':id')
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Partially update opportunity' })
  patchUpdate(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() dto: UpdateOpportunityDto,
  ) {
    return this.opportunitiesService.update(id, user.id, user.role, dto);
  }

  @Patch(':id/publish')
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Publish opportunity' })
  publish(@Param('id') id: string, @CurrentUser() user: any) {
    return this.opportunitiesService.publish(id, user.id, user.role);
  }

  @Patch(':id/approve')
  @ApiBearerAuth('JWT')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Approve pending opportunity (admin)' })
  approve(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.opportunitiesService.approve(id, userId);
  }

  @Delete(':id')
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Delete opportunity' })
  delete(@Param('id') id: string, @CurrentUser() user: any) {
    return this.opportunitiesService.delete(id, user.id, user.role);
  }
}
