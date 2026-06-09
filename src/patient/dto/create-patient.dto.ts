import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsEnum,
  IsDateString,
  Matches,
} from 'class-validator';
import { gender_type } from '../enums/gender_type.enum';

export class CreatePatientDto {
  @ApiProperty({
    description: 'user_id ที่เชื่อมกับตาราง users',
    example: 4,
  })
  @IsNumber()
  user_id: number;

  @ApiProperty({
    description: 'ชื่อ-นามสกุล ผู้ป่วย',
    example: 'Mr. Bob Smith',
  })
  @IsNotEmpty()
  @IsString()
  full_name: string;

  @ApiProperty({
    description: 'วันเกิด (YYYY-MM-DD)',
    example: '1955-05-20',
    required: false,
  })
  @IsOptional()
  @IsDateString()
  birth_date?: string;

  @ApiProperty({
    description: 'เพศ',
    enum: gender_type,
    example: gender_type.Male,
    required: false,
  })
  @IsOptional()
  @IsEnum(gender_type)
  gender?: gender_type;

  @ApiProperty({
    description: 'URL รูปบัตรประชาชน',
    example: 'https://example.com/id_card.jpg',
    required: false,
  })
  @IsOptional()
  @IsString()
  id_card_image_url?: string;

  @ApiProperty({
    description: 'เบอร์โทรศัพท์',
    example: '081-555-0000',
    required: false,
  })
  @IsOptional()
  @IsString()
  phone_number?: string;

  @ApiProperty({
    description: 'ชื่อผู้ดูแล',
    example: 'Alice Smith (Daughter)',
    required: false,
  })
  @IsOptional()
  @IsString()
  caregiver_name?: string;

  @ApiProperty({
    description: 'เบอร์ติดต่อผู้ดูแล',
    example: '081-555-9999',
    required: false,
  })
  @IsOptional()
  @IsString()
  caregiver_contact?: string;

  @ApiProperty({
    description: 'LINE User ID สำหรับรับแจ้งเตือน (format: U + 32 hex chars)',
    example: 'U1234567890abcdef1234567890abcdef',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Matches(/^U[0-9a-f]{32}$/, {
    message:
      'line_user_id must be in LINE User ID format (U + 32 hex characters)',
  })
  line_user_id?: string;
}
