import { PartialType } from '@nestjs/swagger';
import { CreatePtVideoDto } from './create-pt_video.dto';

export class UpdatePtVideoDto extends PartialType(CreatePtVideoDto) {}
