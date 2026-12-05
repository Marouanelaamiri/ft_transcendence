import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Socket } from 'socket.io-client';
import { renameRecentDocument, forgetRecentDocument } from '../utils/recentDocuments';

import {
	AIStreamChunkPayload,
	DocumentSaveStatusPayload,
	ClientToServerEvents,
	RoomPresencePayload,
	ServerToClientEvents,
	SyncEditPayload,
	SystemErrorPayload,
	UserPresence,
	SyncCursorPayload,
} from '../../../../../shared/types/shared-websocket-types';
import { error } from 'console';

interface UseLiveEditorSocketProps {
	socket: Socket<ServerToClientEvents, ClientToServerEvents> | null;
	isConnected: boolean;
	documentId: string;
	userId: string;
	username: string;
	onTitleChange?: (title: string) => void;
}

export function useLiveEditorSocket({
	socket,
	isConnected,
	documentId,
	userId,
	username,
	onTitleChange,
}: UseLiveEditorSocketProps) {
	const navigate = useNavigate();
	const [canEdit, setCanEdit] = useState<boolean>(false);
	const canEditRef = useRef(false);
	const [documentText, setDocumentText] = useState<string>('');
	const [inlinePreview, setInlinePreview] = useState<string | null>(null);
	const [saveStatus, setSaveStatus] = useState<DocumentSaveStatusPayload | null>(null);
	const accessRevokedRef = useRef(false);
	const [activeUsers, setActiveUsers] = useState<UserPresence[]>([]);
	const [aiResponse, setAiResponse] = useState<string>('');
	const [streamingMode, setStreamingMode] = useState<'sidebar' | 'inline' | null>(null);
	const [systemAlert, setSystemAlert] = useState<{ message: string; type: 'error' | 'success' } | null>(null);
	const [lockedBy, setLockedBy] = useState<string | null>(null);
	const [remoteCursors, setRemoteCursors] = useState<Record<string, SyncCursorPayload>>({});

	const lockTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const textareaRef = useRef<HTMLTextAreaElement | null>(null);
	const aiTargetRef = useRef<'sidebar' | 'inline'>('sidebar');
	const alertTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const inlineContextRef = useRef<{
		pre: string;
		post: string;
		baseVersion: number;
		startIndex: number;
		endIndex: number;
		changed: boolean;
	} | null>(null);
	const inlineAccumulatorRef = useRef<string>('');
	const activeAiRequestRef = useRef<string | null>(null);
	const confirmedDocumentRef = useRef<{ content: string; version: number } | null>(null);
	const pendingLocalEditsRef = useRef(new Set<symbol>());
	const latestEditRef = useRef<symbol | null>(null);
	const [failedEdit, setFailedEdit] = useState<{
		text: string;
		message: string;
	} | null>(null);

	const documentKey = JSON.stringify([documentId, userId]);
	const [readyDocumentKey, setReadyDocumentKey] = useState<string | null>(null);

	// Clear the previous document's state when the document or account changes.
	useEffect(() => {
		setReadyDocumentKey(null);
		canEditRef.current = false;
		setCanEdit(false);

		setDocumentText('');
		setInlinePreview(null);
		setSaveStatus(null);
		latestEditRef.current = null;
		setFailedEdit(null);
		accessRevokedRef.current = false;
		setActiveUsers([]);
		setRemoteCursors({});
		setLockedBy(null);

		setAiResponse('');
		setStreamingMode(null);
		setSystemAlert(null);
		activeAiRequestRef.current = null;

		aiTargetRef.current = 'sidebar';
		inlineContextRef.current = null;
		inlineAccumulatorRef.current = '';

		if (lockTimeoutRef.current) {
			clearTimeout(lockTimeoutRef.current);
		}

		if (alertTimeoutRef.current) {
			clearTimeout(alertTimeoutRef.current);
		}

		lockTimeoutRef.current = null;
		alertTimeoutRef.current = null;

		onTitleChange?.('Untitled');
	}, [documentId, userId, onTitleChange]);

	useEffect(() => {
		canEditRef.current = false;
		setCanEdit(false);

		if (!isConnected || !socket) {
			setInlinePreview(null);
			setSaveStatus(previous => previous && previous.status !== 'saved'
				? { documentId, status: 'error', message: 'Connection lost. Reconnect to check whether changes were saved.' } : previous);
			setStreamingMode(null);
			activeAiRequestRef.current = null;
			inlineContextRef.current = null;
			inlineAccumulatorRef.current = '';
			return;
		}

		const handlePresence = (payload: RoomPresencePayload) => {
			// 1. Use an early return to reduce nesting
			if (payload.documentId !== documentId) return;

			setActiveUsers(payload.activeUsers);

			// 2. Use a Set for O(1) lookups instead of .includes()
			const activeIds = new Set(payload.activeUsers.map(u => u.userId));

			// 3. Filter using Object.fromEntries to avoid the mutating 'delete' keyword
			setRemoteCursors((prev) =>
				Object.fromEntries(
					Object.entries(prev).filter(([id]) => activeIds.has(id))
				)
			);
		};

		const handleDocumentSync = (payload: SyncEditPayload) => {
			if (payload.documentId !== documentId || accessRevokedRef.current) return;
			const confirmed = confirmedDocumentRef.current;
			if (confirmed && payload.version < confirmed.version) return;

			if (payload.canEdit !== undefined) {
				canEditRef.current = payload.canEdit;
				setCanEdit(payload.canEdit);
			}

			if (
				payload.title !== undefined &&
				onTitleChange
			) {
				onTitleChange(payload.title);
			}

			if (payload.changes?.text) {
				const nextText = payload.changes.text.join('\n');
				confirmedDocumentRef.current = { content: nextText, version: payload.version };
				const context = inlineContextRef.current;

				if (context && payload.version > context.baseVersion) {
					context.changed = true;
					setInlinePreview(null);
				}

				const textarea = textareaRef.current;
				const start = textarea?.selectionStart ?? 0;
				const end = textarea?.selectionEnd ?? 0;

				setDocumentText(nextText);
				if (payload.canEdit !== undefined) setReadyDocumentKey(documentKey);
				if (textarea) {
					requestAnimationFrame(() => {
						textarea.selectionStart = start;
						textarea.selectionEnd = end;
					});
				}
			}
		};

		const clearAiRequest = () => {
			activeAiRequestRef.current = null;
			inlineContextRef.current = null;
			inlineAccumulatorRef.current = '';
			aiTargetRef.current = 'sidebar';
			setStreamingMode(null);
			setInlinePreview(null);
		};

		const handleAiStream = (payload: AIStreamChunkPayload) => {
			if (payload.documentId !== documentId
				|| payload.requestId !== activeAiRequestRef.current) return;

			if (aiTargetRef.current === 'sidebar') {
				setAiResponse((prev) => prev + payload.chunk);
				if (payload.isComplete) clearAiRequest();
				return;
			}

			const context = inlineContextRef.current;
			if (!context || !canEditRef.current || !socket.connected) {
				clearAiRequest();
				return;
			}

			const failApply = (message: string) => handleSystemError({
				code: 'AI_STREAM_ERROR',
				documentId,
				requestId: payload.requestId,
				message,
			});
			if (context.changed) {
				if (payload.isComplete) {
					failApply('The document changed. Select the text again and retry.');
				}
				return;
			}

			inlineAccumulatorRef.current += payload.chunk;
			const replacement = inlineAccumulatorRef.current;
			setInlinePreview(context.pre + replacement + context.post);
			if (!payload.isComplete) return;

			// Keep the editor locked until the server accepts or rejects the range.
			// The resulting doc:sync supplies the accepted text, including to this tab.
			socket.timeout(5000).emit('doc:apply_inline_ai', {
				documentId,
				baseVersion: context.baseVersion,
				startIndex: context.startIndex,
				endIndex: context.endIndex,
				replacement,
			}, (error, result) => {
				if (payload.requestId !== activeAiRequestRef.current) return;
				if (error) {
					failApply('Could not confirm the AI edit. Check the document before retrying.');
				} else if (result.ok) {
					clearAiRequest();
				} else if (result.reason === 'conflict' || result.reason === 'invalid-range') {
					failApply('The document changed. Select the text again and retry.');
				} else {
					failApply('This document is no longer available for editing.');
				}
			});
		};
		const handleSystemError = (payload: SystemErrorPayload) => {
			if (payload.documentId && payload.documentId !== documentId) return;
			if (payload.requestId && payload.requestId !== activeAiRequestRef.current) return;
			const documentUnavailable = payload.documentId === documentId
				&& (payload.code === 'DOCUMENT_DELETED'
					|| payload.code === 'ACCESS_REVOKED'
					|| payload.code === 'NOT_FOUND');

			// Stop showing the AI loading animation when a request fails.
			if (payload.requestId || payload.code === 'AUTH_EXPIRED' || documentUnavailable) {
				clearAiRequest();
			}

			if (documentUnavailable) {
				setReadyDocumentKey(null);
				accessRevokedRef.current = true;
				confirmedDocumentRef.current = null;
				pendingLocalEditsRef.current.clear();
				canEditRef.current = false;
				setCanEdit(false);
				setDocumentText('');
				setSaveStatus(null);
				setActiveUsers([]);
				setRemoteCursors({});
				setLockedBy(null);
				setAiResponse('');
				onTitleChange?.('Document unavailable');

				// Remove the stale shortcut and replace the unavailable editor URL.
				if (userId) forgetRecentDocument(userId, documentId);
				navigate('/workspace', { replace: true });
				return;
			}

			// Display the error message to the user.
			setSystemAlert({
				message: `[${payload.code}] ${payload.message}`,
				type: 'error',
			});

			if (alertTimeoutRef.current) {
				clearTimeout(alertTimeoutRef.current);
			}

			alertTimeoutRef.current = setTimeout(() => {
				setSystemAlert(null);
				alertTimeoutRef.current = null;
			}, 5000);
		};

		const handleTypingLock = (typingUsername: string) => {
			setLockedBy(typingUsername);
			if (lockTimeoutRef.current) clearTimeout(lockTimeoutRef.current);
			lockTimeoutRef.current = setTimeout(() => setLockedBy(null), 1000);
		};

		const handleCursorSync = (payload: SyncCursorPayload) => {
			if (payload.userId === userId) return;
			setRemoteCursors((prev) => ({ ...prev, [payload.userId]: payload }));
		};

		const handleRenameSync = (newTitle: string) => {
			if (userId) renameRecentDocument(userId, { id: documentId, title: newTitle });
			if (onTitleChange) {
				onTitleChange(newTitle);
			}
		};

		const handleSaveStatus = (payload: DocumentSaveStatusPayload) => {
			if (payload.documentId === documentId && !accessRevokedRef.current) setSaveStatus(payload);
		};
		socket.on('doc:save_status', handleSaveStatus);
		socket.on('room:presence', handlePresence);
		socket.on('doc:sync', handleDocumentSync);
		socket.on('ai:stream_chunk', handleAiStream);
		socket.on('system:error', handleSystemError);
		socket.on('doc:typing', handleTypingLock);
		socket.on('cursor:sync', handleCursorSync);
		socket.on('doc:rename', handleRenameSync);
		// Install listeners before requesting the initial sync.
		socket.emit('doc:join', { documentId });

		return () => {
			activeAiRequestRef.current = null;
			inlineContextRef.current = null;
			inlineAccumulatorRef.current = '';
			confirmedDocumentRef.current = null;
			pendingLocalEditsRef.current.clear();
			setInlinePreview(null);
			socket.off('doc:save_status', handleSaveStatus);
			socket.off('room:presence', handlePresence);
			socket.off('doc:sync', handleDocumentSync);
			socket.off('ai:stream_chunk', handleAiStream);
			socket.off('system:error', handleSystemError);
			socket.off('doc:typing', handleTypingLock);
			socket.off('cursor:sync', handleCursorSync);
			socket.off('doc:rename', handleRenameSync);

			if (alertTimeoutRef.current) clearTimeout(alertTimeoutRef.current);
			if (lockTimeoutRef.current) clearTimeout(lockTimeoutRef.current);

			if (socket.connected) {
				socket.emit('doc:leave', documentId);
			}
		};
	}, [isConnected, socket, documentId, userId, username, onTitleChange, navigate]);

	const handleEditorChange = (newContent: string) => {
		if (!canEdit || !isConnected || !socket) return;

		if (activeAiRequestRef.current && aiTargetRef.current === 'inline') return;
		setDocumentText(newContent);
		setSaveStatus({ documentId, status: 'pending' });

		socket.emit('doc:typing', { documentId, username });

		const edit = Symbol('doc:edit');
		latestEditRef.current = edit;
		pendingLocalEditsRef.current.add(edit);

		socket.timeout(5000).emit('doc:edit', {
			documentId,
			userId,
			changes: {
				from: { line: 0, ch: 0 },
				to: { line: 0, ch: 0 },
				text: newContent.split('\n'),
			},
		}, (error, result) => {
			if (!pendingLocalEditsRef.current.delete(edit)) return;
			const isLatest = latestEditRef.current === edit;

			if (error || !result?.ok) {
				if (isLatest) {
					setFailedEdit({
						text: newContent,
						message: error
							? 'Could not confirm the save. Copy your draft before refreshing.'
							: 'The edit wasn’t accepted. Copy your draft before refreshing.',
					});
				}
				return;
			}

			if (isLatest) setFailedEdit(null);

			const confirmed = confirmedDocumentRef.current;
			if (!confirmed || result.version > confirmed.version) {
				confirmedDocumentRef.current = {
					content: newContent,
					version: result.version,
				};
				if (isLatest) setDocumentText(newContent);
			}
		});
	};

	const sendCursorPosition = (index: number, currentText?: string) => {
		if (!isConnected || !socket) return;

		// Use the immediate text string passed from the onChange event to prevent lag
		const textToMeasure = currentText ?? documentText;
		const lines = textToMeasure.substring(0, index).split('\n');
		const line = lines.length - 1;
		const ch = lines[lines.length - 1].length;

		socket.emit('cursor:move', { documentId, userId, line, ch });
	};

	const beginAiRequest = (prompt: string, mode: 'sidebar' | 'inline'): string | null => {
		if (accessRevokedRef.current || !prompt.trim() || !isConnected || !socket || activeAiRequestRef.current) return null;
		if (prompt.length > 20000) {
			setSystemAlert({ message: 'AI prompts must be at most 20,000 characters.', type: 'error' });
			return null;
		}
		const requestId = crypto.randomUUID();
		activeAiRequestRef.current = requestId;
		aiTargetRef.current = mode;
		setStreamingMode(mode);
		return requestId;
	};

	const sendAiPrompt = (promptToSend: string) => {
		const requestId = beginAiRequest(promptToSend, 'sidebar');
		if (!requestId || !socket) return;

		setAiResponse('');

		socket.emit('ai:prompt', {
			requestId,
			documentId,
			userId,
			prompt: promptToSend,
			mode: 'sidebar',
		});
	};

	const sendContextAction = (
		actionType: 'summarize' | 'rewrite' | 'translate',
		selectedText: string,
		startIndex: number,
		endIndex: number,
		langCode?: 'EN' | 'FR' | 'AR',
	) => {
		if (!canEdit || !selectedText.trim() || !isConnected || !socket) return;

		// Capture the server version that matches the text the user selected.
		const confirmed = confirmedDocumentRef.current;
		if (pendingLocalEditsRef.current.size > 0 || confirmed?.content !== documentText) {
			setSystemAlert({ message: 'Wait for your edits to sync, then select the text again.', type: 'error' });
			return;
		}
		if (documentText.slice(startIndex, endIndex) !== selectedText) {
			setSystemAlert({ message: 'The selection changed. Select the text again.', type: 'error' });
			return;
		}

		let targetPrompt = '';
		switch (actionType) {
			case 'summarize':
				targetPrompt = `Task: Summarize the following text concisely.\nConstraint: Output ONLY the summary text, with zero introductory text or quotation wrappers.\n\nText:\n${selectedText}`;
				break;
			case 'rewrite':
				targetPrompt = `Task: Fix grammar, improve tone, and enhance clarity.\nConstraint: Output ONLY the revised text, with zero introductory text or quotation wrappers.\n\nText:\n${selectedText}`;
				break;
			case 'translate':
				const langName = langCode === 'AR' ? 'Arabic' : langCode === 'FR' ? 'French' : 'English';
				targetPrompt = `Task: Translate the following text directly into ${langName}.\nConstraint: Output ONLY the translation, with zero introductory text or quotation wrappers.\n\nText:\n${selectedText}`;
				break;
		}

		const requestId = beginAiRequest(targetPrompt, 'inline');
		if (!requestId) return;
		inlineContextRef.current = {
			pre: documentText.substring(0, startIndex),
			post: documentText.substring(endIndex),
			baseVersion: confirmed.version,
			startIndex,
			endIndex,
			changed: false,
		};
		inlineAccumulatorRef.current = '';
		setAiResponse('');
		socket.emit('ai:prompt', { documentId, userId, requestId, prompt: targetPrompt, mode: 'inline' });
	};

	const updateDocumentTitle = (newTitle: string) => {
		if (!canEdit || !isConnected || !socket) return;
		socket.emit('doc:rename', { documentId, title: newTitle });
	};

	return {
		isDocumentReady: readyDocumentKey === documentKey,
		documentText: inlinePreview ?? documentText,
		saveStatus: failedEdit
			? { documentId, status: 'error' as const, message: failedEdit.message }
			: saveStatus,
		failedDraft: failedEdit?.text ?? null,
		activeUsers,
		aiResponse,
		isAiStreaming: streamingMode !== null,
		isInlineAiStreaming: streamingMode === 'inline',
		systemAlert,
		textareaRef,
		handleEditorChange,
		sendAiPrompt,
		sendContextAction,
		lockedBy,
		remoteCursors,
		sendCursorPosition,
		updateDocumentTitle,
		canEdit,
	};
}
