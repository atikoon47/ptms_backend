import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsArray, IsDateString, IsNotEmpty, IsNumber, IsOptional, IsString, ValidateNested } from "class-validator";
import { CreatePlanItemDto } from "src/plan_item/dto/create-plan_item.dto";

export class CreatePlaningDto {
    @ApiProperty()
    @IsNotEmpty()
    @IsNumber()
    patient_id:number

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    plan_name:string

    @ApiPropertyOptional()
    @IsOptional()
    @IsDateString()
    end_date?: string;


    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    objective: string


    @ApiPropertyOptional({ type: [CreatePlanItemDto] })
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreatePlanItemDto)
    plan_items: CreatePlanItemDto[];
}
