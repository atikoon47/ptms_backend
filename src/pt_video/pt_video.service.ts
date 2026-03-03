import { Injectable, NotFoundException } from '@nestjs/common';
import { CreatePtVideoDto } from './dto/create-pt_video.dto';
import { UpdatePtVideoDto } from './dto/update-pt_video.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PtVideo } from './entities/pt_video.entity';
import { pt } from 'src/pt/entities/pt.entity';

@Injectable()
export class PtVideoService {
    constructor(
    @InjectRepository(PtVideo)
    private readonly PtVideoRepository: Repository<PtVideo>,
    @InjectRepository(pt)
    private readonly ptRepository: Repository<pt>,
  ) {}

    async create(createPtVideoDto: CreatePtVideoDto, user_id: number, video_url: string) {
    const ptProfile = await this.ptRepository.findOne({ where: { user_id } });
    if (!ptProfile) {
      throw new NotFoundException('PT profile not found for this user');
    }
    const ptVideo = this.PtVideoRepository.create({
        ...createPtVideoDto,
        pt_id: ptProfile.id,  
        video_url,    
    });
    return this.PtVideoRepository.save(ptVideo);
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
    const ptvideo = await this.PtVideoRepository.findOneBy({id})
    if(!ptvideo){
      throw new NotFoundException('PT videonot found');
    }
    return await this.PtVideoRepository.update(id, updatePtVideoDto);
  }

  async remove(id: number) {
    const ptvideo = await this.PtVideoRepository.findOneBy({id})
    if(!ptvideo){
      throw new NotFoundException('PT videonot found');
    }
    return await this.PtVideoRepository.delete({id});
  }
}
