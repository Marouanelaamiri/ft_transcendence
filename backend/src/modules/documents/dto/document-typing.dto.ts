import {
    IsString,
    IsNotEmpty,
    MaxLength,
} from 'class-validator';

export class DocumentTypingDto {

    @IsString()
    @IsNotEmpty()
    @MaxLength(128)
    documentId!: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(50)
    username!: string;
}