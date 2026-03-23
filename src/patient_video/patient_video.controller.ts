import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Request,
  Query,
} from '@nestjs/common';
import { PatientVideoService } from './patient_video.service';
import { CreatePatientVideoDto } from './dto/create-patient_video.dto';
import { UpdatePatientVideoDto } from './dto/update-patient_video.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { v4 as uuidv4 } from 'uuid';
import { ConfigService } from '@nestjs/config';

@Controller('patient-video')
export class PatientVideoController {
  constructor(
    private readonly patientVideoService: PatientVideoService,
    private readonly configService: ConfigService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'อัปโหลดวิดีโอคนไข้' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary', description: 'ไฟล์วิดีโอ' },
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
        planing_id: { type: 'number', description: 'ID แผน (optional)' },
        pain_score: {
          type: 'number',
          description: 'คะแนนความเจ็บ 0-10 (optional)',
        },
      },
      required: ['file', 'body_part'],
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (req, file, callback) => {
          // ใช้ absolute path แทน relative path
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
    const user_id = req.user.userId;
    // ใช้ absolute path สำหรับ file system
    const filePath = join(
      process.cwd(),
      'patient_uploads',
      'patient_video',
      file.filename,
    );

    return this.patientVideoService.create(
      createPatientVideoDto,
      user_id,
      filePath,
    );
  }

  @Get()
  findAll(
    @Query('patient_id') patientId?: string,
    @Query('pt_id') ptId?: string,
  ) {
    return this.patientVideoService.findAll(
      patientId ? +patientId : undefined,
      ptId ? +ptId : undefined,
    );
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.patientVideoService.findOne(+id);
  }

  @Get(':plan_item_id/progress')
  progress(@Param('plan_item_id') plan_item_id: string) {
    return this.patientVideoService.progressVideo(+plan_item_id);
  }
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updatePatientVideoDto: UpdatePatientVideoDto,
  ) {
    return this.patientVideoService.update(+id, updatePatientVideoDto);
  }

  @Patch(':id/review')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  ptReview(@Param('id') id: number, @Request() req, @Body() body) {
    return this.patientVideoService.ptReview(
      id,
      req.user.userId,
      body.pt_score,
      body.pt_review,
    );
  }

  @Post(':id/reanalyze')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Re-analyze video with AI (for testing)' })
  async reanalyze(@Param('id') id: number) {
    return this.patientVideoService.reanalyze(id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.patientVideoService.remove(+id);
  }
}
