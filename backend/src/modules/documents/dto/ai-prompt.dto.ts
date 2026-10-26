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

// Optional range of document lines used as AI context.
//
// Both values must be nonnegative integers.
class ContextRangeDto {

	// First line of the selected range.
	@IsInt()
	@Min(0)
	startLine!: number;

	// Last line of the selected range.
	@IsInt()
	@Min(0)
	endLine!: number;
}

// Validates the data sent through the "ai:prompt" event.
//
// Validation happens before DocumentGateway.handleAiPrompt()
// executes its permission checks or calls Gemini.
export class AiPromptDto {
	// Correlates streamed chunks and errors with the originating request.
	@IsString()
	@IsNotEmpty()
	@MaxLength(128)
	requestId!: string;

	// Document associated with this AI request.
	@IsString()
	@IsNotEmpty()
	@MaxLength(128)
	documentId!: string;

	// The user who initiated the AI request.
	//
	// This is a temporary measure while the frontend
	// is being updated to use server-side authentication.
	@IsString()
	@IsNotEmpty()
	@MaxLength(128)
	userId!: string;

	// Instructions or text sent to Gemini.
	//
	// We limit the length to prevent extremely large
	// payloads from being sent in one request.
	@IsString()
	@IsNotEmpty()
	@MaxLength(20000)
	prompt!: string;

	// Some AI requests include a selected document range.
	//
	// @IsOptional allows this property to be omitted.
	// @ValidateNested validates its inner fields.
	// @Type creates a ContextRangeDto instance at runtime.
	@IsOptional()
	@IsObject()
	@ValidateNested()
	@Type(() => ContextRangeDto)
	contextRange?: ContextRangeDto;

	// Distinguishes sidebar questions from inline editor actions.
	@IsIn(['sidebar', 'inline'])
	mode!: 'sidebar' | 'inline';
}
