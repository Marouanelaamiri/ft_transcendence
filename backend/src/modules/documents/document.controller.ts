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
	UseGuards,
	Req,
} from "@nestjs/common";

import { DocumentService } from "./document.service";
import { PermissionsService } from "../permissions/permissions.service";
import { CreateDocumentDto } from "./dto/create-document.dto";
// import { CURRENT_USER_ID } from '../workspace/constants/current-user';
import { UpdateDocumentDto } from "./dto/update-document.dto";
import { DocumentGateway } from "./document.gateway";

// [start] aykassim
import { Request } from "express";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
interface AuthenticatedRequest extends Request {
	user: {
		userId: string;
		email: string;
	};
}
//end

//add this guard
@UseGuards(JwtAuthGuard)
@Controller("documents")
export class DocumentController {
	constructor(
		private readonly documentService: DocumentService,
		private readonly permissionsService: PermissionsService,
		private readonly documentGateway: DocumentGateway,
	) { }

	// GET /documents?workspaceId=workspace-1
	@Get()
	async listDocuments(
		//add this line
		@Req() req: AuthenticatedRequest,
		@Query("workspaceId") workspaceId?: string,
	) {
		if (typeof workspaceId !== "string" || !workspaceId.trim()) {
			throw new BadRequestException("workspaceId is required");
		}

		const id = workspaceId.trim();

		// the user id from the request.
		const userId = req.user.userId;

		const canRead = await this.permissionsService.canReadWorkspace(userId, id);

		if (!canRead) {
			throw new ForbiddenException("You cannot access this workspace");
		}

		return this.documentService.listDocuments(id);
	}

	// GET /documents/:id
	@Get(":id")
	async getDocument(
		@Param("id") documentId: string,
		//add this line
		@Req() req: AuthenticatedRequest,
	) {
		// the user id from the request.
		const userId = req.user.userId;

		// Find the document or throw 404 if it does not exist.
		const document = await this.documentService.getDocument(documentId);

		// Check whether the user belongs to its workspace.
		const canRead = await this.permissionsService.canReadWorkspace(
			userId,
			document.workspaceId,
		);

		if (!canRead) {
			throw new ForbiddenException("You cannot access this document");
		}

		return document;
	}

	@Patch(":id")
	async updateDocument(
		@Param("id") documentId: string,
		@Body() body: UpdateDocumentDto,
		//add this line
		@Req() req: AuthenticatedRequest,
	) {
		// the user id from the request.
		const userId = req.user.userId;

		// Ensure the document exists.
		await this.documentService.getDocument(documentId);

		// Only ADMIN and EDITOR can rename documents.
		const canEdit = await this.permissionsService.canEditDocument(
			userId,
			documentId,
		);

		if (!canEdit) {
			throw new ForbiddenException("You cannot edit this document");
		}

		const document = await this.documentService.updateDocumentTitle(
			documentId,
			body.title.trim(),
			userId,
		);

		// Notify open editors only after the title has been saved successfully.
		this.documentGateway.broadcastDocumentRename(
			documentId,
			document.title,
		);

		return document;
	}

	@Delete(":id")
	async deleteDocument(
		@Param("id") documentId: string,
		//add this line
		@Req() req: AuthenticatedRequest,
	) {
		// the user id from the request.
		const userId = req.user.userId;

		// Check that the document exists.
		await this.documentService.getDocument(documentId);

		// Only workspace ADMIN can delete documents.
		const canDelete = await this.permissionsService.canDeleteDocument(
			userId,
			documentId,
		);

		if (!canDelete) {
			throw new ForbiddenException("You cannot delete this document");
		}

		const deleted = await this.documentService.deleteDocument(documentId);
		this.documentGateway.handleDocumentDeleted(documentId);
		return deleted;
	}

	// POST /documents
	@Post()
	async createDocument(
		@Body() body: CreateDocumentDto,
		//add this line
		@Req() req: AuthenticatedRequest,
	) {
		// the user id from the request.
		const userId = req.user.userId;

		const canCreate = await this.permissionsService.canCreateDocument(
			userId,
			body.workspaceId,
		);

		if (!canCreate) {
			throw new ForbiddenException(
				"You cannot create documents in this workspace",
			);
		}

		return this.documentService.createDocument(
			body.workspaceId,
			userId,
			body.title,
		);
	}
}
