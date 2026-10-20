import {
    IsString,
    IsNotEmpty,
    MaxLength,
} from 'class-validator';

// Validates the data received when a user renames a document.
export class RenameDocumentDto {

    // ID of the document being renamed.
    @IsString()
    @IsNotEmpty()
    @MaxLength(128)
    documentId!: string;

    // The new title must be a nonempty string.
    // Limit its length to avoid excessively large titles.
    @IsString()
    @IsNotEmpty()
    @MaxLength(200)
    title!: string;
}