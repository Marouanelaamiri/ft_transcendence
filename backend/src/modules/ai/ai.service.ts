import { Injectable } from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';

@Injectable()
export class AiService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({});
  }

  async streamAiResponse(
    prompt: string,
    onChunk: (text: string, isComplete: boolean) => void,
  ) {
    const responseStream = await this.ai.models.generateContentStream({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        temperature: 0.3,
        maxOutputTokens: 500,
        systemInstruction:
          'You are a precise, ultra-fast writing assistant. Output ONLY the requested text modification or summary without conversational filler.',
      },
    });

    for await (const chunk of responseStream) {
      if (chunk.text) {
        onChunk(chunk.text, false);
      }
    }

    onChunk('', true);
  }
}