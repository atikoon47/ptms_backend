import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PatientService } from './patient.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';

@ApiTags('Patient (ผู้ป่วย)')
@Controller('patient')
export class PatientController {
  constructor(private readonly patientService: PatientService) {}

  @Post()
  @ApiOperation({ summary: 'เพิ่มผู้ป่วยใหม่' })
  create(@Body() createPatientDto: CreatePatientDto) {
    return this.patientService.create(createPatientDto);
  }

  @Get()
  @ApiOperation({ summary: 'ดึงข้อมูลผู้ป่วยทั้งหมด' })
  findAll() {
    return this.patientService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'ดึงข้อมูลผู้ป่วยตาม ID' })
  findOne(@Param('id') id: string) {
    return this.patientService.findOne(+id);
  }

  @Get(':id/with-videos')
  @ApiOperation({ summary: 'ดึงข้อมูลผู้ป่วยพร้อมวิดีโอ (สำหรับ PT)' })
  findOneWithVideos(@Param('id') id: string) {
    return this.patientService.findOneWithVideos(+id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'แก้ไขข้อมูลผู้ป่วย' })
  update(@Param('id') id: string, @Body() updatePatientDto: UpdatePatientDto) {
    return this.patientService.update(+id, updatePatientDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'ลบผู้ป่วย' })
  remove(@Param('id') id: string) {
    return this.patientService.remove(+id);
  }
}
