import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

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
  private readonly roomPresences = new Map<string, Map<string, UserPresence>>();
  private readonly clientRoomMap = new Map<string, string>();

  constructor(private readonly prisma: PrismaService) {}

  async getDocument(documentId: string): Promise<DocumentState> {
    const doc = await this.prisma.document.findUnique({
      where: { id: documentId },
    });

    if (!doc) {
      throw new NotFoundException(`Document with ID ${documentId} not found`);
    }

    return {
      documentId: doc.id,
      text: doc.content,
    };
  }

  async updateDocumentText(
    documentId: string,
    newText: string,
  ): Promise<DocumentState> {
    const updatedDoc = await this.prisma.document.update({
      where: { id: documentId },
      data: { content: newText },
    });

    return {
      documentId: updatedDoc.id,
      text: updatedDoc.content,
    };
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