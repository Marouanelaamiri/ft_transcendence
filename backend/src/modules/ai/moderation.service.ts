
import { Injectable } from '@nestjs/common';

export interface ModerationResult {
    blocked: boolean;
    score: number;
    category: string;
}

@Injectable()
export class ModerationService {
    // Docker Compose lets containers communicate by service name.
    private readonly url =
        process.env.MODERATION_URL ?? 'http://moderation:3001';

    async check(text: string, signal?: AbortSignal): Promise<ModerationResult> {
        // Ask our local AI container to classify the text.
        const response = await fetch(`${this.url}/check`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ text }),

            // Don't make the user wait indefinitely.
            signal: signal
                ? AbortSignal.any([signal, AbortSignal.timeout(5000)])
                : AbortSignal.timeout(5000),
        });

        if (!response.ok) {
            throw new Error('Moderation service unavailable');
        }

        // Validate the response before using it.
        const result: unknown = await response.json();

        if (
            typeof result !== 'object' ||
            result === null ||
            !('blocked' in result) ||
            typeof result.blocked !== 'boolean' ||
            !('score' in result) ||
            typeof result.score !== 'number' ||
            !Number.isFinite(result.score) ||
            result.score < 0 ||
            result.score > 1 ||
            !('category' in result) ||
            typeof result.category !== 'string'
        ) {
            throw new Error('Invalid moderation response');
        }

        return result as ModerationResult;
    }
}
