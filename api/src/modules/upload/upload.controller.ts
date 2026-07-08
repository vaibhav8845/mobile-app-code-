import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Param,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Req,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger'
import { UploadService } from './upload.service'
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard'
import { CurrentUser } from '@/common/decorators/current-user.decorator'
import { Public } from '@/common/decorators/public.decorator'
import type { Request } from 'express'

@ApiTags('Upload')
@ApiBearerAuth()
@Controller('upload')
@UseGuards(JwtAuthGuard)
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('avatar')
  @ApiOperation({ summary: 'Upload profile avatar' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async uploadAvatar(
    @CurrentUser() user: any,
    @UploadedFile() file: Express.Multer.File
  ) {
    if (!file) throw new BadRequestException('No file provided')
    const url = await this.uploadService.uploadAvatar(
      user.id,
      file.buffer,
      file.mimetype
    )
    return { url }
  }

  @Post('resume')
  @ApiOperation({ summary: 'Upload resume (PDF or Word)' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async uploadResume(
    @CurrentUser() user: any,
    @UploadedFile() file: Express.Multer.File,
    @Body('name') name?: string
  ) {
    if (!file) throw new BadRequestException('No file provided')
    return this.uploadService.uploadResume(user.id, file.buffer, file.mimetype, file.originalname, name)
  }

  @Get('resume/share/:code')
  @Public()
  @ApiOperation({ summary: 'Get public resume by share code' })
  async getPublicResume(@Param('code') code: string, @Req() req: Request) {
    const protocolHeader = String(req.headers['x-forwarded-proto'] ?? req.protocol ?? 'https')
      .split(',')[0]
      .trim()
    const hostHeader = String(req.headers.host ?? '').trim()
    const publicOrigin = hostHeader ? `${protocolHeader}://${hostHeader}` : undefined

    return this.uploadService.getPublicResumeByShareCode(code, publicOrigin)
  }

  @Delete('resume/:id')
  @ApiOperation({ summary: 'Delete a resume' })
  async deleteResume(@Param('id') id: string, @CurrentUser() user: any) {
    return this.uploadService.deleteResume(id, user.id)
  }

  @Patch('resume/:id/primary')
  @ApiOperation({ summary: 'Set a resume as primary' })
  async setPrimary(@Param('id') id: string, @CurrentUser() user: any) {
    return this.uploadService.setPrimaryResume(id, user.id)
  }

  @Post('logo')
  @ApiOperation({ summary: 'Upload company logo' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async uploadLogo(
    @CurrentUser() user: any,
    @UploadedFile() file: Express.Multer.File
  ) {
    if (!file) throw new BadRequestException('No file provided')
    return this.uploadService.uploadEmployerCompanyLogo(
      user.id,
      file.buffer,
      file.mimetype
    )
  }
}
