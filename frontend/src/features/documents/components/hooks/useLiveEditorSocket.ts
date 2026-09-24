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
  SyncCursorPayload, // <-- Imported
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

  const [lockedBy, setLockedBy] = useState<string | null>(null);
  
  // --- NEW: REMOTE CURSORS STATE ---
  const [remoteCursors, setRemoteCursors] = useState<
    Record<string, SyncCursorPayload>
  >({});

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
        
        // Clean up cursors of users who left the room
        setRemoteCursors((prev) => {
          const next = { ...prev };
          const activeIds = payload.activeUsers.map(u => u.userId);
          Object.keys(next).forEach(id => {
            if (!activeIds.includes(id)) delete next[id];
          });
          return next;
        });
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
      
      lockTimeoutRef.current = setTimeout(() => {
        setLockedBy(null);
      }, 1500);
    };

    // --- NEW: HANDLE INCOMING CURSORS ---
    const handleCursorSync = (payload: SyncCursorPayload) => {
      if (payload.userId === userId) return;
      setRemoteCursors((prev) => ({
        ...prev,
        [payload.userId]: payload,
      }));
    };

    socket.on('room:presence', handlePresence);
    socket.on('doc:sync', handleDocumentSync);
    socket.on('ai:stream_chunk', handleAiStream);
    socket.on('system:error', handleSystemError);
    socket.on('doc:typing', handleTypingLock);
    socket.on('cursor:sync', handleCursorSync); // <-- Listener Added

    return () => {
      socket.off('room:presence', handlePresence);
      socket.off('doc:sync', handleDocumentSync);
      socket.off('ai:stream_chunk', handleAiStream);
      socket.off('system:error', handleSystemError);
      socket.off('doc:typing', handleTypingLock);
      socket.off('cursor:sync', handleCursorSync); // <-- Cleanup Added

      if (debouncerRef.current) clearTimeout(debouncerRef.current);
      if (alertTimeoutRef.current) clearTimeout(alertTimeoutRef.current);
      if (lockTimeoutRef.current) clearTimeout(lockTimeoutRef.current);

      if (socket.connected) {
        socket.emit('doc:leave', documentId);
      }
    };
  }, [isConnected, socket, documentId, userId, username]);

  const handleEditorChange = (newContent: string) => {
    setDocumentText(newContent);

    if (!isConnected || !socket) return;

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

  // --- NEW: CONVERT INDEX TO LINE/CH AND BROADCAST ---
  const sendCursorPosition = (index: number) => {
    if (!isConnected || !socket) return;
    
    const lines = documentText.substring(0, index).split('\n');
    const line = lines.length - 1;
    const ch = lines[lines.length - 1].length;
    
    socket.emit('cursor:move', {
      documentId,
      userId,
      line,
      ch
    });
  };

  const sendAiPrompt = (promptToSend: string) => {
    // ... exact same as before
    if (!promptToSend.trim() || !isConnected || !socket) return;
    aiTargetRef.current = 'sidebar';
    setAiResponse('');
    setIsAiStreaming(true);
    socket.emit('ai:prompt', { documentId, userId, prompt: promptToSend });
  };

  const sendContextAction = (
    actionType: 'summarize' | 'rewrite' | 'translate',
    selectedText: string,
    startIndex: number,
    endIndex: number,
    langCode?: 'EN' | 'FR' | 'AR',
  ) => {
    // ... exact same as before
    if (!selectedText.trim() || !isConnected || !socket) return;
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
    lockedBy,
    remoteCursors,      // <-- Exported for UI
    sendCursorPosition, // <-- Exported for UI
  };
}