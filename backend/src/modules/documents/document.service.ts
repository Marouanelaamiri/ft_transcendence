import { Injectable } from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';

export interface UserPresence {
  userId: string;
  username: string;
}

export interface DocumentState {
  documentId: string;
  text: string;
}

@Injectable()
export class DocumentService {
  private documents = new Map<string, DocumentState>();
  private roomPresences = new Map<string, Map<string, UserPresence>>();
  private clientRoomMap = new Map<string, string>();
  private ai: GoogleGenAI | null = null;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
    if (apiKey) {
      this.ai = new GoogleGenAI({ apiKey });
    } else {
      console.warn('[DocumentService] GEMINI_API_KEY is not defined.');
    }
  }

  getDocument(documentId: string): DocumentState {
    if (!this.documents.has(documentId)) {
      this.documents.set(documentId, {
        documentId,
        text: '# ft_transcendence Collaborative Workspace\n\nWelcome to your unified teamspace!',
      });
    }
    return this.documents.get(documentId)!;
  }

  updateDocumentText(documentId: string, newText: string): DocumentState {
    const doc = this.getDocument(documentId);
    doc.text = newText;
    return doc;
  }

  addClientToRoom(documentId: string, socketId: string, presence: UserPresence): void {
    if (!this.roomPresences.has(documentId)) {
      this.roomPresences.set(documentId, new Map());
    }
    this.roomPresences.get(documentId)!.set(socketId, presence);
    this.clientRoomMap.set(socketId, documentId);
  }

  removeClient(socketId: string): string | null {
    const documentId = this.clientRoomMap.get(socketId);
    if (!documentId) return null;
    const roomMap = this.roomPresences.get(documentId);
    if (roomMap) {
      roomMap.delete(socketId);
      if (roomMap.size === 0) this.roomPresences.delete(documentId);
    }
    this.clientRoomMap.delete(socketId);
    return documentId;
  }

  getRoomPresences(documentId: string): UserPresence[] {
    const roomMap = this.roomPresences.get(documentId);
    if (!roomMap) return [];
    return Array.from(roomMap.values());
  }

  async streamAiResponse(
    prompt: string,
    onChunk: (chunk: string, isComplete: boolean, isError?: boolean) => void,
  ): Promise<void> {
    if (!this.ai) {
      onChunk('Gemini API key is not configured on the backend server.', true, true);
      return;
    }

    try {
      const responseStream = await this.ai.models.generateContentStream({
        model: 'gemini-3.6-flash',
        contents: prompt,
        config: {
          temperature: 0.3,
          maxOutputTokens: 500,
          systemInstruction: 'You are a precise, ultra-fast writing assistant. Output ONLY the requested text modification or summary without conversational filler.',
        },
      });

      for await (const chunk of responseStream) {
        if (chunk.text) {
          onChunk(chunk.text, false, false);
        }
      }

      onChunk('', true, false);
    } catch (err: any) {
      console.error('[DocumentService] AI stream failed:', err);
      onChunk(`AI Stream Error: ${err?.message || err}`, true, true);
    }
  }
}