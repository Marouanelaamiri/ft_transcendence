import { useState, useEffect, useRef } from 'react';
import { Socket } from 'socket.io-client';
import {
	AIStreamChunkPayload,
	DocumentEditPayload,
	RoomPresencePayload,
	SyncEditPayload,
	SystemErrorPayload,
	UserPresence,
} from '../../../../../../shared/types/shared-websocket-types';

interface UseLiveEditorSocketProps {
	socket: Socket | null;
	isConnected: boolean;
	documentId: string;
	userId: string;
	username: string;
}

export function useLiveEditorSocket({
	socket,
	isConnected,
	documentId,
	userId,
	username,
}: UseLiveEditorSocketProps) {
	const [documentText, setDocumentText] = useState<string>(
		`# ft_transcendence Collaborative Workspace\n\nWelcome to your unified teamspace! This platform combines real-time document synchronization with database relations and an AI Copilot.\n\nHighlight any text in this editor and right-click to trigger the context-aware AI tools!`
	);
	const [activeUsers, setActiveUsers] = useState<UserPresence[]>([]);
	const [aiResponse, setAiResponse] = useState<string>('');
	const [isAiStreaming, setIsAiStreaming] = useState<boolean>(false);
	const [systemAlert, setSystemAlert] = useState<{ message: string; type: 'error' | 'success' } | null>(null);

	const debouncerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const textareaRef = useRef<HTMLTextAreaElement | null>(null);

	// 1. INJECTION REFS MOVED INSIDE THE HOOK
	// This ensures each document session tracks its own AI target and text slices safely.
	const aiTargetRef = useRef<'sidebar' | 'inline'>('sidebar');
	const inlineContextRef = useRef<{ pre: string; post: string } | null>(null);
	const inlineAccumulatorRef = useRef<string>('');

	useEffect(() => {
		if (!isConnected || !socket) return;

		socket.emit('doc:join', { documentId, userId, username });

		socket.on('room:presence', (payload: RoomPresencePayload) => {
			if (payload.documentId === documentId) setActiveUsers(payload.activeUsers);
		});

		socket.on('doc:sync', (payload: SyncEditPayload) => {
			if (payload.userId !== userId && payload.changes?.text) {
				const nextText = payload.changes.text.join('\n');
				const textarea = textareaRef.current;
				const start = textarea?.selectionStart ?? 0;
				const end = textarea?.selectionEnd ?? 0;

				setDocumentText(nextText);

				if (textarea) {
					requestAnimationFrame(() => {
						textarea.selectionStart = start;
						textarea.selectionEnd = end;
					});
				}
			}
		});

		// 2. UPDATED STREAM LISTENER
		socket.on('ai:stream_chunk', (payload: AIStreamChunkPayload & { isError?: boolean }) => {
			if (payload.documentId === documentId) {
				// If the backend signals an error, abort streaming and trigger a system alert
				if (payload.isError) {
					setIsAiStreaming(false);
					setSystemAlert({ message: payload.chunk, type: 'error' });
					setTimeout(() => setSystemAlert(null), 6000);
					return;
				}

				setIsAiStreaming(true);

				if (aiTargetRef.current === 'sidebar') {
					setAiResponse((prev) => prev + payload.chunk);
				}
				else if (aiTargetRef.current === 'inline' && inlineContextRef.current) {
					inlineAccumulatorRef.current += payload.chunk;
					const newDocText = inlineContextRef.current.pre + inlineAccumulatorRef.current + inlineContextRef.current.post;

					setDocumentText(newDocText);

					socket.emit('doc:edit', {
						documentId,
						userId,
						changes: {
							from: { line: 0, ch: 0 },
							to: { line: 0, ch: 0 },
							text: newDocText.split('\n')
						},
					});
				}

				if (payload.isComplete) setIsAiStreaming(false);
			}
		});

		socket.on('system:error', (payload: SystemErrorPayload) => {
			setSystemAlert({ message: `[${payload.code}] ${payload.message}`, type: 'error' });
			setTimeout(() => setSystemAlert(null), 5000);
		});

		return () => {
			socket.off('room:presence');
			socket.off('doc:sync');
			socket.off('ai:stream_chunk');
			socket.off('system:error');
			socket.emit('doc:leave', documentId);
		};
	}, [isConnected, socket, documentId, userId, username]);

	const handleEditorChange = (newContent: string) => {
		setDocumentText(newContent);
		if (!isConnected || !socket) return;
		if (debouncerRef.current) clearTimeout(debouncerRef.current);

		debouncerRef.current = setTimeout(() => {
			socket.emit('doc:edit', {
				documentId,
				userId,
				changes: { from: { line: 0, ch: 0 }, to: { line: 0, ch: 0 }, text: newContent.split('\n') },
			});
		}, 500);
	};

	// 3. ROUTE SIDEBAR PROMPTS
	const sendAiPrompt = (promptToSend: string) => {
		if (!promptToSend.trim() || !isConnected || !socket) return;

		console.info(`[AI Copilot] Sending sidebar prompt:`, promptToSend); // <-- Add this line

		aiTargetRef.current = 'sidebar';
		setAiResponse('');
		setIsAiStreaming(true);

		socket.emit('ai:prompt', { documentId, userId, prompt: promptToSend });
	};
	// 4. ROUTE INLINE HIGHLIGHT PROMPTS
	const sendContextAction = (
		actionType: 'summarize' | 'rewrite' | 'translate',
		selectedText: string,
		startIndex: number,
		endIndex: number,
		langCode?: 'EN' | 'FR' | 'AR'
	) => {
		if (!selectedText.trim() || !isConnected || !socket) return;

		aiTargetRef.current = 'inline';

		inlineContextRef.current = {
			pre: documentText.substring(0, startIndex),
			post: documentText.substring(endIndex)
		};
		inlineAccumulatorRef.current = '';
		setAiResponse('');
		setIsAiStreaming(true);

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

		console.info(`[AI Copilot] Sending inline ${actionType} request:`, targetPrompt); // <-- Add this line

		socket.emit('ai:prompt', { documentId, userId, prompt: targetPrompt });
	};

	return {
		documentText,
		setDocumentText,
		activeUsers,
		aiResponse,
		isAiStreaming,
		systemAlert,
		setSystemAlert,
		textareaRef,
		handleEditorChange,
		sendAiPrompt,
		sendContextAction,
	};
}