import {IsIn, IsNotEmpty, IsString, MaxLength, IsOptional } from "class-validator";

export const WORKSPACE_ICON_IDS = [
    "folder",
    "rocket",
    "art",
    "chart",
    "code",
    "search",
    "sprout",
    "idea",
    "books",
    "case",
    "globe",
    "star",
    "target",
    "heart",
    "coffee",
    "puzzle",
] as const;

export class CreateWorkspaceDto {
    @IsNotEmpty()
    @IsString()
    @MaxLength(100)
    name!: string;

    @IsOptional()
    @IsString()
    @IsIn([...WORKSPACE_ICON_IDS])
    icon?: string;
}