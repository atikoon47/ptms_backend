import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString } from 'class-validator';

export class PatientVideoReviewDto {
  @ApiProperty()
  @Type(() => Number)
  @IsNumber()
  pt_score: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pt_review?: string;
}
