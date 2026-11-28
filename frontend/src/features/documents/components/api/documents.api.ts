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
	const response = await fetch(`${API_URL}${path}`, options);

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
export function getDocument(id: string, accessToken?: string | null) {
	if (!accessToken) {
		return Promise.reject(new Error("Please sign in again."));
	}

	return request<DocumentData>(`/${encodeURIComponent(id)}`, {
		headers: {
			Authorization: `Bearer ${accessToken}`,
		},
	});
}

// GET all documents in a workspace
export function listDocuments(
	workspaceId: string,
	accessToken: string | null,
) {
	if (!accessToken) {
		return Promise.reject(new Error("Please sign in again."));
	}

	return request<DocumentSummary[]>(
		`?workspaceId=${encodeURIComponent(workspaceId)}`,
		{
			headers: {
				Authorization: `Bearer ${accessToken}`,
			},
		},
	);
}

// POST create document
export function createDocument(
	workspaceId: string,
	title: string,
	accessToken: string | null,
) {
	if (!accessToken) {
		return Promise.reject(new Error("Please sign in again."));
	}

	return request<DocumentSummary>("", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${accessToken}`,
		},
		body: JSON.stringify({ workspaceId, title }),
	});
}

// PATCH rename document
export function renameDocument(
	id: string,
	title: string,
	accessToken?: string | null,
) {
	if (!accessToken) {
		return Promise.reject(new Error("Please sign in again."));
	}

	return request<DocumentSummary>(`/${encodeURIComponent(id)}`, {
		method: "PATCH",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${accessToken}`,
		},
		body: JSON.stringify({ title }),
	});
}

// DELETE document
export async function deleteDocument(
	id: string,
	accessToken: string | null,
) {
	if (!accessToken) {
		throw new Error("Please sign in again.");
	}

	const response = await fetch(
		`${API_URL}/${encodeURIComponent(id)}`,
		{
			method: "DELETE",
			headers: {
				Authorization: `Bearer ${accessToken}`,
			},
		},
	);

	if (!response.ok) {
		throw new Error(`Delete failed (${response.status})`);
	}
}

// Read the current user's workspace role
export async function getWorkspaceRole(
	workspaceId: string,
	accessToken?: string | null,
): Promise<WorkspaceRole | null> {
	if (!accessToken) {
		throw new Error("Please sign in again.");
	}
	const response = await fetch("/api/workspace", {
		headers: {
			Authorization: `Bearer ${accessToken}`,
		},
	});
	if (!response.ok) {
		throw new Error("Failed to load workspace permissions");
	}

	const workspaces: {
		id: string;
		role: WorkspaceRole;
	}[] = await response.json();

	return (
		workspaces.find((workspace) => workspace.id === workspaceId)?.role ?? null
	);
}

