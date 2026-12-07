import { apiFetch } from "../../../../components/lib/apiFetch";
export type DocumentSummary = {
	id: string;
	title: string;
	workspaceId: string;
	updatedAt: string;
};

/// [START] added by askour  for export feature

export type DocumentData = DocumentSummary & {
	content: string;
};

/// [END] end of my changes

export type WorkspaceRole = "ADMIN" | "EDITOR" | "VIEWER";

const API_URL = "/api/documents";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
	const response = await apiFetch(`${API_URL}${path}`, {
		...options,
		credentials: "include",
	});

	if (!response.ok) {
		const data = await response.json().catch(() => null);

		const message = data?.message;

		throw new Error(
			Array.isArray(message)
				? message.join(", ")
				: typeof message === "string"
					? message
					: `Request failed (${response.status})`,
		);
	}

	return response.json() as Promise<T>;
}

// GET a single document
// over here i changed DocumentSummary to DocumentData for export feature
export function getDocument(id: string) {
	return request<DocumentData>(`/${encodeURIComponent(id)}`);
}

// GET all documents in a workspace
export function listDocuments(workspaceId: string) {
	return request<DocumentSummary[]>(
		`?workspaceId=${encodeURIComponent(workspaceId)}`,
	);
}

// POST create document
export function createDocument(workspaceId: string, title: string) {
	return request<DocumentSummary>("", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify({ workspaceId, title }),
	});
}

// PATCH rename document
export function renameDocument(id: string, title: string) {
	return request<DocumentSummary>(`/${encodeURIComponent(id)}`, {
		method: "PATCH",
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify({ title }),
	});
}

// DELETE document
export async function deleteDocument(id: string) {
	const response = await apiFetch(`${API_URL}/${encodeURIComponent(id)}`, {
		method: "DELETE",
		credentials: "include",
	});

	if (!response.ok) {
		throw new Error(`Delete failed (${response.status})`);
	}
}

//GET workspace summary and role

export async function getWorkspaceSummary(
	workspaceId: string,
): Promise<{ id: string; name: string; role: WorkspaceRole } | null> {
	const response = await apiFetch("/api/workspace", {
		credentials: "include",
	});

	if (!response.ok) {
		throw new Error("Failed to load workspace details");
	}

	const workspaces: { id: string; name: string; role: WorkspaceRole }[] =
		await response.json();

	return workspaces.find((workspace) => workspace.id === workspaceId) ?? null;
}

export async function getWorkspaceRole(
	workspaceId: string,
): Promise<WorkspaceRole | null> {
	return (await getWorkspaceSummary(workspaceId))?.role ?? null;
}
