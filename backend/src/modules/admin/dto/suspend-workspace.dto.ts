import {
    IsString,
    IsNotEmpty,
    MaxLength,
} from 'class-validator';

export class SuspendWorkspaceDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(50)
    reason!: string;
}