import { PartialType } from '@nestjs/swagger';
import { CreatePatientVideoDto } from './create-patient_video.dto';

export class UpdatePatientVideoDto extends PartialType(CreatePatientVideoDto) {}
