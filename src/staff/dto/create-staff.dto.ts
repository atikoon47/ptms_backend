import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateStaffDto {
  @ApiProperty({
    description: 'user_id ที่เชื่อมกับตาราง users',
    example: 3,
  })
  @IsNumber()
  user_id: number;

  @ApiProperty({
    description: 'ชื่อ-นามสกุล เจ้าหน้าที่',
    example: 'Nurse Jane',
  })
  @IsNotEmpty()
  @IsString()
  full_name: string;

  @ApiProperty({
    description: 'เบอร์โทรศัพท์',
    example: '089-999-8888',
    required: false,
  })
  @IsOptional()
  @IsString()
  phone_number?: string;
}
