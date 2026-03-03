import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsNotEmpty, IsNumber, IsEnum, IsString, IsOptional } from "class-validator";
import { body_part_type } from "src/enum/body_part_type.enum";

export class CreatePlanItemDto {


    @ApiProperty()
    @IsNotEmpty()
    @IsNumber()
    pt_video_id: number

    @ApiProperty({ enum: body_part_type })
    @IsNotEmpty()
    @IsEnum(body_part_type)
    body_part: body_part_type;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    reps?: number    

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    sets?: number    

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    schedule?: string   

}
