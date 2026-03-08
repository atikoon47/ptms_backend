import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsEnum, IsNotEmpty, IsNumber, IsOptional, Max, Min } from "class-validator";
import { body_part_type } from "src/enum/body_part_type.enum";

export class CreatePatientVideoDto {
    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    @Transform(({ value }) => value === '' ? undefined : Number(value))
    planing_id?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    @Transform(({ value }) => value === '' ? undefined : Number(value))
    plan_item_id?: number;

    @ApiProperty({ enum: body_part_type })
    @IsNotEmpty()
    @IsEnum(body_part_type)
    body_part: body_part_type;

    @ApiPropertyOptional({ minimum: 0, maximum: 10 })
    @IsOptional()
    @IsNumber()
    @Min(0)
    @Max(10)
    @Transform(({ value }) => value === '' ? undefined : Number(value))
    pain_score?: number;
}
