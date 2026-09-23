import { Injectable } from '@nestjs/common';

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
  private readonly documents = new Map<string, DocumentState>();
  private readonly roomPresences = new Map<
    string,
    Map<string, UserPresence>
  >();
  private readonly clientRoomMap = new Map<string, string>();

  getDocument(documentId: string): DocumentState {
    if (!this.documents.has(documentId)) {
      this.documents.set(documentId, {
        documentId,
        text:
          '# ft_transcendence Collaborative Workspace\n\nWelcome to your unified teamspace!',
      });
    }

    return this.documents.get(documentId)!;
  }

  updateDocumentText(
    documentId: string,
    newText: string,
  ): DocumentState {
    const doc = this.getDocument(documentId);
    doc.text = newText;

    return doc;
  }

  addClientToRoom(
    documentId: string,
    socketId: string,
    presence: UserPresence,
  ): void {
    if (!this.roomPresences.has(documentId)) {
      this.roomPresences.set(documentId, new Map());
    }

    this.roomPresences.get(documentId)!.set(socketId, presence);
    this.clientRoomMap.set(socketId, documentId);
  }

  removeClient(socketId: string): string | null {
    const documentId = this.clientRoomMap.get(socketId);

    if (!documentId) {
      return null;
    }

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

    if (!roomMap) {
      return [];
    }

    return Array.from(roomMap.values());
  }
}