import {
    IsString,
    IsNotEmpty,
    MaxLength,
    IsInt,
    Min,
    IsArray,
    ArrayNotEmpty,
    ValidateNested,
    IsDefined,
} from 'class-validator';

import { Type } from 'class-transformer';

// Defines a position inside the document.
//
// Example:
// { line: 2, ch: 5 }
//
// Both values must be nonnegative integers.
class EditorPositionDto {
    @IsInt()
    @Min(0)
    line!: number;

    @IsInt()
    @Min(0)
    ch!: number;
}

// Defines the changes sent by the editor.
//
// from: starting position of the edit
// to: ending position of the edit
// text: document content represented as an array of lines
class DocumentChangesDto {

    // Ensure "from" exists and is a valid nested object.
    @IsDefined()
    @ValidateNested()
    @Type(() => EditorPositionDto)
    from!: EditorPositionDto;

    // Ensure "to" exists and is a valid nested object.
    @IsDefined()
    @ValidateNested()
    @Type(() => EditorPositionDto)
    to!: EditorPositionDto;

    // The document content must be an array.
    @IsArray()

    // The array must contain at least one element.
    @ArrayNotEmpty()

    // Every element inside the array must be a string.
    @IsString({ each: true })
    text!: string[];
}

// Main DTO for the "doc:edit" Socket.IO event.
//
// NestJS validates the incoming payload against this class
// before executing DocumentGateway.handleEdit().
export class DocumentEditDto {

    // Identifies the document being edited.
    @IsString()
    @IsNotEmpty()
    @MaxLength(128)
    documentId!: string;

    // TEMPORARY: Required for compatibility with the frontend.
    //
    // The gateway already uses the user ID from the
    // server-side socket session for authorization.
    //
    // Never trust this client-provided value as proof of identity.
    @IsString()
    @IsNotEmpty()
    @MaxLength(128)
    userId!: string;

    // Nested edit data must exist and follow
    // the DocumentChangesDto structure.
    @IsDefined()
    @ValidateNested()
    @Type(() => DocumentChangesDto)
    changes!: DocumentChangesDto;
}