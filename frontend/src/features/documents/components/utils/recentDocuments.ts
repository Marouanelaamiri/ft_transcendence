type RecentDocument = { id: string; title: string };

const limit = 5;
const changeEvent = 'docflow:recent-documents';
const storageKey = (userId: string) => `docflow:recent-documents:${userId}`;

export function getRecentDocumentsSnapshot(userId?: string): string {
	if (!userId) return '[]';
	try {
		return window.localStorage.getItem(storageKey(userId)) ?? '[]';
	} catch {
		return '[]';
	}
}

export function parseRecentDocuments(snapshot: string): RecentDocument[] {
	try {
		const entries: unknown = JSON.parse(snapshot);
		if (!Array.isArray(entries)) return [];
		return entries.filter((entry): entry is RecentDocument =>
			entry && typeof entry.id === 'string' && entry.id.length > 0 &&
			typeof entry.title === 'string',
		).slice(0, limit);
	} catch {
		return [];
	}
}

export function subscribeToRecentDocuments(onChange: () => void) {
	window.addEventListener(changeEvent, onChange);
	window.addEventListener('storage', onChange);
	return () => {
		window.removeEventListener(changeEvent, onChange);
		window.removeEventListener('storage', onChange);
	};
}

function updateRecentDocuments(userId: string, update: (items: RecentDocument[]) => RecentDocument[]) {
	const snapshot = getRecentDocumentsSnapshot(userId);
	const next = JSON.stringify(update(parseRecentDocuments(snapshot)).slice(0, limit));
	if (next === snapshot) return;
	try {
		window.localStorage.setItem(storageKey(userId), next);
	} catch {
		return; // Storage can be disabled without preventing document access.
	}
	window.dispatchEvent(new Event(changeEvent));
}

export function rememberOpenedDocument(userId: string, { id, title }: RecentDocument) {
	updateRecentDocuments(userId, (items) => [{ id, title }, ...items.filter((item) => item.id !== id)]);
}

export function renameRecentDocument(userId: string, { id, title }: RecentDocument) {
	updateRecentDocuments(userId, (items) => items.map((item) => item.id === id ? { id, title } : item));
}

export function forgetRecentDocument(userId: string, documentId: string) {
	updateRecentDocuments(userId, (items) => items.filter((item) => item.id !== documentId));
}
