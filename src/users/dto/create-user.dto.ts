import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsEnum, IsOptional } from 'class-validator';
import { RoleEnum } from '../enums/role.enum';

export class CreateUserDto {
  @ApiProperty({
    description: 'กรอก username',
    example: 'username1234',
  })
  @IsNotEmpty()
  username: string;

  @ApiProperty({
    description: 'กรอกรหัสผ่าน',
    example: 'Pass1234',
  })
  @IsNotEmpty()
  password_hash: string;

  @ApiProperty({
    description: 'เลือก role ของผู้ใช้',
    enum: RoleEnum,
    example: RoleEnum.Patient,
  })
  @IsEnum(RoleEnum)
  user_role: RoleEnum;
}
