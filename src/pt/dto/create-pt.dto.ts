import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';

export class CreatePtDto {
  @ApiProperty({
    description: 'user_id ที่เชื่อมกับตาราง users',
    example: 2,
  })
  @IsNumber()
  user_id: number;

  @ApiProperty({
    description: 'ชื่อ-นามสกุล นักกายภาพ',
    example: 'Dr. Somchai Jai-dee',
  })
  @IsNotEmpty()
  @IsString()
  full_name: string;

  @ApiProperty({
    description: 'เบอร์โทรศัพท์',
    example: '081-111-2222',
    required: false,
  })
  @IsOptional()
  @IsString()
  phone_number?: string;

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
