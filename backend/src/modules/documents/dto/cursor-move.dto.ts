import {
    IsString,
    IsNotEmpty,
    MaxLength,
    IsInt,
    Min,
} from 'class-validator';

// Validates the payload sent when a user moves their cursor.
export class CursorMoveDto {

    // Identifies the document containing the cursor.
    @IsString()
    @IsNotEmpty()
    @MaxLength(128)
    documentId!: string;

    // TEMPORARY: The frontend sends the user ID.
    //
    // The gateway must continue using the server-side
    // socket session to identify the actual user.
    @IsString()
    @IsNotEmpty()
    @MaxLength(128)
    userId!: string;

    // Zero-based line number.
    //
    // Must be an integer >= 0.
    @IsInt()
    @Min(0)
    line!: number;

    // Zero-based character position within the line.
    //
    // Must be an integer >= 0.
    @IsInt()
    @Min(0)
    ch!: number;
}