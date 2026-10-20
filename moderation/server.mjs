// Import Node's built-in HTTP module to create the moderation web server.
import http from 'node:http';
// Import the Hugging Face pipeline factory and environment configuration.
import { pipeline, env } from '@huggingface/transformers';

// Store downloaded model files in the Docker image's persistent cache directory.
env.cacheDir = '/app/model-cache';

// Load the AI model once when the service starts so requests can reuse it.
console.log('Loading moderation model...');

// Create a CPU-optimized text-classification pipeline using the toxic-content model.
const classifier = await pipeline(
    'text-classification',
    'Xenova/toxic-bert',
    { device: 'cpu', dtype: 'q8' }
);

// Report that model initialization has completed successfully.
console.log('Moderation model ready.');

// Send a JSON response with the requested HTTP status code.
function reply(res, status, data) {
    // Set the response type before serializing and sending the response body.
    res.writeHead(status, {
        'Content-Type': 'application/json',
    });
    // Convert the response object to JSON and finish the request.
    res.end(JSON.stringify(data));
}

// Create an asynchronous HTTP request handler for health checks and moderation.
const server = http.createServer(async (req, res) => {
    // Expose a lightweight endpoint for checking whether the service is ready.
    if (req.method === 'GET' && req.url === '/health') {
        return reply(res, 200, { ready: true });
    }

    // Reject every method and path other than the moderation endpoint.
    if (req.method !== 'POST' || req.url !== '/check') {
        return reply(res, 404, { error: 'Not found' });
    }

    try {
        // Collect the incoming request body as text.
        let body = '';

        // Read each request chunk and stop processing oversized input early.
        for await (const chunk of req) {
            body += chunk.toString();

            // Limit the body size to protect the service from excessive input.
            if (body.length > 22000) {
                return reply(res, 413, { error: 'Input too large' });
            }
        }

        // Parse the JSON body and extract the text to classify.
        const { text } = JSON.parse(body);

        // Require non-empty string input within the supported text length.
        if (typeof text !== 'string' ||
            !text.trim() ||
            text.length > 20000) {
            return reply(res, 400, { error: 'Invalid text' });
        }

        // Ask the model for scores for every toxicity category.
        const predictions = await classifier(text, {
            top_k: null,
        });

        // Select the category with the highest confidence score.
        const strongest = predictions.reduce((a, b) =>
            a.score > b.score ? a : b
        );

        // Return the moderation decision, confidence score, and category label.
        return reply(res, 200, {
            blocked: strongest.score > 0.8,
            score: strongest.score,
            category: strongest.label,
        });

    } catch (error) {
        // Log unexpected parsing or model errors without exposing internal details.
        console.error('Moderation failed:', error);
        // Tell the caller that the moderation request could not be completed.
        return reply(res, 500, {
            error: 'Moderation unavailable',
        });
    }
});

// Listen on all network interfaces so the service is reachable from its container.
server.listen(3001, '0.0.0.0', () => {
    // Log the address once the server has started accepting requests.
    console.log('Moderation service listening on port 3001');
});