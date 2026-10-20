import http from 'node:http';
import { pipeline, env } from '@huggingface/transformers';

// Store the downloaded model inside the Docker image.
env.cacheDir = '/app/model-cache';

// Load the AI model only once.
console.log('Loading moderation model...');

const classifier = await pipeline(
    'text-classification',
    'Xenova/toxic-bert',
    { device: 'cpu', dtype: 'q8' }
);

console.log('Moderation model ready.');

function reply(res, status, data) {
    res.writeHead(status, {
        'Content-Type': 'application/json',
    });
    res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
    if (req.method === 'GET' && req.url === '/health') {
        return reply(res, 200, { ready: true });
    }

    if (req.method !== 'POST' || req.url !== '/check') {
        return reply(res, 404, { error: 'Not found' });
    }

    try {
        let body = '';

        for await (const chunk of req) {
            body += chunk.toString();

            if (body.length > 22000) {
                return reply(res, 413, { error: 'Input too large' });
            }
        }

        const { text } = JSON.parse(body);

        if (typeof text !== 'string' ||
            !text.trim() ||
            text.length > 20000) {
            return reply(res, 400, { error: 'Invalid text' });
        }

        // The model returns scores for toxicity categories.
        const predictions = await classifier(text, {
            top_k: null,
        });

        const strongest = predictions.reduce((a, b) =>
            a.score > b.score ? a : b
        );

        return reply(res, 200, {
            blocked: strongest.score > 0.8,
            score: strongest.score,
            category: strongest.label,
        });

    } catch (error) {
        console.error('Moderation failed:', error);
        return reply(res, 500, {
            error: 'Moderation unavailable',
        });
    }
});

server.listen(3001, '0.0.0.0', () => {
    console.log('Moderation service listening on port 3001');
});