
import {
    IsString,
    IsNotEmpty,
    MaxLength,
    Matches,
} from 'class-validator';

export class UpdateDocumentDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(120)
    @Matches(/\S/, {
        message: 'Title cannot be empty or whitespace',
    })
    title!: string;
}
