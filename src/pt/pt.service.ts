import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { pt } from './entities/pt.entity';
import { CreatePtDto } from './dto/create-pt.dto';
import { UpdatePtDto } from './dto/update-pt.dto';

@Injectable()
export class PtService {
  constructor(
    @InjectRepository(pt)
    private readonly ptRepository: Repository<pt>,
  ) {}

  async create(createPtDto: CreatePtDto): Promise<pt> {
    const ptEntity = this.ptRepository.create(createPtDto);
    return await this.ptRepository.save(ptEntity);
  }

  async findAll(): Promise<pt[]> {
    return await this.ptRepository.find({ relations: ['user'] });
  }

  async findOne(id: number): Promise<pt> {
    const ptEntity = await this.ptRepository.findOne({
      where: { id },
      relations: ['user'],
    });
    if (!ptEntity) {
      throw new NotFoundException(`PT #${id} not found`);
    }
    return ptEntity;
  }

  async update(id: number, updatePtDto: UpdatePtDto): Promise<pt> {
    const ptEntity = await this.findOne(id);
    Object.assign(ptEntity, updatePtDto);
    return await this.ptRepository.save(ptEntity);
  }

  async remove(id: number): Promise<void> {
    const ptEntity = await this.findOne(id);
    await this.ptRepository.remove(ptEntity);
  }
}
