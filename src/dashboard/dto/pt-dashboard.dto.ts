import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class PatientSummary {
  @ApiProperty()
  @IsNumber()
  patient_id: number;

  @ApiProperty()
  @IsString()
  name: string;

  @ApiProperty({ type: Number, required: false })
  latest_qom: number | null;

  @ApiProperty({ type: String, required: false })
  last_upload: string | null;
}

export class PtDashboardDto {
  @ApiProperty()
  @IsNumber()
  pending_reviews: number;

  @ApiProperty()
  @IsNumber()
  total_patients: number;

  @ApiProperty({ type: [PatientSummary] })
  @ValidateNested({ each: true })
  @Type(() => PatientSummary)
  patients_summary: PatientSummary[];
}
