import { PartialType } from '@nestjs/swagger';
import { CreatePtDto } from './create-pt.dto';

export class UpdatePtDto extends PartialType(CreatePtDto) {}
