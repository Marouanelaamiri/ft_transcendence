import http from 'node:http';
import { pipeline, env } from '@huggingface/transformers';

const MAX_TEXT_LENGTH = 20_000;
const MAX_BODY_BYTES = MAX_TEXT_LENGTH * 6 + 1024; // 6 bytes per character for UTF-8, plus some overhead for JSON formatting
const TOXICITY_THRESHOLD = 0.8;

env.cacheDir = '/app/model-cache';

console.log('Loading moderation model...');

const classifyToxicity = await pipeline(
	'text-classification',
	'Xenova/toxic-bert',
	{ device: 'cpu', dtype: 'q8' }
);

console.log('Moderation model ready.');

function sendJson(response, statusCode, data) {
	response.writeHead(statusCode, {
		'Content-Type': 'application/json',
	});
	response.end(JSON.stringify(data));
}

const server = http.createServer(async (request, response) => {
	if (request.method === 'GET' && request.url === '/health') {
		return sendJson(response, 200, { ready: true });
	}

	if (request.method !== 'POST' || request.url !== '/check') {
		return sendJson(response, 404, { error: 'Not found' });
	}

	try {
		const chunks = [];
		let bytes = 0;

		for await (const chunk of request.iterator({ destroyOnReturn: false })) {
			bytes += chunk.length;
			if (bytes > MAX_BODY_BYTES) {
				response.setHeader('Connection', 'close');
				return sendJson(response, 413, {
					error: `JSON body exceeds ${MAX_BODY_BYTES} bytes.`,
				});
			}

			chunks.push(chunk);
		}

		let body;
		try {
			// Decode once so a UTF-8 character can safely span two chunks.
			body = JSON.parse(Buffer.concat(chunks, bytes).toString('utf8'));
		} catch {
			return sendJson(response, 400, { error: 'Invalid JSON body.' });
		}

		const text = body?.text;
		if (typeof text !== 'string' || !text.trim()) {
			return sendJson(response, 400, { error: 'Text is required.' });
		}

		if (text.length > MAX_TEXT_LENGTH) {
			return sendJson(response, 413, {
				error: `Text exceeds ${MAX_TEXT_LENGTH} characters.`,
			});
		}
		const tokenCount = classifyToxicity.tokenizer.encode(text, {
			add_special_tokens: true,
		}).length;

		if (tokenCount > 512) {
			return sendJson(response, 413, {
				error: 'Text is too long to moderate. Shorten it and try again.',
			});
		}
		const categoryScores = await classifyToxicity(text, {
			top_k: null,
		});

		const highestScoringCategory = categoryScores.reduce(
			(highest, current) =>
				highest.score > current.score ? highest : current
		);

		return sendJson(response, 200, {
			blocked: highestScoringCategory.score > TOXICITY_THRESHOLD,
			score: highestScoringCategory.score,
			category: highestScoringCategory.label,
		});
	} catch (error) {
		console.error('Moderation failed:', error);

		return sendJson(response, 500, {
			error: 'Moderation unavailable',
		});
	}
});
//why 3001
server.listen(3001, '0.0.0.0', () => {
	console.log('Moderation service listening on port 3001');
});