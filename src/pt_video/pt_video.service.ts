import { Injectable, NotFoundException } from '@nestjs/common';
import { CreatePtVideoDto } from './dto/create-pt_video.dto';
import { UpdatePtVideoDto } from './dto/update-pt_video.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PtVideo } from './entities/pt_video.entity';
import { pt } from 'src/pt/entities/pt.entity';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';

const FormData = require('form-data');
import * as fs from 'fs';

@Injectable()
export class PtVideoService {
  constructor(
    @InjectRepository(PtVideo)
    private readonly PtVideoRepository: Repository<PtVideo>,
    @InjectRepository(pt)
    private readonly ptRepository: Repository<pt>,
    private httpService: HttpService,
    private configService: ConfigService,
  ) {}

  async create(
    createPtVideoDto: CreatePtVideoDto,
    user_id: number,
    video_url: string,
  ) {
    const ptProfile = await this.ptRepository.findOne({ where: { user_id } });
    if (!ptProfile) {
      throw new NotFoundException('PT profile not found for this user');
    }

    // 1. บันทึก record ก่อน
    const ptVideo = await this.PtVideoRepository.save(
      this.PtVideoRepository.create({
        ...createPtVideoDto,
        pt_id: ptProfile.id,
        video_url,
      }),
    );

    // 2. เรียก FastAPI วิเคราะห์ → ได้ ROM → เก็บลง target_angle
    try {
      const formData = new FormData();
      formData.append('file', fs.createReadStream(video_url));
      formData.append('body_part', createPtVideoDto.body_part);

      const aiServiceUrl =
        this.configService.get<string>('AI_SERVICE_URL') ||
        'http://localhost:8000';
      const aiResult = await this.httpService.axiosRef.post(
        `${aiServiceUrl}/analyze`,
        formData,
        { headers: formData.getHeaders() },
      );

      if (aiResult.data.rom !== undefined && aiResult.data.rom !== null) {
        await this.PtVideoRepository.update(ptVideo.id, {
          target_angle: aiResult.data.rom,
        });
      }
    } catch (error) {
      console.error('FastAPI analyze failed:', error.message);
    }

    return this.PtVideoRepository.findOne({ where: { id: ptVideo.id } });
  }

  async findAll() {
    const ptVideo = await this.PtVideoRepository.find();
    return ptVideo;
  }

  async findOne(id: number) {
    const ptvideo = await this.PtVideoRepository.findOne({ where: { id } });
    return ptvideo;
  }

  async update(id: number, updatePtVideoDto: UpdatePtVideoDto) {
    const ptvideo = await this.PtVideoRepository.findOneBy({ id });
    if (!ptvideo) {
      throw new NotFoundException('PT video not found');
    }
    return await this.PtVideoRepository.update(id, updatePtVideoDto);
  }

  async remove(id: number) {
    const ptvideo = await this.PtVideoRepository.findOneBy({ id });
    if (!ptvideo) {
      throw new NotFoundException('PT video not found');
    }
    return await this.PtVideoRepository.delete({ id });
  }
}
