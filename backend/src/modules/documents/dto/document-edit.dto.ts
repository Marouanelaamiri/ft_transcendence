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

class EditorPositionDto {
	@IsInt()
	@Min(0)
	line!: number;

	@IsInt()
	@Min(0)
	ch!: number;
}

class DocumentChangesDto {

	@IsDefined()
	@ValidateNested()
	@Type(() => EditorPositionDto)
	from!: EditorPositionDto;

	@IsDefined()
	@ValidateNested()
	@Type(() => EditorPositionDto)
	to!: EditorPositionDto;
	@IsArray()
	@ArrayNotEmpty()
	@IsString({ each: true })
	text!: string[];
}

export class DocumentEditDto {

	@IsString()
	@IsNotEmpty()
	@MaxLength(128)
	documentId!: string;

	@IsString()
	@IsNotEmpty()
	@MaxLength(128)
	userId!: string;

	@IsInt()
	@Min(0)
	baseVersion!: number;


	
	@IsDefined()
	@ValidateNested()
	@Type(() => DocumentChangesDto)
	changes!: DocumentChangesDto;


}