import {
    IsString,
    IsNotEmpty,
    MaxLength,
    IsInt,
    Min,
} from 'class-validator';

export class CursorMoveDto {

    @IsString()
    @IsNotEmpty()
    @MaxLength(128)
    documentId!: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(128)
    userId!: string;

    @IsInt()
    @Min(0)
    line!: number;

    @IsInt()
    @Min(0)
    ch!: number;
}