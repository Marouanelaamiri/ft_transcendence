import {
    IsString,
    IsNotEmpty,
    MaxLength,
    Matches,
} from 'class-validator';

export class CreateDocumentDto {
    @IsString()
    @IsNotEmpty()
    workspaceId!: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(120)
    @Matches(/\S/, {
        message: 'Title cannot be empty or whitespace',
    })
    title!: string;
}
