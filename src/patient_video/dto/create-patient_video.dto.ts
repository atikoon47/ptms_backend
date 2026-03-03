import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min } from "class-validator";
import { body_part_type } from "src/enum/body_part_type.enum";

export class CreatePatientVideoDto {
    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    planing_id?: number;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    video_url: string;

    @ApiProperty({ enum: body_part_type })
    @IsNotEmpty()
    @IsEnum(body_part_type)
    body_part: body_part_type;

    @ApiPropertyOptional({ minimum: 0, maximum: 10 })
    @IsOptional()
    @IsNumber()
    @Min(0)
    @Max(10)
    pain_score?: number;
}
