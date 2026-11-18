import { Injectable } from '@nestjs/common';
// import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { GoogleGenAI } from '@google/genai';

@Injectable()
export class AiService {
	private readonly ai: GoogleGenAI | null = null;

	constructor() {
		const apiKey =
			process.env.GEMINI_API_KEY ||
			process.env.GOOGLE_API_KEY ||
			'';

		if (!apiKey) {
			console.warn(
				'[AiService] GEMINI_API_KEY / GOOGLE_API_KEY is not defined.',
			);
			return;
		}

		this.ai = new GoogleGenAI({ apiKey });
	}

	async streamAiResponse(
		prompt: string,
		onChunk: (text: string, isComplete: boolean) => void,
		signal?: AbortSignal,
	): Promise<void> {
		if (signal?.aborted) return;
		if (!this.ai) {
			throw new Error(
				'Gemini API key is not configured on the backend server.',
			);
		}

		if (!prompt.trim()) {
			throw new Error('AI prompt cannot be empty.');
		}

		try {
			const geminiStarted = Date.now();
			let firstTextReceived = false;
			const responseStream = await this.ai.models.generateContentStream({
				// model: 'gemini-3.6-flash',
				model: 'gemini-3.5-flash-lite',
				contents: prompt,
				config: {
					abortSignal: signal,
					// thinkingConfig: {
					// 	// thinkingLevel: ThinkingLevel.LOW,
					// 	  thinkingBudget: 0,

					// },
					temperature: 0.3, // lower temperature for more accurate and deterministic responses
					maxOutputTokens: 8192, // increase max tokens for larger responses
					systemInstruction:
						'You are a precise, ultra-fast writing assistant. Output ONLY the requested text modification or summary without conversational filler.',
				},
			});

			for await (const chunk of responseStream) {
				if (signal?.aborted) return;
				if (chunk.text) {
					if (!firstTextReceived) {
						firstTextReceived = true;
						console.log(
							`[AI timing] Gemini first text: ${Date.now() - geminiStarted} ms`,
						);
					}

					onChunk(chunk.text, false);
				}
			}

			if (!signal?.aborted) onChunk('', true);
		} catch (error: unknown) {
			if (signal?.aborted) return;
			const message =
				error instanceof Error
					? error.message
					: 'Unknown error while generating AI response.';

			console.error('[AiService] AI stream failed:', message);

			throw new Error(`AI Stream Error: ${message}`);
		}
	}
}
