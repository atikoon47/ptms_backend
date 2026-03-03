import { Injectable, NotFoundException } from '@nestjs/common';
import { CreatePatientVideoDto } from './dto/create-patient_video.dto';
import { UpdatePatientVideoDto } from './dto/update-patient_video.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PatientVideo } from './entities/patient_video.entity';
import { patient } from 'src/patient/entities/patient.entity';

@Injectable()
export class PatientVideoService {
  constructor(
    @InjectRepository(PatientVideo)
    private patientVideoRepository: Repository<PatientVideo>,
    @InjectRepository(patient)
    private patientRepository: Repository<patient>,
  ) {}
  async create(createPatientVideoDto: CreatePatientVideoDto, user_id: number, video_url: string) {
    const patientProfile = await this.patientRepository.findOne({ where: { user_id } });
    if (!patientProfile) {
      throw new NotFoundException('patient profile not found for this user');
    }
    const patientVideo = this.patientVideoRepository.create({
      ...createPatientVideoDto,
      patient_id: patientProfile.id,
      video_url,
    });
    return this.patientVideoRepository.save(patientVideo);
  }

  findAll() {
    return this.patientVideoRepository.find();
  }

  findOne(id: number) {
    return this.patientVideoRepository.findOneBy({id});
  }

  update(id: number, updatePatientVideoDto: UpdatePatientVideoDto) {
    return this.patientVideoRepository.update(id, updatePatientVideoDto);
  }

  async remove(id: number) {
    const patientVideo = await this.patientVideoRepository.findOneBy({id});
    if (!patientVideo) {
      throw new NotFoundException('patient video not found for this id');
    }
    return this.patientVideoRepository.delete(id);
  }
}
