import { ApiProperty } from "@nestjs/swagger"
import { IsNotEmpty, IsString, IsEnum } from "class-validator"
import { body_part_type } from "src/enum/body_part_type.enum"

export class CreatePtVideoDto {
    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    title: string

    /*@ApiProperty()
    @IsNotEmpty()
    @IsString()
    video_url: string  */

    @ApiProperty({ enum: body_part_type })
    @IsNotEmpty()
    @IsEnum(body_part_type)
    body_part: body_part_type

}
