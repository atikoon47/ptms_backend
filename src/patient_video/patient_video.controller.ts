import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Request,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { Roles, RolesGuard } from 'src/auth/guards/roles.guard';
import { RoleEnum } from 'src/users/enums/role.enum';
import { v4 as uuidv4 } from 'uuid';
import { CreatePatientVideoDto } from './dto/create-patient_video.dto';
import { FindPatientVideoQueryDto } from './dto/find-patient_video-query.dto';
import { PatientVideoReviewDto } from './dto/patient_video-review.dto';
import { UpdatePatientVideoDto } from './dto/update-patient_video.dto';
import { PatientVideoService } from './patient_video.service';

@Controller('patient-video')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PatientVideoController {
  constructor(private readonly patientVideoService: PatientVideoService) {}

  @Post()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary', description: 'Video file' },
        body_part: {
          type: 'string',
          enum: [
            'Neck',
            'Trunk',
            'Shoulder',
            'Elbow',
            'Wrist',
            'Hip',
            'Knee',
            'Ankle',
          ],
        },
        planing_id: { type: 'number', description: 'Planning id (optional)' },
        plan_item_id: {
          type: 'number',
          description: 'Plan item id (optional)',
        },
        pain_score: {
          type: 'number',
          description: 'Pain score 0-10 (optional)',
        },
      },
      required: ['file', 'body_part'],
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (req, file, callback) => {
          const uploadPath = join(
            process.cwd(),
            'patient_uploads',
            'patient_video',
          );
          callback(null, uploadPath);
        },
        filename: (req, file, callback) => {
          const uniqueFileName = uuidv4() + extname(file.originalname);
          callback(null, uniqueFileName);
        },
      }),
    }),
  )
  create(
    @UploadedFile() file: Express.Multer.File,
    @Body() createPatientVideoDto: CreatePatientVideoDto,
    @Request() req,
  ) {
    if (!file) {
      throw new BadRequestException('file is required');
    }

    const userId = req.user.userId;
    const filePath = join(
      process.cwd(),
      'patient_uploads',
      'patient_video',
      file.filename,
    );

    return this.patientVideoService.create(
      createPatientVideoDto,
      userId,
      filePath,
      req.user.role,
    );
  }

  @Get()
  findAll(@Query() query: FindPatientVideoQueryDto, @Request() req) {
    return this.patientVideoService.findAll(
      query,
      req.user.userId,
      req.user.role,
    );
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.patientVideoService.findOne(id, req.user.userId, req.user.role);
  }

  @Get(':plan_item_id/progress')
  progress(
    @Param('plan_item_id', ParseIntPipe) planItemId: number,
    @Request() req,
  ) {
    return this.patientVideoService.progressVideo(
      planItemId,
      req.user.userId,
      req.user.role,
    );
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updatePatientVideoDto: UpdatePatientVideoDto,
    @Request() req,
  ) {
    return this.patientVideoService.update(
      id,
      updatePatientVideoDto,
      req.user.userId,
      req.user.role,
    );
  }

  @Patch(':id/review')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.PT, RoleEnum.Admin)
  ptReview(
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
    @Body() body: PatientVideoReviewDto,
  ) {
    return this.patientVideoService.ptReview(
      id,
      req.user.userId,
      body.pt_score,
      body.pt_review ?? '',
    );
  }

  @Post(':id/reanalyze')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.PT, RoleEnum.Admin)
  reanalyze(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.patientVideoService.reanalyze(
      id,
      req.user.userId,
      req.user.role,
    );
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.patientVideoService.remove(id, req.user.userId, req.user.role);
  }
}
