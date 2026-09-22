import React, { useState, useEffect } from 'react';
import { UserPresence } from '../../../../../../../shared/types/shared-websocket-types';
import { getTintForUser } from '../../utils/color';

interface EditorCanvasProps {
  title: string;
  setTitle: (t: string) => void;
  content: string;
  onChange: (val: string) => void;
  activeUsers: UserPresence[];
  isConnected: boolean;
  showCover: boolean;
  pageIcon: string;
  textareaRef: React.RefObject<HTMLTextAreaElement>;
  onContextAction: (
    actionType: 'summarize' | 'rewrite' | 'translate',
    selectedText: string,
    langCode?: 'EN' | 'FR' | 'AR'
  ) => void;
}

export const EditorCanvas: React.FC<EditorCanvasProps> = ({
  title,
  setTitle,
  content,
  onChange,
  activeUsers,
  isConnected,
  showCover,
  pageIcon,
  textareaRef,
  onContextAction,
}) => {
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    visible: boolean;
    selectedText: string;
  } | null>(null);
  const [submenuVisible, setSubmenuVisible] = useState<boolean>(false);

  // Auto-resize textarea height
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [content, textareaRef]);

  // Close context menu on outside click
  useEffect(() => {
    const handleGlobalClick = () => {
      if (contextMenu?.visible) {
        setContextMenu((prev) => (prev ? { ...prev, visible: false } : null));
        setSubmenuVisible(false);
      }
    };
    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, [contextMenu]);

  // Handle right-click on selected text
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
        selectedText,
      });
    } else {
      setContextMenu(null);
    }
  };

  const handleActionClick = (
    actionType: 'summarize' | 'rewrite' | 'translate',
    langCode?: 'EN' | 'FR' | 'AR'
  ) => {
    if (!contextMenu?.selectedText) return;
    onContextAction(actionType, contextMenu.selectedText, langCode);
    setContextMenu(null);
    setSubmenuVisible(false);
  };

  const styles = {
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
      marginLeft: '4.5rem',
      marginRight: 'auto',
      padding: '0 24px 80px 24px',
      display: 'flex',
      flexDirection: 'column' as const,
    },
    pageIcon: {
      fontSize: '4.5rem',
      marginTop: showCover ? '-3.5rem' : '1.5rem',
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
    editorTextarea: {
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
      backgroundColor: 'transparent',
      color: '#eaeaea',
      caretColor: '#ffffff',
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
    },
  };

  return (
    <main style={styles.mainArea}>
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
                  key={user.userId}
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

      <div style={styles.scrollView}>
        {showCover && (
          <div style={styles.coverBanner}>
            <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.1)' }} />
          </div>
        )}

        <article style={styles.canvasWrapper}>
          <div style={styles.pageIcon}>{pageIcon}</div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Untitled Page"
            style={styles.titleInput}
          />

          <div style={styles.metadataBlock}>
            <span>Updated just now</span>
            <span>•</span>
            <span>Team Workspace</span>
          </div>

          <div style={styles.editorContainer}>
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => onChange(e.target.value)}
              onContextMenu={handleTextAreaContextMenu}
              placeholder={isConnected ? 'Start writing...' : 'Connecting to server...'}
              disabled={!isConnected}
              style={styles.editorTextarea}
            />
          </div>
        </article>
      </div>

      {/* Context Menu Portal */}
      {contextMenu?.visible && (
        <div style={styles.contextMenu(contextMenu.x, contextMenu.y)}>
          <div
            style={{
              padding: '6px 14px 4px 14px',
              fontSize: '9px',
              fontWeight: 700,
              color: '#787671',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              borderBottom: '1px solid #2c2c2c',
              marginBottom: '4px',
            }}
          >
            ✨ Ask AI Copilot
          </div>

          <button onClick={() => handleActionClick('summarize')} style={styles.contextItem}>
            <span>📝</span> Summarize
          </button>

          <button onClick={() => handleActionClick('rewrite')} style={styles.contextItem}>
            <span>✍️</span> Correct & Enhance
          </button>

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
                <button onClick={() => handleActionClick('translate', 'EN')} style={styles.contextItem}>
                  🇬🇧 English
                </button>
                <button onClick={() => handleActionClick('translate', 'FR')} style={styles.contextItem}>
                  🇫🇷 French
                </button>
                <button onClick={() => handleActionClick('translate', 'AR')} style={styles.contextItem}>
                  🇸🇦 Arabic
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
};