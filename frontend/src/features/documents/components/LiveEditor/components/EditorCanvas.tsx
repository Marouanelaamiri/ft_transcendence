
import React, { useState, useEffect } from 'react';
import { PanelLeftOpen, PanelRightOpen } from 'lucide-react';
import { editorTheme, panelToggleStyle } from '../../utils/editorTheme';
import { DocumentSaveStatusPayload, UserPresence, SyncCursorPayload } from '../../../../../../shared/types/shared-websocket-types';
import { getTintForUser } from '../../utils/color';
import { getCaretCoordinates } from '../../utils/caretCoordinates';
import { useAuth } from "../../../../../context/AuthContext";
interface EditorCanvasProps {
	saveStatus?: DocumentSaveStatusPayload | null;
	isDocumentSidebarVisible?: boolean;
	isAiSidebarVisible?: boolean;
	onToggleDocumentSidebar?: () => void;
	onToggleAiSidebar?: () => void;
	canEdit: boolean;
	lockedBy: string | null;
	title: string;
	setTitle: (t: string) => void;
	content: string;
	onChange: (val: string) => void;
	activeUsers: UserPresence[];
	isConnected: boolean;
	isInlineAiStreaming: boolean;
	textareaRef: React.RefObject<HTMLTextAreaElement>;
	onContextAction: (
		actionType: 'summarize' | 'rewrite' | 'translate',
		selectedText: string,
		startIndex: number,
		endIndex: number,
		langCode?: 'EN' | 'FR' | 'AR'
	) => void;
	remoteCursors: Record<string, SyncCursorPayload>;
	sendCursorPosition: (position: number, currentText?: string) => void;
}
const titleTextClass = [
	'col-start-1 row-start-1 box-border w-full min-w-0 border-0 p-0',
	'text-[34px] font-bold leading-[1.2] tracking-[-0.5px]',
	'whitespace-pre-wrap [font-family:inherit] [overflow-wrap:anywhere]',
].join(' ');

const titleMirrorClass = `${titleTextClass} invisible`;

