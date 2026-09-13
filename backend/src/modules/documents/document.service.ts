import { Injectable } from '@nestjs/common';
import { GoogleGenerativeAI } from '@google/generative-ai';

export interface UserPresence {
  userId: string;
  username: string;
}

export interface DocumentState {
  documentId: string;
  text: string;
  revision: number;
}

@Injectable()
export class DocumentService {
  // In-memory document state storage
  private documents = new Map<string, DocumentState>();

  // In-memory room presences: documentId -> Map<socketId, UserPresence>
  private roomPresences = new Map<string, Map<string, UserPresence>>();

  // Map to trace socketId -> documentId for clean disconnect lookups
  private clientRoomMap = new Map<string, string>();

  private genAI: GoogleGenerativeAI | null = null;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY || '';
    if (apiKey) {
      this.genAI = new GoogleGenerativeAI(apiKey);
    } else {
      console.warn('⚠️ [DocumentService] GEMINI_API_KEY is not defined in environment variables.');
    }
  }

  // --------------------------------------------------------------------------
  // 1. Document State Management
  // --------------------------------------------------------------------------
  getDocument(documentId: string): DocumentState {
    if (!this.documents.has(documentId)) {
      this.documents.set(documentId, {
        documentId,
        text: `# ft_transcendence Collaborative Workspace\n\nWelcome to your unified teamspace!`,
        revision: 0,
      });
    }
    return this.documents.get(documentId)!;
  }

  updateDocumentText(documentId: string, newText: string, revision: number): DocumentState {
    const doc = this.getDocument(documentId);
    doc.text = newText;
    doc.revision = Math.max(doc.revision, revision);
    return doc;
  }

  // --------------------------------------------------------------------------
  // 2. Room & Client Presence Management
  // --------------------------------------------------------------------------
  addClientToRoom(documentId: string, socketId: string, presence: UserPresence) {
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
      if (roomMap.size === 0) {
        this.roomPresences.delete(documentId);
      }
    }
    this.clientRoomMap.delete(socketId);
    return documentId;
  }

  getRoomPresences(documentId: string): UserPresence[] {
    const roomMap = this.roomPresences.get(documentId);
    if (!roomMap) return [];
    return Array.from(roomMap.values());
  }

  // --------------------------------------------------------------------------
  // 3. Gemini Streaming Service Integration
  // --------------------------------------------------------------------------
  async streamAiResponse(
    prompt: string,
    onChunk: (chunk: string, isComplete: boolean) => void,
  ) {
    if (!this.genAI) {
      onChunk('Gemini API key is not configured on the backend server.', true);
      return;
    }

    // Active model candidates attempted sequentially
    const candidateModels = [
		'models/gemini-3.6-flash'
	];

    let lastError: any = null;

    for (const modelName of candidateModels) {
      try {
        const model = this.genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContentStream(prompt);

        for await (const chunk of result.stream) {
          onChunk(chunk.text(), false);
        }
        onChunk('', true);
        return; // Streaming successful
      } catch (err: any) {
        console.warn(`⚠️ [DocumentService] Model '${modelName}' failed: ${err?.message || err}. Trying next model...`);
        lastError = err;
      }
    }

    // Fallback if all candidates fail
    const errorMsg = lastError?.message || 'Failed to generate response across available Gemini models.';
    onChunk(`AI Stream Error: ${errorMsg}`, true);
  }
}