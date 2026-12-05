import { Injectable } from '@nestjs/common';

type OpenRouterChunk = {
	error?: { code?: number | string };
	choices?: Array<{
		delta?: { content?: string | null };
		finish_reason?: string | null;
	}>;
};

function openRouterError(code?: number | string): Error {
	switch (String(code)) {
		case '401':
		case '403':
			return new Error('OpenRouter access failed. Check your API key and model access.');
		case '402':
			return new Error('OpenRouter credit or key spending limit reached.');
		case '429':
			return new Error('OpenRouter rate limit reached. Try again later.');
		default:
			return new Error('OpenRouter could not finish this request. Try again.');
	}
}

@Injectable()
export class AiService {
	private readonly apiKey: string;

	constructor() {
		this.apiKey = process.env.AI_API_KEY?.trim() || '';

		if (!this.apiKey) {
			console.warn('[AiService] OPENROUTER_API_KEY is not defined.');
		}
	}

	async streamAiResponse(
		prompt: string,
		onChunk: (text: string, isComplete: boolean) => void,
		signal?: AbortSignal,
	): Promise<void> {
		if (signal?.aborted) return;
		if (!this.apiKey) {
			throw new Error('OpenRouter API key is not configured on the backend server.');
		}

		if (!prompt.trim()) {
			throw new Error('AI prompt cannot be empty.');
		}

		try {
			const startedAt = Date.now();
			let firstTextReceived = false;
			let finishedNormally = false;
			const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
				method: 'POST',
				headers: {
					Authorization: `Bearer ${this.apiKey}`,
					'Content-Type': 'application/json',
					Accept: 'text/event-stream',
				},
				body: JSON.stringify({
					model: process.env.OPENROUTER_MODEL?.trim() || 'openrouter/free',
					stream: true,
					temperature: 0.3,
					max_tokens: 8192,
					messages: [
						{
							role: 'system',
							content: 'You are a precise, ultra-fast writing assistant. Output ONLY the requested text modification or summary without conversational filler.',
						},
						{ role: 'user', content: prompt },
					],
				}),
				signal,
			});

			if (!response.ok || !response.body
				|| !response.headers.get('content-type')?.includes('text/event-stream')) {
				await response.body?.cancel().catch(() => undefined);
				throw openRouterError(response.status);
			}

			const reader = response.body.getReader();
			const decoder = new TextDecoder();
			let buffer = '';

			try {
				while (!signal?.aborted) {
					const { done, value } = await reader.read();
					if (signal?.aborted) return;
					if (done) break;

					// A network chunk can contain half an event or several events.
					const events = (buffer + decoder.decode(value, { stream: true }))
						.split(/\r?\n\r?\n/);
					buffer = events.pop() ?? '';

					for (const event of events) {
						if (signal?.aborted) return;

						const data = event.split(/\r?\n/)
							.filter(line => line.startsWith('data:'))
							.map(line => line.slice(5).replace(/^ /, ''))
							.join('\n');
						if (!data) continue;

						if (data === '[DONE]') {
							// Don't commit an empty, truncated or failed inline edit.
							if (!firstTextReceived || !finishedNormally) {
								throw new Error('OpenRouter returned no complete text.');
							}
							onChunk('', true);
							return;
						}

						let chunk: OpenRouterChunk;
						try {
							chunk = JSON.parse(data);
						} catch {
							throw new Error('OpenRouter returned an invalid stream.');
						}
						if (!chunk || typeof chunk !== 'object') {
							throw new Error('OpenRouter returned an invalid stream.');
						}
						if (chunk.error) throw openRouterError(chunk.error.code);

						const choice = chunk.choices?.[0];
						const reason = choice?.finish_reason;
						if (reason && reason !== 'stop') {
							throw new Error('OpenRouter did not finish the response normally.');
						}
						if (reason === 'stop') finishedNormally = true;

						const text = choice?.delta?.content;
						if (typeof text === 'string' && text.length > 0) {
							if (!firstTextReceived && text.trim().length > 0) {
								firstTextReceived = true;
								console.log(`[AI timing] OpenRouter first text: ${Date.now() - startedAt} ms`);
							}
							onChunk(text, false);
						}
					}
				}

				if (!signal?.aborted) {
					throw new Error('OpenRouter stream ended before completion. Try again.');
				}
			} finally {
				await reader.cancel().catch(() => undefined);
				reader.releaseLock();
			}
		} catch (error: unknown) {
			if (signal?.aborted) return;
			const message = error instanceof Error ? error.message : 'Unknown AI error.';
			console.error('[AiService] AI stream failed:', message);
			throw new Error(`AI Stream Error: ${message}`);
		}
	}
}