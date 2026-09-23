import { useState, useEffect, useRef } from 'react';
import { Socket } from 'socket.io-client';

import {
  AIStreamChunkPayload,
  ClientToServerEvents,
  DocumentEditPayload,
  RoomPresencePayload,
  ServerToClientEvents,
  SyncEditPayload,
  SystemErrorPayload,
  UserPresence,
} from '../../../../../shared/types/shared-websocket-types';

interface UseLiveEditorSocketProps {
  socket:
    | Socket<ServerToClientEvents, ClientToServerEvents>
    | null;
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
    `# ft_transcendence Collaborative Workspace\n\nWelcome to your unified teamspace! This platform combines real-time document synchronization with database relations and an AI Copilot.\n\nHighlight any text in this editor and right-click to trigger the context-aware AI tools!`,
  );

  const [activeUsers, setActiveUsers] = useState<UserPresence[]>([]);
  const [aiResponse, setAiResponse] = useState<string>('');
  const [isAiStreaming, setIsAiStreaming] = useState<boolean>(false);
  const [systemAlert, setSystemAlert] = useState<{
    message: string;
    type: 'error' | 'success';
  } | null>(null);

  // --- NEW PESSIMISTIC LOCK STATE ---
  const [lockedBy, setLockedBy] = useState<string | null>(null);
  const lockTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const debouncerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const aiTargetRef = useRef<'sidebar' | 'inline'>('sidebar');
  const alertTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inlineContextRef = useRef<{ pre: string; post: string } | null>(null);
  const inlineAccumulatorRef = useRef<string>('');

  useEffect(() => {
    if (!isConnected || !socket) return;

    socket.emit('doc:join', {
      documentId,
      userId,
      username,
    });

    const handlePresence = (payload: RoomPresencePayload) => {
      if (payload.documentId === documentId) {
        setActiveUsers(payload.activeUsers);
      }
    };

    const handleDocumentSync = (payload: SyncEditPayload) => {
      if (payload.userId === userId) return;

      if (payload.changes?.text) {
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
    };

    const handleAiStream = (payload: AIStreamChunkPayload) => {
      if (payload.documentId !== documentId) return;

      setIsAiStreaming(!payload.isComplete);

      if (aiTargetRef.current === 'sidebar') {
        setAiResponse((prev) => prev + payload.chunk);
      } else if (
        aiTargetRef.current === 'inline' &&
        inlineContextRef.current
      ) {
        inlineAccumulatorRef.current += payload.chunk;

        const newDocText =
          inlineContextRef.current.pre +
          inlineAccumulatorRef.current +
          inlineContextRef.current.post;

        setDocumentText(newDocText);

        socket.emit('doc:edit', {
          documentId,
          userId,
          changes: {
            from: { line: 0, ch: 0 },
            to: { line: 0, ch: 0 },
            text: newDocText.split('\n'),
          },
        });
      }
    };

    const handleSystemError = (payload: SystemErrorPayload) => {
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
      
      if (lockTimeoutRef.current) {
        clearTimeout(lockTimeoutRef.current);
      }
      
      // Auto-release the lock if they stop typing for 1.5 seconds
      lockTimeoutRef.current = setTimeout(() => {
        setLockedBy(null);
      }, 1500);
    };

    socket.on('room:presence', handlePresence);
    socket.on('doc:sync', handleDocumentSync);
    socket.on('ai:stream_chunk', handleAiStream);
    socket.on('system:error', handleSystemError);
    socket.on('doc:typing', handleTypingLock);

    return () => {
      socket.off('room:presence', handlePresence);
      socket.off('doc:sync', handleDocumentSync);
      socket.off('ai:stream_chunk', handleAiStream);
      socket.off('system:error', handleSystemError);
      socket.off('doc:typing', handleTypingLock);

      if (debouncerRef.current) {
        clearTimeout(debouncerRef.current);
        debouncerRef.current = null;
      }

      if (alertTimeoutRef.current) {
        clearTimeout(alertTimeoutRef.current);
        alertTimeoutRef.current = null;
      }

      if (lockTimeoutRef.current) {
        clearTimeout(lockTimeoutRef.current);
        lockTimeoutRef.current = null;
      }

      if (socket.connected) {
        socket.emit('doc:leave', documentId);
      }
    };
  }, [isConnected, socket, documentId, userId, username]);

  const handleEditorChange = (newContent: string) => {
    setDocumentText(newContent);

    if (!isConnected || !socket) {
      return;
    }

    socket.emit('doc:typing', { documentId, username });

    if (debouncerRef.current) {
      clearTimeout(debouncerRef.current);
    }

    debouncerRef.current = setTimeout(() => {
      const editPayload: DocumentEditPayload = {
        documentId,
        userId,
        changes: {
          from: { line: 0, ch: 0 },
          to: { line: 0, ch: 0 },
          text: newContent.split('\n'),
        },
      };

      socket.emit('doc:edit', editPayload);

      debouncerRef.current = null;
    }, 500);
  };

  const sendAiPrompt = (promptToSend: string) => {
    if (!promptToSend.trim() || !isConnected || !socket) {
      return;
    }

    aiTargetRef.current = 'sidebar';
    setAiResponse('');
    setIsAiStreaming(true);

    socket.emit('ai:prompt', {
      documentId,
      userId,
      prompt: promptToSend,
    });
  };

  const sendContextAction = (
    actionType: 'summarize' | 'rewrite' | 'translate',
    selectedText: string,
    startIndex: number,
    endIndex: number,
    langCode?: 'EN' | 'FR' | 'AR',
  ) => {
    if (!selectedText.trim() || !isConnected || !socket) {
      return;
    }

    aiTargetRef.current = 'inline';

    inlineContextRef.current = {
      pre: documentText.substring(0, startIndex),
      post: documentText.substring(endIndex),
    };

    inlineAccumulatorRef.current = '';

    setAiResponse('');
    setIsAiStreaming(true);

    let targetPrompt = '';

    switch (actionType) {
      case 'summarize':
        targetPrompt =
          `Task: Summarize the following text concisely.\n` +
          `Constraint: Output ONLY the summary text, ` +
          `with zero introductory text or quotation wrappers.\n\n` +
          `Text:\n${selectedText}`;
        break;

      case 'rewrite':
        targetPrompt =
          `Task: Fix grammar, improve tone, and enhance clarity.\n` +
          `Constraint: Output ONLY the revised text, ` +
          `with zero introductory text or quotation wrappers.\n\n` +
          `Text:\n${selectedText}`;
        break;

      case 'translate': {
        const langName =
          langCode === 'AR'
            ? 'Arabic'
            : langCode === 'FR'
              ? 'French'
              : 'English';

        targetPrompt =
          `Task: Translate the following text directly into ${langName}.\n` +
          `Constraint: Output ONLY the translation, ` +
          `with zero introductory text or quotation wrappers.\n\n` +
          `Text:\n${selectedText}`;
        break;
      }
    }

    socket.emit('ai:prompt', {
      documentId,
      userId,
      prompt: targetPrompt,
    });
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
    lockedBy,
  };
}