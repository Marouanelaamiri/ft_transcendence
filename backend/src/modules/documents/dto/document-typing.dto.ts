import {
    IsString,
    IsNotEmpty,
    MaxLength,
} from 'class-validator';

// Validates the payload sent when a user starts typing.
export class DocumentTypingDto {

    // Identifies the document where typing is happening.
    @IsString()
    @IsNotEmpty()
    @MaxLength(128)
    documentId!: string;

    // The username displayed to collaborators.
    //
    // IMPORTANT: The gateway already retrieves the actual
    // username from its server-side presence records.
    // It should not trust this field as user identity.
    @IsString()
    @IsNotEmpty()
    @MaxLength(50)
    username!: string;
}