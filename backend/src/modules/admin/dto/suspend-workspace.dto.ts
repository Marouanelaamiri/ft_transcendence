import {
    IsString,
    IsNotEmpty,
    MaxLength,
} from 'class-validator';

export class SuspendWorkspaceDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(500)
    reason!: string;
}