import {
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

// DTO = Data Transfer Object.
//
// This class describes the data the frontend must send
// when it wants to join a document.
//
// Unlike TypeScript interfaces, DTO classes exist at runtime.
// NestJS can therefore validate incoming data using decorators.

export class JoinDocumentDto {

  // The document ID must be a nonempty string.
  // MaxLength prevents clients from sending excessively long IDs.
  @IsString()
  @IsNotEmpty()
  @MaxLength(128) //128 because the documentId is a UUID v4, which is 36 characters long, but we allow for future changes.
  documentId!: string;

  // TEMPORARY: The frontend currently sends the user ID.
  //
  // Later, when Person 4's JWT authentication is integrated,
  // the backend should obtain the authenticated user ID
  // from the socket session instead of trusting this value.
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  userId!: string;

  // The display name must be a nonempty string
  // containing at most 50 characters.
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  username!: string;
}