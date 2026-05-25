import {
  BadRequestException,
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { PtVideoService } from './pt_video.service';
import { CreatePtVideoDto } from './dto/create-pt_video.dto';
import { UpdatePtVideoDto } from './dto/update-pt_video.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { v4 as uuidv4 } from 'uuid';
import {
  ApiOperation,
  ApiConsumes,
  ApiBody,
  ApiBearerAuth,
} from '@nestjs/swagger';

@Controller('pt-video')
export class PtVideoController {
  constructor(private readonly ptVideoService: PtVideoService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'สร้างวิดีโอ' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary', description: 'ไฟล์วิดีโอ' },
        title: { type: 'string', example: 'Basic Elbow Flexion' },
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
      },
      required: ['file', 'title', 'body_part'],
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads/pt_video',
        filename: (req, file, callback) => {
          console.log(file);
          const uniqueFileName = uuidv4() + extname(file.originalname);
          callback(null, uniqueFileName);
        },
      }),
    }),
  )
  create(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: CreatePtVideoDto,
    @Request() req,
  ) {
    if (!file) {
      throw new BadRequestException('file is required');
    }
    const user_id = req.user.userId;
    // Convert to URL path for static serving
    const urlPath = `/uploads/pt_video/${file.filename}`;
    return this.ptVideoService.create(dto, user_id, urlPath);
  }

  @Get()
  findAll() {
    return this.ptVideoService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.ptVideoService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updatePtVideoDto: UpdatePtVideoDto) {
    return this.ptVideoService.update(+id, updatePtVideoDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.ptVideoService.remove(+id);
  }
}
