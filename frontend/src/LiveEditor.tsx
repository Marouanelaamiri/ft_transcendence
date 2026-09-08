import React, { useState, useEffect, useRef } from 'react';
import { useSocket } from './features/documents/components/hooks/useSocket'; // Your exact local path [cite: 127]
import { DocumentEditPayload, UserPresence } from './types/shared-websocket-types'; // Your exact local types contract [cite: 118]

// Check URL query parameters for dynamic local testing of multiple browser tabs! [cite: 12]
const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
const urlUser = params ? params.get('user') : '';
const urlUsername = params ? params.get('username') : '';

// 1. DYNAMIC USER REGISTRATION: If no URL parameters exist, generate random credentials [cite: 12]
// This prevents React "duplicate key" conflicts and document sync collision loops! [cite: 142]
const TEST_DOCUMENT_ID = 'doc-test-123';
const TEST_USER_ID = urlUser ? `user-${urlUser.toLowerCase()}` : `user-anon-${Math.random().toString(36).substring(2, 7)}`;
const TEST_USERNAME = urlUsername || (urlUser ? `Person ${urlUser.toUpperCase()}` : `Editor ${Math.floor(Math.random() * 90) + 10}`);

export default function LiveEditor() {
  // 2. Establish persistent socket connection using client singleton [cite: 108, 127]
  const { socket, isConnected } = useSocket();

  // 3. State Management for Workspace and Page Layout [cite: 10]
  const [documentText, setDocumentText] = useState<string>(
    `# ft_transcendence Collaborative Workspace\n\nWelcome to your unified teamspace! This platform combines real-time document synchronization with database relations and an AI Copilot.\n\nHighlight any text in this editor and right-click to trigger the context-aware AI tools! Try highlighting this sentence and see what happens.`
  );
  const [title, setTitle] = useState<string>('System Design & Monolith Blueprint');
  const [activeUsers, setActiveUsers] = useState<UserPresence[]>([]);
  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [aiResponse, setAiResponse] = useState<string>('');
  const [isAiStreaming, setIsAiStreaming] = useState<boolean>(false);
  const [systemAlert, setSystemAlert] = useState<{ message: string; type: 'error' | 'success' } | null>(null);
  const [showCover, setShowCover] = useState<boolean>(true);
  const [pageIcon, setPageIcon] = useState<string>('🚀');

  // Interactive Sidebar Tree States [cite: 12]
  const [favoritesExpanded, setFavoritesExpanded] = useState<boolean>(true);
  const [workspaceExpanded, setWorkspaceExpanded] = useState<boolean>(true);
  const [privateExpanded, setPrivateExpanded] = useState<boolean>(false);

  // Custom Context Menu & Submenu States [cite: 10]
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    visible: boolean;
    selectedText: string;
  } | null>(null);
  const [submenuVisible, setSubmenuVisible] = useState<boolean>(false);

  // 4. PREDICTIVE MARKOV ENGINE (Local Autocomplete - Approach 1) [cite: 6]
  const [ngramMap, setNgramMap] = useState<Record<string, string[]>>({});

  // 5. Guards and Timeout References [cite: 59, 145]
  const revisionRef = useRef<number>(0);
  const debouncerRef = useRef<NodeJS.Timeout | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // 6. Pastel Tints Spectrum from DESIGN.md [cite: 3, 13]
  const pastelTints = [
    { bg: '#ffe8d4', text: '#854e2b' }, // Peach
    { bg: '#fde0ec', text: '#9c3a64' }, // Rose
    { bg: '#d9f3e1', text: '#2a6d41' }, // Mint
    { bg: '#e6e0f5', text: '#5645d4' }, // Lavender
    { bg: '#dcecfa', text: '#2b5985' }, // Sky
  ];

  const getTintForUser = (userId: string) => {
    const hash = userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return pastelTints[hash % pastelTints.length];
  };

  // Connection Handshake Logger [cite: 127]
  useEffect(() => {
    if (isConnected) {
      console.log(`🔌 [WebSocket Connection] Online. Connected as user [${TEST_USER_ID}] - "${TEST_USERNAME}"`);
    } else {
      console.log(`⚠️ [WebSocket Connection] Offline. Operating in local-only fallback mode.`);
    }
  }, [isConnected]);

  // 7. Room Isolation Multiplexing Hooks (doc:join & doc:leave) [cite: 118, 127, 140]
  useEffect(() => {
    if (!isConnected || !socket) return;

    // A. Join room channel on component mount [cite: 118]
    socket.emit('doc:join', {
      documentId: TEST_DOCUMENT_ID,
      userId: TEST_USER_ID,
      username: TEST_USERNAME,
    });
    console.log(`📡 [WebSocket Outgoing] Emitted 'doc:join' for document: [${TEST_DOCUMENT_ID}] as user: ${TEST_USERNAME}`);

    // B. Live event routing listeners
    socket.on('room:presence', (payload) => {
      if (payload.documentId === TEST_DOCUMENT_ID) {
        console.log('📥 [WebSocket Incoming] Room presence update received:', payload.activeUsers);
        setActiveUsers(payload.activeUsers);
      }
    });

    socket.on('doc:sync', (payload) => {
      // If the incoming edit was sent by another user, sync it safely [cite: 142]
      if (payload.userId !== TEST_USER_ID && payload.revision > revisionRef.current) {
        revisionRef.current = payload.revision;
        
        if (payload.changes && payload.changes.text) {
          const nextText = payload.changes.text.join('\n');
          
          // PREVENT CURSOR JUMP: Save selection offsets, update state, and restore focus smoothly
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

    socket.on('ai:stream_chunk', (payload) => {
      if (payload.documentId === TEST_DOCUMENT_ID) {
        setIsAiStreaming(true);
        setAiResponse((prev) => prev + payload.chunk);
        if (payload.isComplete) {
          setIsAiStreaming(false);
        }
      }
    });

    socket.on('system:error', (payload) => {
      setSystemAlert({ message: `[${payload.code}] ${payload.message}`, type: 'error' });
      setTimeout(() => setSystemAlert(null), 5000);
    });

    // C. Clean up listeners & leave room on unmount [cite: 118, 127]
    return () => {
      socket.off('room:presence');
      socket.off('doc:sync');
      socket.off('ai:stream_chunk');
      socket.off('system:error');
      socket.emit('doc:leave', TEST_DOCUMENT_ID);
      console.log(`🚪 Socket cleanly released from room: [${TEST_DOCUMENT_ID}]`);
    };
  }, [isConnected, socket]);

  // 8. Right-Click Context Menu Closures [cite: 10]
  useEffect(() => {
    const handleGlobalClick = () => {
      if (contextMenu?.visible) {
        setContextMenu(prev => prev ? { ...prev, visible: false } : null);
        setSubmenuVisible(false);
      }
    };
    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, [contextMenu]);

  // Intercept right click on the text area to show custom floating AI tools [cite: 10]
  const handleTextAreaContextMenu = (e: React.MouseEvent<HTMLTextAreaElement>) => {
    const textarea = e.currentTarget;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);

    if (selectedText.trim()) {
      e.preventDefault();
      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        visible: true,
        selectedText: selectedText,
      });
    } else {
      setContextMenu(null);
    }
  };

  // Recalculate Textarea Height dynamically [cite: 10]
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [documentText]);

  // 9. Typing Event Debouncing (Collaborative Synchronization) [cite: 145]
  const handleEditorChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setDocumentText(newContent);

    if (!isConnected || !socket) return;

    if (debouncerRef.current) {
      clearTimeout(debouncerRef.current);
    }

    debouncerRef.current = setTimeout(() => {
      revisionRef.current += 1;

      const editPayload: DocumentEditPayload = {
        documentId: TEST_DOCUMENT_ID,
        userId: TEST_USER_ID,
        changes: {
          from: { line: 0, ch: 0 },
          to: { line: 0, ch: 0 },
          text: newContent.split('\n')
        },
        revision: revisionRef.current
      };

      socket.emit('doc:edit', editPayload);
      console.log(`📝 [WebSocket Outgoing] Emitting 'doc:edit' event with payload revision: ${revisionRef.current}`);
    }, 500); 
  };

  // 10. REAL-TIME SELF-TRAINING PREDICTIVE MARKOV MAPPER [cite: 6]
  useEffect(() => {
    if (!documentText.trim()) return;

    // Tokenize full text into lowercase word tokens, clearing punctuations
    const words = documentText
      .toLowerCase()
      .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"']/g, "")
      .split(/\s+/)
      .filter(Boolean);

    const newMap: Record<string, string[]> = {
      // Seed keyboard hybrids out of the box so it works right away! [cite: 6]
      "our backend": ["runs inside a unified NestJS Modular Monolith container."],
      "the database": ["utilizes PostgreSQL with Prisma ORM for type safety."],
      "real-time": ["collaboration is powered by stateful Socket.io gateways."],
      "gemini": ["streaming generates generative text edits directly onto the page."],
      "docker": ["containerizes each module on a shared virtual network."]
    };

    // Analyze transitions to learn sequences (Trigrams) [cite: 6]
    for (let i = 0; i < words.length - 2; i++) {
      const key = `${words[i]} ${words[i + 1]}`;
      const nextWord = words[i + 2];

      if (!newMap[key]) {
        newMap[key] = [];
      }
      if (!newMap[key].includes(nextWord)) {
        newMap[key].push(nextWord);
      }
    }

    setNgramMap(newMap);
  }, [documentText]);

  // Extract suggestions from active writing cursor segment [cite: 6]
  const getSuggestion = (text: string): string => {
    if (!text) return '';
    const lines = text.split('\n');
    const activeLine = lines[lines.length - 1] || '';
    
    const words = activeLine
      .toLowerCase()
      .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"']/g, "")
      .split(/\s+/)
      .filter(Boolean);

    if (words.length < 2) return '';

    // Capture the last two typed words
    const key = `${words[words.length - 2]} ${words[words.length - 1]}`;
    const predictions = ngramMap[key];

    if (predictions && predictions.length > 0) {
      // Suggest the first discovered transition token
      const suggestion = predictions[0];
      return suggestion.startsWith(' ') || suggestion.startsWith('.') ? suggestion : ` ${suggestion}`;
    }

    return '';
  };

  const activeSuggestion = getSuggestion(documentText);

  // Auto-complete triggers on Tab or ArrowRight [cite: 6]
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab' || e.key === 'ArrowRight') {
      if (activeSuggestion) {
        e.preventDefault();
        const updatedText = documentText + activeSuggestion;
        setDocumentText(updatedText);

        // Emit merged document sync state instantly to other clients [cite: 142]
        if (isConnected && socket) {
          revisionRef.current += 1;
          const editPayload: DocumentEditPayload = {
            documentId: TEST_DOCUMENT_ID,
            userId: TEST_USER_ID,
            changes: {
              from: { line: 0, ch: 0 },
              to: { line: 0, ch: 0 },
              text: updatedText.split('\n')
            },
            revision: revisionRef.current
          };
          socket.emit('doc:edit', editPayload);
          console.log(`📝 [WebSocket Outgoing] Emitting 'doc:edit' event with payload revision: ${revisionRef.current}`);
        }
      }
    }
  };

  // 11. Stream prompt payload to LLM gateway [cite: 41, 139]
  const handleAiPromptSubmit = (e: React.FormEvent, customPrompt?: string) => {
    if (e) e.preventDefault();
    const promptToSend = customPrompt || aiPrompt;
    if (!promptToSend.trim()) return;

    if (!isConnected || !socket) {
      console.warn(`⚠️ [WebSocket Offline] Aborting prompt: Connected server is offline.`);
      return;
    }

    setAiResponse('');
    setIsAiStreaming(true);

    socket.emit('ai:prompt', {
      documentId: TEST_DOCUMENT_ID,
      userId: TEST_USER_ID,
      prompt: promptToSend,
    });
    console.log(`📡 [WebSocket Outgoing] Emitting 'ai:prompt' event: "${promptToSend}"`);

    if (!customPrompt) setAiPrompt('');
  };

  // Context-aware execution triggers [cite: 6, 10]
  const handleContextAction = (actionType: 'summarize' | 'rewrite' | 'translate', langCode?: 'EN' | 'FR' | 'AR') => {
    if (!contextMenu?.selectedText) return;

    if (!isConnected || !socket) {
      console.warn(`⚠️ [WebSocket Offline] Aborting Action: Connected server is offline.`);
      return;
    }

    let targetPrompt = '';
    switch (actionType) {
      case 'summarize':
        targetPrompt = `Summarize this highlighted segment concisely:\n"${contextMenu.selectedText}"`;
        break;
      case 'rewrite':
        targetPrompt = `Correct grammar, enhance tone, and improve this text segment:\n"${contextMenu.selectedText}"`;
        break;
      case 'translate':
        const langName = langCode === 'AR' ? 'Arabic' : langCode === 'FR' ? 'French' : 'English';
        targetPrompt = `Translate this text segment into ${langName}:\n"${contextMenu.selectedText}"`;
        break;
    }

    setAiResponse('');
    setIsAiStreaming(true);

    socket.emit('ai:prompt', {
      documentId: TEST_DOCUMENT_ID,
      userId: TEST_USER_ID,
      prompt: targetPrompt,
    });
    console.log(`📡 [WebSocket Outgoing] Emitting 'ai:prompt' event: "${targetPrompt}"`);

    setContextMenu(null);
    setSubmenuVisible(false);
  };

  // Clickable sidebar suggestions mapping
  const promptSuggestions = [
    { label: '✨ Summarize Document', text: 'Provide a highly concise summary of this entire document.' },
    { label: '✍️ Refine Prose Style', text: 'Polish the writing quality and readability of this workspace document.' },
    { label: '🌐 Translate into Arabic', text: 'Translate the active text document content into classical Arabic.' },
  ];

  const handleSuggestionClick = (text: string) => {
    if (isAiStreaming) return;
    setAiPrompt(text);
  };

  // ==========================================
  // INLINE STYLE SHEETS (Tailwind Independence) [cite: 5, 12]
  // ==========================================
  const styles = {
    globalReset: `
      html, body, #root {
        margin: 0 !important;
        padding: 0 !important;
        background-color: #191919 !important;
        overflow: hidden !important;
        height: 100% !important;
        width: 100% !important;
      }
      ::-webkit-scrollbar {
        width: 8px;
        height: 8px;
      }
      ::-webkit-scrollbar-track {
        background: #191919;
      }
      ::-webkit-scrollbar-thumb {
        background: #2c2c2c;
        border-radius: 4px;
      }
      ::-webkit-scrollbar-thumb:hover {
        background: #373737;
      }
    `,
    container: {
      display: 'flex',
      height: '100vh',
      width: '100vw',
      backgroundColor: '#191919',
      color: '#eaeaea',
      fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      overflow: 'hidden',
    },
    sidebar: {
      width: '240px',
      backgroundColor: '#202020',
      borderRight: '1px solid #2c2c2c',
      display: 'flex',
      flexDirection: 'column' as const,
      justifyContent: 'space-between',
      flexShrink: 0,
      height: '100vh',
    },
    workspaceHeader: {
      padding: '14px 16px',
      borderBottom: '1px solid #2c2c2c',
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      backgroundColor: 'rgba(255, 255, 255, 0.02)',
    },
    workspaceBadge: {
      width: '24px',
      height: '24px',
      borderRadius: '6px',
      backgroundColor: '#5645d4',
      color: '#ffffff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 'bold',
      fontSize: '11px',
    },
    workspaceTitle: {
      fontWeight: 600,
      fontSize: '14px',
      color: '#ffffff',
      letterSpacing: '-0.3px',
    },
    navGroup: {
      padding: '12px 10px',
      flex: 1,
      overflowY: 'auto' as const,
    },
    navGroupContainer: {
      display: 'flex',
      flexDirection: 'column' as const,
      height: '100%',
      overflowY: 'auto' as const,
    },
    navHeader: {
      fontSize: '10px',
      fontWeight: 700,
      color: '#787671',
      textTransform: 'uppercase' as const,
      letterSpacing: '0.5px',
      padding: '6px 8px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      cursor: 'pointer',
    },
    navItemActive: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '6px 10px',
      backgroundColor: '#2c2c2c',
      color: '#ffffff',
      borderRadius: '6px',
      fontSize: '13px',
      fontWeight: 500,
      borderLeft: '3px solid #5645d4',
      cursor: 'pointer',
      width: '100%',
      borderTop: 'none',
      borderRight: 'none',
      borderBottom: 'none',
      textAlign: 'left' as const,
      marginBottom: '2px',
    },
    navItem: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '6px 10px',
      color: '#a0a0a0',
      borderRadius: '6px',
      fontSize: '13px',
      fontWeight: 500,
      cursor: 'pointer',
      width: '100%',
      backgroundColor: 'transparent',
      border: 'none',
      textAlign: 'left' as const,
      transition: 'background 0.2s',
      marginBottom: '2px',
    },
    searchBar: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '6px 10px',
      backgroundColor: '#191919',
      border: '1px solid #2c2c2c',
      borderRadius: '6px',
      color: '#787671',
      fontSize: '12px',
      width: '100%',
      cursor: 'pointer',
      marginBottom: '16px',
    },
    shortcutPill: {
      fontSize: '9px',
      backgroundColor: '#2c2c2c',
      padding: '1px 4px',
      borderRadius: '3px',
      color: '#a0a0a0',
      fontFamily: 'monospace',
    },
    userFooter: {
      padding: '12px',
      borderTop: '1px solid #2c2c2c',
      backgroundColor: '#1c1c1c',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    userBadge: {
      width: '28px',
      height: '28px',
      borderRadius: '50%',
      backgroundColor: '#5645d4',
      color: '#ffffff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 'bold',
      fontSize: '12px',
    },
    connectionPill: (online: boolean) => ({
      display: 'inline-flex',
      alignItems: 'center',
      gap: '5px',
      padding: '2px 8px',
      borderRadius: '12px',
      fontSize: '10px',
      fontWeight: 'bold',
      backgroundColor: online ? 'rgba(42, 109, 65, 0.2)' : 'rgba(156, 58, 100, 0.2)',
      color: online ? '#2a6d41' : '#9c3a64',
      border: `1px solid ${online ? 'rgba(42, 109, 65, 0.3)' : 'rgba(156, 58, 100, 0.3)'}`,
    }),
    mainArea: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column' as const,
      height: '100vh',
      backgroundColor: '#191919',
      overflow: 'hidden',
    },
    topHeader: {
      height: '56px',
      borderBottom: '1px solid #2c2c2c',
      padding: '0 24px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: '#191919',
      flexShrink: 0,
    },
    avatarGroup: {
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
    },
    avatarBubble: (bg: string, text: string) => ({
      width: '26px',
      height: '26px',
      borderRadius: '50%',
      border: '2px solid #191919',
      backgroundColor: bg,
      color: text,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 'bold' as const,
      fontSize: '11px',
      boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
      cursor: 'help',
    }),
    scrollView: {
      flex: 1,
      overflowY: 'auto' as const,
    },
    coverBanner: {
      width: '100%',
      height: '180px',
      background: 'linear-gradient(135deg, #2b1b54 0%, #150f2e 50%, #0d0a1c 100%)',
      position: 'relative' as const,
      flexShrink: 0,
    },
    canvasWrapper: {
      maxWidth: '720px',
      width: '100%',
      marginLeft: '4.5rem', // ALIGNED TO THE LEFT OF THE CANVAS [cite: 16]
      marginRight: 'auto',
      padding: '0 24px 80px 24px',
      display: 'flex',
      flexDirection: 'column' as const,
    },
    pageIcon: {
      fontSize: '4.5rem',
      marginTop: showCover ? '-3.5rem' : '1.5rem', // Dynamically pushes down when banner is hidden! [cite: 10]
      marginBottom: '1.5rem',
      width: '80px',
      height: '80px',
      backgroundColor: '#191919',
      borderRadius: '16px',
      border: '1px solid #2c2c2c',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2,
      userSelect: 'none' as const,
    },
    titleInput: {
      width: '100%',
      fontSize: '36px',
      fontWeight: 800,
      color: '#ffffff',
      border: 'none',
      outline: 'none',
      backgroundColor: 'transparent',
      marginBottom: '6px',
      fontFamily: 'inherit',
      letterSpacing: '-0.5px',
    },
    metadataBlock: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      fontSize: '12px',
      color: '#787671',
      borderBottom: '1px solid #2c2c2c',
      paddingBottom: '14px',
      marginBottom: '28px',
    },
    editorContainer: {
      position: 'relative' as const,
      width: '100%',
      minHeight: '400px',
    },
    editorShared: {
      width: '100%',
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSize: '16px',
      lineHeight: '1.65',
      padding: '0px',
      margin: '0px',
      border: 'none',
      outline: 'none',
      resize: 'none' as const,
      wordBreak: 'break-word' as const,
      whiteSpace: 'pre-wrap' as const,
    },
    aiSidebar: {
      width: '320px',
      borderLeft: '1px solid #2c2c2c',
      backgroundColor: '#202020',
      display: 'flex',
      flexDirection: 'column' as const,
      overflow: 'hidden',
      flexShrink: 0,
    },
    sidebarHeader: {
      padding: '14px 16px',
      borderBottom: '1px solid #2c2c2c',
      backgroundColor: '#202020',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sidebarContent: {
      flex: 1,
      overflowY: 'auto' as const,
      padding: '16px',
    },
    aiCard: {
      padding: '14px',
      backgroundColor: '#191919',
      border: '1px solid #2c2c2c',
      borderRadius: '8px',
      fontSize: '13px',
      lineHeight: '1.5',
      color: '#eaeaea',
    },
    aiInputForm: {
      padding: '14px',
      borderTop: '1px solid #2c2c2c',
      backgroundColor: '#202020',
    },
    promptInput: {
      width: '100%',
      padding: '10px 12px',
      backgroundColor: '#191919',
      border: '1px solid #2c2c2c',
      borderRadius: '6px',
      color: '#ffffff',
      fontSize: '13px',
      outline: 'none',
      boxSizing: 'border-box' as const,
      marginBottom: '8px',
    },
    purpleBtn: {
      width: '100%',
      padding: '10px',
      backgroundColor: '#5645d4',
      border: 'none',
      borderRadius: '8px',
      color: '#ffffff',
      fontWeight: 'bold',
      fontSize: '13px',
      cursor: 'pointer',
      textAlign: 'center' as const,
      boxShadow: '0 2px 4px rgba(0,0,0,0.15)',
    },
    contextMenu: (x: number, y: number) => ({
      position: 'fixed' as const,
      top: `${y}px`,
      left: `${x}px`,
      zIndex: 100,
      backgroundColor: 'rgba(32, 32, 32, 0.95)',
      backdropFilter: 'blur(12px)',
      border: '1px solid #2c2c2c',
      borderRadius: '10px',
      padding: '6px 0',
      width: '210px',
      boxShadow: 'rgba(0, 0, 0, 0.4) 0px 16px 48px -8px',
    }),
    contextItem: {
      width: '100%',
      border: 'none',
      background: 'transparent',
      padding: '8px 14px',
      textAlign: 'left' as const,
      color: '#eaeaea',
      fontSize: '13px',
      fontWeight: 500,
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      cursor: 'pointer',
    },
    submenu: {
      position: 'absolute' as const,
      top: '0',
      left: '100%',
      marginLeft: '2px',
      backgroundColor: 'rgba(32, 32, 32, 0.95)',
      border: '1px solid #2c2c2c',
      borderRadius: '10px',
      padding: '6px 0',
      width: '150px',
      boxShadow: 'rgba(0, 0, 0, 0.4) 0px 16px 48px -8px',
    }
  };

  return (
    <div style={styles.container}>
      <style dangerouslySetInnerHTML={{ __html: styles.globalReset }} />

      {/* ========================================== */}
      {/* 1. NOTION-STYLE COLLAPSIBLE LEFT SIDEBAR   */}
      {/* ========================================== */}
      <aside style={styles.sidebar}>
        <div style={styles.navGroupContainer}>
          
          {/* Workspace Switcher */}
          <div style={styles.workspaceHeader}>
            <div style={styles.workspaceBadge}>DF</div>
            <span style={styles.workspaceTitle}>DocFlow Workspace</span>
          </div>

          <div style={styles.navGroup}>
            {/* Quick Find */}
            <button style={styles.searchBar}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>🔍</span>
                <span>Quick Find</span>
              </div>
              <span style={styles.shortcutPill}>⌘P</span>
            </button>

            {/* Folder 1: Favorites Tree */}
            <div style={{ marginBottom: '16px' }}>
              <div 
                onClick={() => setFavoritesExpanded(!favoritesExpanded)}
                style={styles.navHeader}
              >
                <span>⭐ Favorites</span>
                <span style={{ fontSize: '8px' }}>{favoritesExpanded ? '▼' : '▶'}</span>
              </div>
              {favoritesExpanded && (
                <div style={{ paddingLeft: '8px', marginTop: '4px' }}>
                  <button style={styles.navItemActive}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                      <span>📄</span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title || 'Untitled'}</span>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* Folder 2: Team Workspace Pages */}
            <div style={{ marginBottom: '16px' }}>
              <div 
                onClick={() => setWorkspaceExpanded(!workspaceExpanded)}
                style={styles.navHeader}
              >
                <span>📁 Workspace Pages</span>
                <span style={{ fontSize: '8px' }}>{workspaceExpanded ? '▼' : '▶'}</span>
              </div>
              {workspaceExpanded && (
                <div style={{ paddingLeft: '8px', marginTop: '4px' }}>
                  <button style={styles.navItemActive}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                      <span>📄</span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title || 'Untitled'}</span>
                    </div>
                  </button>
                  <button style={styles.navItem}>
                    <span>📄</span>
                    <span>Real-Time Sockets (v2)</span>
                  </button>
                  <button style={styles.navItem}>
                    <span>📄</span>
                    <span>Schema.prisma Setup</span>
                  </button>
                </div>
              )}
            </div>

            {/* Folder 3: Private Pages */}
            <div style={{ marginBottom: '16px' }}>
              <div 
                onClick={() => setPrivateExpanded(!privateExpanded)}
                style={styles.navHeader}
              >
                <span>🔒 Private Pages</span>
                <span style={{ fontSize: '8px' }}>{privateExpanded ? '▼' : '▶'}</span>
              </div>
              {privateExpanded && (
                <div style={{ paddingLeft: '8px', marginTop: '4px' }}>
                  <button style={styles.navItem}>
                    <span>📄</span>
                    <span>Draft: GDPR Compliance</span>
                  </button>
                </div>
              )}
            </div>

            {/* Customization controls */}
            <div style={{ borderTop: '1px solid #2c2c2c', paddingTop: '12px', marginTop: '12px' }}>
              <div style={{ ...styles.navHeader, cursor: 'default' }}>Workspace Aesthetics</div>
              <button onClick={() => setShowCover(p => !p)} style={styles.navItem}>
                <span>🖼️</span>
                <span>{showCover ? 'Remove Cover Banner' : 'Add Cover Banner'}</span>
              </button>
              <button onClick={() => setPageIcon(p => p === '🚀' ? '📝' : '🚀')} style={styles.navItem}>
                <span>🔄</span>
                <span>Change Page Icon</span>
              </button>
            </div>

          </div>
        </div>

        {/* Sync Indicator Footer (Clean cloud sync block) */}
        <div style={styles.userFooter}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
            <div style={styles.userBadge}>{TEST_USERNAME.substring(0, 2).toUpperCase()}</div>
            <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#ffffff', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{TEST_USERNAME}</span>
              <span style={{ fontSize: '9px', color: '#787671' }}>Architect</span>
            </div>
          </div>
          <span style={styles.connectionPill(isConnected)}>
            <span>{isConnected ? '☁️ Synced' : '⚠️ Offline'}</span>
          </span>
        </div>
      </aside>

      {/* ========================================== */}
      {/* 2. CENTRAL WORKING CANVAS AREA              */}
      {/* ========================================== */}
      <main style={styles.mainArea}>
        
        {/* Top bar with co-editors presence list */}
        <header style={styles.topHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#787671' }}>
            <span>DocFlow Workspace</span>
            <span>/</span>
            <span style={{ color: '#ffffff', fontWeight: 600 }}>{title || 'Untitled'}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={styles.avatarGroup}>
              {activeUsers.map((user) => {
                const tint = getTintForUser(user.userId);
                return (
                  <div
                    key={user.userId} // UNIQUE USER KEY TO ELIMINATE RECONCILIATION MERGES [cite: 142]
                    title={`${user.username} is editing`}
                    style={styles.avatarBubble(tint.bg, tint.text)}
                  >
                    {user.username.substring(0, 2).toUpperCase()}
                  </div>
                );
              })}
            </div>
            {activeUsers.length > 0 && (
              <span style={{ fontSize: '10px', color: '#787671', fontWeight: 600 }}>
                {activeUsers.length} online
              </span>
            )}
          </div>
        </header>

        {/* Scrollable Viewport */}
        <div style={styles.scrollView}>
          
          {/* Cover gradient */}
          {showCover && (
            <div style={styles.coverBanner}>
              <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.1)' }} />
            </div>
          )}

          {/* Left-Aligned Workspace Canvas Frame [cite: 16] */}
          <article style={styles.canvasWrapper}>
            
            {/* Floating emoji icon */}
            <div style={styles.pageIcon}>
              {pageIcon}
            </div>

            {/* Title text input */}
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Untitled Page"
              style={styles.titleInput}
            />

            {/* Subtitle Metadata */}
            <div style={styles.metadataBlock}>
              <span>Updated just now</span>
              <span>•</span>
              <span>Team Workspace</span>
            </div>

            {/* Dual-Layer Textarea for Tab Suggestions */}
            <div style={styles.editorContainer}>
              {/* Backing layer rendering the transparent text and the light grey suggestion [cite: 6] */}
              <div 
                style={{
                  ...styles.editorShared,
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  color: 'transparent',
                  pointerEvents: 'none',
                  zIndex: 1,
                }}
              >
                <span style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: 'transparent' }}>
                  {documentText}
                </span>
                <span style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: 'rgba(255, 255, 255, 0.25)' }}>
                  {activeSuggestion}
                </span>
              </div>

              {/* Front active editing layer (Typing is ALWAYS enabled) [cite: 127] */}
              <textarea
                ref={textareaRef}
                value={documentText}
                onChange={handleEditorChange}
                onKeyDown={handleKeyDown}
                onContextMenu={handleTextAreaContextMenu}
                placeholder="Start writing..."
                style={{
                  ...styles.editorShared,
                  position: 'relative',
                  zIndex: 2,
                  backgroundColor: 'transparent',
                  color: '#eaeaea',
                  caretColor: '#ffffff',
                }}
              />
            </div>

          </article>
        </div>
      </main>

      {/* ========================================== */}
      {/* 3. CONTEXT-AWARE RIGHT-CLICK AI PORTAL     */}
      {/* ========================================== */}
      {contextMenu?.visible && (
        <div style={styles.contextMenu(contextMenu.x, contextMenu.y)}>
          <div style={{ padding: '6px 14px 4px 14px', fontSize: '9px', fontWeight: 700, color: '#787671', textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid #2c2c2c', marginBottom: '4px' }}>
            ✨ Ask AI Copilot
          </div>
          
          <button 
            onClick={() => handleContextAction('summarize')}
            style={styles.contextItem}
          >
            <span>📝</span> Summarize
          </button>
          
          <button 
            onClick={() => handleContextAction('rewrite')}
            style={styles.contextItem}
          >
            <span>✍️</span> Correct & Enhance
          </button>
          
          {/* Interactive Translation Trigger with hover sub-flyout */}
          <div 
            onMouseEnter={() => setSubmenuVisible(true)}
            onMouseLeave={() => setSubmenuVisible(false)}
            style={{ position: 'relative' }}
          >
            <button style={styles.contextItem}>
              <span>🌐</span> Translate to...
              <span style={{ marginLeft: 'auto', fontSize: '9px', color: '#787671' }}>▶</span>
            </button>
            
            {submenuVisible && (
              <div style={styles.submenu}>
                <button 
                  onClick={() => handleContextAction('translate', 'EN')}
                  style={styles.contextItem}
                >
                  🇬🇧 English
                </button>
                <button 
                  onClick={() => handleContextAction('translate', 'FR')}
                  style={styles.contextItem}
                >
                  🇫🇷 French
                </button>
                <button 
                  onClick={() => handleContextAction('translate', 'AR')}
                  style={styles.contextItem}
                >
                  🇸🇦 Arabic
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 4. RIGHT SIDEBAR: FLOATING GEMINI COPILOT  */}
      {/* ========================================== */}
      <aside style={styles.aiSidebar}>
        
        {/* Header */}
        <div style={styles.sidebarHeader}>
          <span style={{ fontSize: '13px', fontWeight: 700, color: '#ffffff' }}>🤖 Gemini Copilot</span>
          {isAiStreaming && (
            <span style={{ fontSize: '10px', color: '#5645d4', fontWeight: 'bold' }}>Streaming...</span>
          )}
        </div>

        {/* Streams output container */}
        <div style={styles.sidebarContent}>
          
          {/* Suggestions block */}
          <div style={{ marginBottom: '16px' }}>
            <p style={{ fontSize: '9px', fontWeight: 700, color: '#787671', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
              Quick Actions
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {promptSuggestions.map((item, idx) => (
                <button
                  key={idx}
                  disabled={isAiStreaming || !isConnected}
                  onClick={() => handleSuggestionClick(item.text)}
                  style={{
                    ...styles.navItem,
                    backgroundColor: '#1c1c1c',
                    border: '1px solid #2c2c2c',
                    color: '#eaeaea',
                    fontSize: '11px',
                    padding: '8px 10px',
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #2c2c2c', margin: '16px 0' }} />

          {/* AI Response Block */}
          {aiResponse ? (
            <div style={styles.aiCard}>
              <p style={{ fontSize: '9px', fontWeight: 700, color: '#787671', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px', borderBottom: '1px solid #2c2c2c', paddingBottom: '4px' }}>
                Copilot Response
              </p>
              <div style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: '12px' }}>
                {aiResponse}
              </div>
            </div>
          ) : (
            <div style={{ padding: '24px 16px', textAlign: 'center', border: '1px dashed #2c2c2c', borderRadius: '8px', color: '#787671', fontSize: '12px' }}>
              <span style={{ fontSize: '24px', display: 'block', marginBottom: '8px' }}>💡</span>
              <p style={{ fontWeight: 600, color: '#eaeaea', marginBottom: '4px' }}>AI Interactive Node</p>
              <p style={{ fontSize: '11px', lineHeight: '1.4' }}>Highlight text and right-click to invoke context tools, or ask questions below.</p>
            </div>
          )}
        </div>

        {/* Secure Form Area */}
        <form onSubmit={(e) => handleAiPromptSubmit(e)} style={styles.aiInputForm}>
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Ask Copilot anything..."
            style={styles.promptInput}
          />
          <button
            type="submit"
            disabled={isAiStreaming || !aiPrompt.trim()}
            style={{
              ...styles.purpleBtn,
              backgroundColor: (isAiStreaming || !aiPrompt.trim()) ? '#3c3c3c' : '#5645d4',
              color: (isAiStreaming || !aiPrompt.trim()) ? '#787671' : '#ffffff',
            }}
          >
            {isAiStreaming ? 'AI is composing...' : 'Generate Text'}
          </button>
        </form>
      </aside>
    </div>
  );
}