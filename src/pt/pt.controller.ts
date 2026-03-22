import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PtService } from './pt.service';
import { CreatePtDto } from './dto/create-pt.dto';
import { UpdatePtDto } from './dto/update-pt.dto';

@ApiTags('PT (นักกายภาพ)')
@Controller('pt')
export class PtController {
  constructor(private readonly ptService: PtService) {}

  @Post()
  @ApiOperation({ summary: 'เพิ่มนักกายภาพใหม่' })
  create(@Body() createPtDto: CreatePtDto) {
    return this.ptService.create(createPtDto);
  }

  @Get()
  @ApiOperation({ summary: 'ดึงข้อมูลนักกายภาพทั้งหมด' })
  findAll() {
    return this.ptService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'ดึงข้อมูลนักกายภาพตาม ID' })
  findOne(@Param('id') id: string) {
    return this.ptService.findOne(+id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'แก้ไขข้อมูลนักกายภาพ' })
  update(@Param('id') id: string, @Body() updatePtDto: UpdatePtDto) {
    return this.ptService.update(+id, updatePtDto);
  } /*
  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(@Param('id') id: string, @Body() dto, @Request() req) {
    return this.ptService.update(+id, req.user.userId, dto);
}*/
  @Delete(':id')
  @ApiOperation({ summary: 'ลบนักกายภาพ' })
  remove(@Param('id') id: string) {
    return this.ptService.remove(+id);
  }
}
