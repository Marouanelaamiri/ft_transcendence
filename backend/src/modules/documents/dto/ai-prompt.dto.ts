import {
	IsString,
	IsNotEmpty,
	MaxLength,
	IsInt,
	Min,
	IsOptional,
	IsObject,
	IsIn,
	ValidateNested,
} from 'class-validator';

import { Type } from 'class-transformer';


class ContextRangeDto {

	@IsInt()
	@Min(0)
	startLine!: number;

	@IsInt()
	@Min(0)
	endLine!: number;
}

export class AiPromptDto {
	@IsString()
	@IsNotEmpty()
	@MaxLength(128)
	requestId!: string;

	@IsString()
	@IsNotEmpty()
	@MaxLength(128)
	documentId!: string;

	@IsString()
	@IsNotEmpty()
	@MaxLength(128)
	userId!: string;

	@IsString()
	@IsNotEmpty()
	@MaxLength(20000)
	prompt!: string;

	@IsOptional()
	@IsObject()
	@ValidateNested()
	@Type(() => ContextRangeDto)
	contextRange?: ContextRangeDto;

	@IsIn(['sidebar', 'inline'])
	mode!: 'sidebar' | 'inline';
}
