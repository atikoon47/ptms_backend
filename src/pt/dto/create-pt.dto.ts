import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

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
}