const titleTextareaClass = [
	titleTextClass,
	'min-h-0 resize-none overflow-hidden bg-transparent text-[#eef1f6] [outline:none]',
].join(' ');
export const EditorCanvas: React.FC<EditorCanvasProps> = ({
	saveStatus,
	isDocumentSidebarVisible = true,
	isAiSidebarVisible = true,
	onToggleDocumentSidebar,
	onToggleAiSidebar,
	canEdit,
	lockedBy,
	title,
	setTitle,
	content,
	onChange,
	activeUsers,
	isConnected,
	isInlineAiStreaming,
	textareaRef,
	onContextAction,
	remoteCursors,
	sendCursorPosition,
}) => {
	const [contextMenu, setContextMenu] = useState<{
		x: number;
		y: number;
		visible: boolean;
		selectedText: string;
		startIndex: number;
		endIndex: number;
	} | null>(null);
	const [submenuVisible, setSubmenuVisible] = useState<boolean>(false);

	const [cursorCoords, setCursorCoords] = useState<
		Record<string, { x: number; y: number; username: string }>
	>({});

	useEffect(() => {
		if (!textareaRef.current) return;

		const coords: Record<string, { x: number; y: number; username: string }> = {};
		const lines = content.split('\n');

		Object.entries(remoteCursors).forEach(([id, cursor]) => {
			let idx = 0;
			for (let i = 0; i < cursor.line && i < lines.length; i++) {
				idx += lines[i].length + 1;
			}
			idx += cursor.ch;

			const { x, y } = getCaretCoordinates(textareaRef.current!, idx);
			coords[id] = { x, y, username: cursor.username };
		});

		setCursorCoords(coords);
	}, [remoteCursors, content, textareaRef]);

	useEffect(() => {
		if (textareaRef.current) {
			textareaRef.current.style.height = 'auto';
			textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
		}
	}, [content, textareaRef]);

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
				startIndex: start,
				endIndex: end,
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

		onContextAction(
			actionType,
			contextMenu.selectedText,
			contextMenu.startIndex,
			contextMenu.endIndex,
			langCode
		);

		setContextMenu(null);
		setSubmenuVisible(false);
	};

	const styles = {
		mainArea: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' as const, height: '100%', minHeight: 0, backgroundColor: editorTheme.background, overflow: 'hidden' },
		topHeader: { height: editorTheme.headerHeight, boxSizing: 'border-box' as const, borderBottom: `1px solid ${editorTheme.border}`, padding: '0 clamp(10px, 2vw, 24px)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, backgroundColor: editorTheme.background, flexShrink: 0 },
		avatarGroup: { display: 'flex', alignItems: 'center', gap: '6px', maxWidth: 'min(88px, 18vw)', overflow: 'hidden' },
		avatarBubble: (bg: string, text: string) => ({ width: '26px', height: '26px', flexShrink: 0, borderRadius: '50%', border: '2px solid #0D1117', backgroundColor: bg, color: text, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' as const, fontSize: '11px', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }),
		scrollView: { flex: 1, minHeight: 0, overflowY: 'auto' as const },
		canvasWrapper: { maxWidth: '800px', width: '100%', boxSizing: 'border-box' as const, marginLeft: 'auto', marginRight: 'auto', padding: '52px 32px 80px', display: 'flex', flexDirection: 'column' as const },
		titleText: { gridArea: '1 / 1', width: '100%', minWidth: 0, padding: 0, border: 0, boxSizing: 'border-box' as const, fontSize: '34px', fontWeight: 700, lineHeight: 1.2, fontFamily: 'inherit', letterSpacing: '-0.5px', whiteSpace: 'pre-wrap' as const, overflowWrap: 'anywhere' as const },
		contextMenu: (x: number, y: number) => ({ position: 'fixed' as const, top: `${y}px`, left: `${x}px`, zIndex: 100, backgroundColor: 'rgba(17, 24, 32, 0.98)', backdropFilter: 'blur(12px)', border: `1px solid ${editorTheme.border}`, borderRadius: '10px', padding: '6px 0', width: '210px', boxShadow: 'rgba(0, 0, 0, 0.4) 0px 16px 48px -8px' }),
		contextItem: { width: '100%', border: 'none', background: 'transparent', padding: '8px 14px', textAlign: 'left' as const, color: editorTheme.text, fontSize: '13px', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' },
		submenu: { position: 'absolute' as const, top: '0', left: '100%', marginLeft: '2px', backgroundColor: 'rgba(17, 24, 32, 0.98)', border: `1px solid ${editorTheme.border}`, borderRadius: '10px', padding: '6px 0', width: '150px', boxShadow: 'rgba(0, 0, 0, 0.4) 0px 16px 48px -8px' },
	};
	const { user: currentUser, avatarImageUrl } = useAuth();
	return (
		<main style={styles.mainArea}>
			<header style={styles.topHeader}>
				<div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, flex: 1, fontSize: '12px', color: editorTheme.muted }}>
					{!isDocumentSidebarVisible && onToggleDocumentSidebar && (
						<button type="button" className="docflow-panel-toggle" style={{ ...panelToggleStyle, flexShrink: 0 }}
							onClick={onToggleDocumentSidebar} aria-label="Show document sidebar" title="Show document sidebar"
							aria-expanded={isDocumentSidebarVisible} aria-controls="docflow-document-sidebar">
							<PanelLeftOpen size={18} />
						</button>
					)}
					<span className="max-[600px]:hidden">Workspace</span>
					<span className="max-[600px]:hidden">/</span>
					<span className="min-w-0 truncate" title={title || 'Untitled'}
						style={{ color: editorTheme.text, fontWeight: 600 }}>{title || 'Untitled'}</span>
				</div>

				<div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
					<div className="max-[480px]:!hidden" style={styles.avatarGroup}>
						{activeUsers.map((user) => {
							const tint = getTintForUser(user.userId);
							const photo = user.userId === currentUser?.id ? avatarImageUrl : null;

							return (
								<div
									key={user.userId}
									style={{ ...styles.avatarBubble(tint.bg, tint.text), overflow: "hidden" }}
								>
									{photo ? (
										<img src={photo} alt="" className="block h-full w-full object-cover" />
									) : (
										user.username.substring(0, 2).toUpperCase()
									)}
								</div>
							);
						})}
					</div>
					{activeUsers.length > 0 && <span style={{ fontSize: '10px', color: editorTheme.muted, fontWeight: 600, whiteSpace: 'nowrap' }}>{activeUsers.length} online</span>}
					{!isAiSidebarVisible && onToggleAiSidebar && (
						<button type="button" className="docflow-panel-toggle" style={{ ...panelToggleStyle, flexShrink: 0 }}
							onClick={onToggleAiSidebar} aria-label="Show AI sidebar" title="Show AI sidebar"
							aria-expanded={isAiSidebarVisible} aria-controls="docflow-ai-sidebar">
							<PanelRightOpen size={18} />
						</button>
					)}
				</div>
			</header>

			<div style={styles.scrollView}>
				<article style={styles.canvasWrapper}>
					<div className="mb-[18px] grid min-w-0 grid-cols-[minmax(0,1fr)]">
						{/* The invisible text gives the title field enough height to wrap. */}
						<div aria-hidden="true" className={titleMirrorClass}>
							{title || 'Untitled Page'}{'\u200b'}
						</div>
						<textarea
							aria-label="Document title"
							rows={1}
							value={title}
							onChange={(e) => setTitle(e.target.value.replace(/[\r\n]+/g, ' '))}
							onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.preventDefault(); }}
							placeholder="Untitled Page"
							readOnly={!canEdit || !isConnected}
							className={titleTextareaClass}
						/>
					</div>

					<div className="mb-7 flex items-center justify-between border-b border-[#2a323d] pb-3.5">
						<div className="flex items-center gap-2 text-[12px] text-[#94a0b2]">
							<span
								role="status"
								aria-live="polite"
								className={saveStatus?.status === 'error' ? 'text-[#ff777c]' : undefined}
							>								{saveStatus?.status === 'error' ? `Not saved: ${saveStatus.message ?? 'Keep a copy of your changes.'}`
								: saveStatus?.status === 'pending' ? 'Changes pending'
									: saveStatus?.status === 'saving' ? 'Saving…'
										: saveStatus?.status === 'saved' ? 'Saved' : 'Loaded'}
							</span><span>•</span><span>Team Workspace</span>
						</div>
						{lockedBy && (
							<div className="flex items-center gap-1.5 rounded-xl border border-[#ff6b6b]/20 bg-[#ff6b6b]/10 px-3 py-1 text-[11px] font-semibold text-[#ff6b6b]">
								<span className="text-[12px]">✍️</span>
								{lockedBy} is typing...
							</div>
						)}
					</div>

					<div className="relative min-h-[400px] w-full">
						{Object.entries(cursorCoords).map(([id, cursor]) => {
							const tint = getTintForUser(id);
							return (
								<div
									key={id}
									className="pointer-events-none absolute z-10 h-5 w-0.5 transition-[top,left] duration-100 ease-linear"
									style={{ top: cursor.y, left: cursor.x, backgroundColor: tint.bg }}
								>
									<div
										className="absolute -top-5 left-0 whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold shadow-[0_2px_4px_rgba(0,0,0,0.2)]"
										style={{ backgroundColor: tint.bg, color: tint.text }}
									>
										{cursor.username}
									</div>
								</div>
							);
						})}

						<textarea
							ref={textareaRef}
							value={content}
							onChange={(e) => {
								onChange(e.target.value);
								sendCursorPosition(e.target.selectionStart, e.target.value);
							}}
							onContextMenu={handleTextAreaContextMenu}
							onSelect={(e) => sendCursorPosition(e.currentTarget.selectionStart, e.currentTarget.value)} // --- NEW: Include text ---
							readOnly={!canEdit || !isConnected || isInlineAiStreaming || !!lockedBy}
							placeholder={isConnected ? 'Start writing...' : 'Connecting to server...'}
							disabled={!isConnected}
							className={`m-0 w-full resize-none whitespace-pre-wrap border-0 bg-transparent p-0 font-[Inter,system-ui,sans-serif] text-[16px] leading-[1.8] text-[#eef1f6] caret-[#8b5cf6] [outline:none] [word-break:break-word] ${isInlineAiStreaming || lockedBy ? 'opacity-70' : 'opacity-100'
								}`}
						/>
					</div>
				</article>
			</div>

			{
				contextMenu?.visible && (
					<div style={styles.contextMenu(contextMenu.x, contextMenu.y)}>
						<div style={{ padding: '6px 14px 4px 14px', fontSize: '9px', fontWeight: 700, color: editorTheme.muted, textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: `1px solid ${editorTheme.border}`, marginBottom: '4px' }}>
							Ask AI Copilot
						</div>
						<button onClick={() => handleActionClick('summarize')} style={styles.contextItem}><span>📝</span> Summarize</button>
						<button onClick={() => handleActionClick('rewrite')} style={styles.contextItem}><span>✍️</span> Correct & Enhance</button>

						<div onMouseEnter={() => setSubmenuVisible(true)} onMouseLeave={() => setSubmenuVisible(false)} style={{ position: 'relative' }}>
							<button style={styles.contextItem}><span>🌐</span> Translate to...<span style={{ marginLeft: 'auto', fontSize: '9px', color: editorTheme.muted }}>▶</span></button>
							{submenuVisible && (
								<div style={styles.submenu}>
									<button onClick={() => handleActionClick('translate', 'EN')} style={styles.contextItem}>🇬🇧 English</button>
									<button onClick={() => handleActionClick('translate', 'FR')} style={styles.contextItem}>🇫🇷 French</button>
									<button onClick={() => handleActionClick('translate', 'AR')} style={styles.contextItem}>🇸🇦 Arabic</button>
								</div>
							)}
						</div>
					</div>
				)
			}
		</main >
	);
};