import {
  IsString,
  IsNotEmpty,
  MaxLength,
} from 'class-validator';

export class JoinDocumentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  documentId!: string;
}