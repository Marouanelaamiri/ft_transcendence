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

  const revisionRef = useRef<number>(0);
  const debouncerRef = useRef<NodeJS.Timeout | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Connection Lifecycle & Room Multiplexing ('doc:join' / 'doc:leave')
  useEffect(() => {
    if (!isConnected || !socket) return;

    // Join room channel on mount
    socket.emit('doc:join', {
      documentId,
      userId,
      username,
    });

    // Active presence listener
    socket.on('room:presence', (payload: RoomPresencePayload) => {
      if (payload.documentId === documentId) {
        setActiveUsers(payload.activeUsers);
      }
    });

    // Collaborative document synchronization listener
    socket.on('doc:sync', (payload: SyncEditPayload) => {
      if (payload.userId !== userId && payload.revision > revisionRef.current) {
        revisionRef.current = payload.revision;
        if (payload.changes && payload.changes.text) {
          const nextText = payload.changes.text.join('\n');

          // Preserve selection/cursor offset during live incoming sync
          const textarea = textareaRef.current;
          const start = textarea ? textarea.selectionStart : 0;
          const end = textarea ? textarea.selectionEnd : 0;

          setDocumentText(nextText);

          if (textarea) {
            requestAnimationFrame(() => {
              textarea.selectionStart = start;
              textarea.selectionEnd = end;
            });
          }
        }
      }
    });

    // AI stream chunks listener
    socket.on('ai:stream_chunk', (payload: AIStreamChunkPayload) => {
      if (payload.documentId === documentId) {
        setIsAiStreaming(true);
        setAiResponse((prev) => prev + payload.chunk);
        if (payload.isComplete) {
          setIsAiStreaming(false);
        }
      }
    });

    // System error alerts listener
    socket.on('system:error', (payload: SystemErrorPayload) => {
      setSystemAlert({ message: `[${payload.code}] ${payload.message}`, type: 'error' });
      setTimeout(() => setSystemAlert(null), 5000);
    });

    // Clean up listeners and leave room on unmount
    return () => {
      socket.off('room:presence');
      socket.off('doc:sync');
      socket.off('ai:stream_chunk');
      socket.off('system:error');
      socket.emit('doc:leave', documentId);
    };
  }, [isConnected, socket, documentId, userId, username]);

  // Debounced Editor Change Handler (500ms)
  const handleEditorChange = (newContent: string) => {
    setDocumentText(newContent);

    if (!isConnected || !socket) return;

    if (debouncerRef.current) {
      clearTimeout(debouncerRef.current);
    }

    debouncerRef.current = setTimeout(() => {
      revisionRef.current += 1;

      const editPayload: DocumentEditPayload = {
        documentId,
        userId,
        changes: {
          from: { line: 0, ch: 0 },
          to: { line: 0, ch: 0 },
          text: newContent.split('\n'),
        },
        revision: revisionRef.current,
      };

      socket.emit('doc:edit', editPayload);
    }, 500);
  };

  // Submit Prompt to AI Gateway
  const sendAiPrompt = (promptToSend: string) => {
    if (!promptToSend.trim() || !isConnected || !socket) return;

    setAiResponse('');
    setIsAiStreaming(true);

    socket.emit('ai:prompt', {
      documentId,
      userId,
      prompt: promptToSend,
    });
  };

  // Context Action Prompt Dispatcher (Summarize / Rewrite / Translate)
  const sendContextAction = (
    actionType: 'summarize' | 'rewrite' | 'translate',
    selectedText: string,
    langCode?: 'EN' | 'FR' | 'AR'
  ) => {
    if (!selectedText.trim() || !isConnected || !socket) return;

    let targetPrompt = '';
    switch (actionType) {
      case 'summarize':
        targetPrompt = `Summarize this highlighted segment concisely:\n"${selectedText}"`;
        break;
      case 'rewrite':
        targetPrompt = `Correct grammar, enhance tone, and improve this text segment:\n"${selectedText}"`;
        break;
      case 'translate':
        const langName = langCode === 'AR' ? 'Arabic' : langCode === 'FR' ? 'French' : 'English';
        targetPrompt = `Translate this text segment into ${langName}:\n"${selectedText}"`;
        break;
    }

    sendAiPrompt(targetPrompt);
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