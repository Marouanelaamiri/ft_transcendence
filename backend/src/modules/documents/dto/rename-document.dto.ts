import {
    IsString,
    IsNotEmpty,
    MaxLength,
} from 'class-validator';

export class RenameDocumentDto {

    // ID of the document being renamed.
    @IsString()
    @IsNotEmpty()
    @MaxLength(128)
    documentId!: string;

    @IsString()
    @MaxLength(200)
    title!: string;
}