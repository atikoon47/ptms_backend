import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { patient } from './entities/patient.entity';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';

@Injectable()
export class PatientService {
  constructor(
    @InjectRepository(patient)
    private readonly patientRepository: Repository<patient>,
  ) {}

  async create(createPatientDto: CreatePatientDto): Promise<patient> {
    const newPatient = this.patientRepository.create(createPatientDto);
    return await this.patientRepository.save(newPatient);
  }

  async findAll(): Promise<patient[]> {
    return await this.patientRepository.find({ relations: ['user'] });
  }

  async findOne(id: number): Promise<patient> {
    const found = await this.patientRepository.findOne({
      where: { id },
      relations: ['user'],
    });
    if (!found) {
      throw new NotFoundException(`Patient #${id} not found`);
    }
    return found;
  }

  async update(
    id: number,
    updatePatientDto: UpdatePatientDto,
  ): Promise<patient> {
    const found = await this.findOne(id);
    Object.assign(found, updatePatientDto);
    return await this.patientRepository.save(found);
  }

  async remove(id: number): Promise<void> {
    const found = await this.findOne(id);
    await this.patientRepository.remove(found);
  }
}
