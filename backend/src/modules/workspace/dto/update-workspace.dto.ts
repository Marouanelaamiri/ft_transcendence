import { IsNotEmpty, IsString, MaxLength } from "class-validator";

export class UpdateWorkspaceDto {
    @IsNotEmpty()
    @IsString()
    @MaxLength(100)
    name!: string;
}