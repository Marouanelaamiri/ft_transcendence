import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';
import type { InlineAiApplyPayload } from '../../../../../shared/types/shared-websocket-types';

export class ApplyInlineAiDto implements InlineAiApplyPayload {
	@IsString()
	@IsNotEmpty()
	@MaxLength(128)
	documentId!: string;

	@IsInt()
	@Min(0)
	baseVersion!: number;

	@IsInt()
	@Min(0)
	startIndex!: number;

	@IsInt()
	@Min(0)
	endIndex!: number;

	@IsString()
	replacement!: string;
}
