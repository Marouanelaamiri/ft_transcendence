FROM node:20-bookworm-slim

WORKDIR /app

# CPU-only: skip unnecessary GPU installation.
ENV ONNXRUNTIME_NODE_INSTALL=skip

COPY package.json ./

RUN npm install

COPY server.js ./

# Download model during image build.
RUN node --input-type=module -e \
    "import {pipeline,env} from '@huggingface/transformers'; \
    env.cacheDir='/app/model-cache'; \
    await pipeline('text-classification','Xenova/toxic-bert',{device:'cpu',dtype:'q8'});"

CMD ["node", "server.js"]