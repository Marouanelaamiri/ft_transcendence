import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { UserPresence } from '../../../shared/types/shared-websocket-types';

@Injectable()
export class DocumentService {
  private roomPresences = new Map<string, UserPresence[]>();
  
  // FIX: Track both documentId AND the actual userId for proper disconnect cleanup
  private clientMap = new Map<string, { documentId: string; userId: string }>();

  constructor(private prisma: PrismaService) {}

  addClientToRoom(documentId: string, clientId: string, user: Pick<UserPresence, 'userId' | 'username'>) {
    // Store the real userId
    this.clientMap.set(clientId, { documentId, userId: user.userId }); 
    const presences = this.roomPresences.get(documentId) || [];
    
    if (!presences.find(p => p.userId === user.userId)) {
      presences.push({ ...user });
    }
    this.roomPresences.set(documentId, presences);
  }

  removeClient(clientId: string): string | null {
    const clientData = this.clientMap.get(clientId);
    if (!clientData) return null;

    const { documentId, userId } = clientData;
    const presences = this.roomPresences.get(documentId) || [];
    
    // FIX: Now we correctly filter out the user by their actual userId, not the socket ID
    this.roomPresences.set(documentId, presences.filter(p => p.userId !== userId)); 
    
    this.clientMap.delete(clientId);
    
    if (this.roomPresences.get(documentId)?.length === 0) {
      this.roomPresences.delete(documentId);
    }
    
    return documentId;
  }

  getRoomPresences(documentId: string): UserPresence[] {
    return this.roomPresences.get(documentId) || [];
  }

  async getDocument(documentId: string) {
    const doc = await this.prisma.document.findUnique({
      where: { id: documentId },
    });
    if (!doc) {
      throw new NotFoundException(`Document ${documentId} not found`);
    }
    return doc;
  }

  async updateDocumentText(documentId: string, content: string) {
    return this.prisma.$transaction([
      this.prisma.document.update({
        where: { id: documentId },
        data: { content },
      }),
      this.prisma.documentRevision.create({
        data: { documentId, content },
      }),
    ]);
  }

  async updateDocumentTitle(documentId: string, title: string) {
    return this.prisma.document.update({
      where: { id: documentId },
      data: { title },
    });
  }
}