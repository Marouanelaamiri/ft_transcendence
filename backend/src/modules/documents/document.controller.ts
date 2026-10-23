
import {
	BadRequestException,
	Controller,
	ForbiddenException,
	Get,
	Post,
	Query,
	Body,
	Param,
	Patch,
	Delete,
} from '@nestjs/common';

import { DocumentService } from './document.service';
import { PermissionsService } from '../permissions/permissions.service';
import { CreateDocumentDto } from './dto/create-document.dto';
import { CURRENT_USER_ID } from '../workspace/constants/current-user';
import { UpdateDocumentDto } from './dto/update-document.dto';

@Controller('documents')
export class DocumentController {
	constructor(
		private readonly documentService: DocumentService,
		private readonly permissionsService: PermissionsService,
	) { }

	// GET /documents?workspaceId=workspace-1
	@Get()
	async listDocuments(
		@Query('workspaceId') workspaceId?: string,
	) {
		if (
			typeof workspaceId !== 'string' ||
			!workspaceId.trim()
		) {
			throw new BadRequestException(
				'workspaceId is required',
			);
		}

		const id = workspaceId.trim();

		// Temporary identity while JWT is unfinished.
		const userId = CURRENT_USER_ID;

		const canRead =
			await this.permissionsService.canReadWorkspace(
				userId,
				id,
			);

		if (!canRead) {
			throw new ForbiddenException(
				'You cannot access this workspace',
			);
		}

		return this.documentService.listDocuments(id);
	}

	// GET /documents/:id
	@Get(':id')
	async getDocument(
		@Param('id') documentId: string,
	) {
		// Temporary identity until JWT is integrated.
		const userId = CURRENT_USER_ID;

		// Find the document or throw 404 if it does not exist.
		const document = await this.documentService.getDocument(
			documentId,
		);

		// Check whether the user belongs to its workspace.
		const canRead =
			await this.permissionsService.canReadWorkspace(
				userId,
				document.orgId,
			);

		if (!canRead) {
			throw new ForbiddenException(
				'You cannot access this document',
			);
		}

		return document;
	}

	@Patch(':id')
	async updateDocument(
		@Param('id') documentId: string,
		@Body() body: UpdateDocumentDto,
	) {
		const userId = CURRENT_USER_ID;

		// Ensure the document exists.
		await this.documentService.getDocument(documentId);

		// Only ADMIN and EDITOR can rename documents.
		const canEdit =
			await this.permissionsService.canEditDocument(
				userId,
				documentId,
			);

		if (!canEdit) {
			throw new ForbiddenException(
				'You cannot edit this document',
			);
		}

		return this.documentService.updateDocumentTitle(
			documentId,
			body.title.trim(),
		);
	}

	@Delete(':id')
	async deleteDocument(
		@Param('id') documentId: string,
	) {
		const userId = CURRENT_USER_ID;

		// Check that the document exists.
		await this.documentService.getDocument(documentId);

		// Only workspace ADMIN can delete documents.
		const canDelete =
			await this.permissionsService.canDeleteDocument(
				userId,
				documentId,
			);

		if (!canDelete) {
			throw new ForbiddenException(
				'You cannot delete this document',
			);
		}

		return this.documentService.deleteDocument(documentId);
	}

	// POST /documents
	@Post()
	async createDocument(
		@Body() body: CreateDocumentDto,
	) {
		// Temporary identity while JWT is unfinished.
		const userId = CURRENT_USER_ID;

		const canCreate =
			await this.permissionsService.canCreateDocument(
				userId,
				body.workspaceId,
			);

		if (!canCreate) {
			throw new ForbiddenException(
				'You cannot create documents in this workspace',
			);
		}

		return this.documentService.createDocument(
			body.workspaceId,
			userId,
			body.title,
		);
	}
}
