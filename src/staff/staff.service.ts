import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { staff } from './entities/staff.entity';
import { CreateStaffDto } from './dto/create-staff.dto';
import { UpdateStaffDto } from './dto/update-staff.dto';

@Injectable()
export class StaffService {
  constructor(
    @InjectRepository(staff)
    private readonly staffRepository: Repository<staff>,
  ) {}

  async create(createStaffDto: CreateStaffDto): Promise<staff> {
    const newStaff = this.staffRepository.create(createStaffDto);
    return await this.staffRepository.save(newStaff);
  }

  async findAll(): Promise<staff[]> {
    return await this.staffRepository.find({ relations: ['user'] });
  }

  async findOne(id: number): Promise<staff> {
    const found = await this.staffRepository.findOne({
      where: { id },
      relations: ['user'],
    });
    if (!found) {
      throw new NotFoundException(`Staff #${id} not found`);
    }
    return found;
  }

  async update(id: number, updateStaffDto: UpdateStaffDto): Promise<staff> {
    const found = await this.findOne(id);
    Object.assign(found, updateStaffDto);
    return await this.staffRepository.save(found);
  }

  async remove(id: number): Promise<void> {
    const found = await this.findOne(id);
    await this.staffRepository.remove(found);
  }
}
