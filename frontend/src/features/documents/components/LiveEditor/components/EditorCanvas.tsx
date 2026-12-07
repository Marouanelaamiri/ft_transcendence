
import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { PanelLeftOpen, PanelRightOpen } from 'lucide-react';
import type { DocumentSaveStatusPayload, UserPresence, SyncCursorPayload, } from '../../../../../../../shared/types/shared-websocket-types';
import { getCaretCoordinates } from '../../utils/caretCoordinates';
import { API_BASE_URL } from "../../../../workspace/config/api";
import { useAuth } from "../../../../../context/AuthContext";
import defaultAvatar from '../../../../../assets/default-avatar.png';
interface EditorCanvasProps {
	onDismissFailedDraft: () => void;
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
	workspaceName?: string | null;
	onContextAction: (
		actionType: 'summarize' | 'rewrite' | 'translate',
		selectedText: string,
		startIndex: number,
		endIndex: number,
		langCode?: 'EN' | 'FR' | 'AR'
	) => void;
	remoteCursors: Record<string, SyncCursorPayload>;
	sendCursorPosition: (position: number, currentText?: string) => void;
	failedDraft?: string | null;
}
// prop classes
const titleTextClass = ['col-start-1 row-start-1 box-border w-full min-w-0 border-0 p-0', 'text-[34px] font-bold leading-[1.2] tracking-[-0.5px]', 'whitespace-pre-wrap [font-family:inherit] [overflow-wrap:anywhere]',].join(' ');
const titleMirrorClass = `${titleTextClass} invisible`;
const titleTextareaClass = [titleTextClass, 'min-h-0 resize-none overflow-hidden bg-transparent text-[#eef1f6] [outline:none]',].join(' ');
const mainAreaClass = 'flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#0d1117]';
const scrollViewClass = 'min-h-0 flex-1 overflow-y-auto';
const canvasWrapperClass = 'mx-auto box-border flex w-full max-w-[800px] flex-col px-8 pb-20 pt-[52px]';
const topHeaderClass = ['box-border flex h-14 shrink-0 items-center justify-between gap-2', 'border-b border-[#2a323d] bg-[#0d1117] px-[clamp(10px,2vw,24px)]',].join(' ');
const breadcrumbClass = 'flex min-w-0 flex-1 items-center gap-1.5 text-[12px] text-[#94a0b2]';
const documentTitleClass = 'min-w-0 truncate font-semibold text-[#eef1f6]';
const headerRightClass = 'flex shrink-0 items-center gap-2';
const avatarGroupClass = 'flex max-w-[min(88px,18vw)] items-center gap-1.5 overflow-hidden max-[480px]:hidden';
const onlineCountClass = 'whitespace-nowrap text-[10px] font-semibold text-[#94a0b2]';
const avatarBubbleClass = ['flex size-[26px] shrink-0 items-center justify-center overflow-hidden', 'rounded-full border-2 border-[#0d1117] bg-[#ffe8d4] text-[11px] font-bold text-[#854e2b]', 'shadow-[0_1px_3px_rgba(0,0,0,0.2)]',].join(' ');
const menuSurfaceClass = 'rounded-[10px] border border-[#2a323d] bg-[#111820]/[0.98] py-1.5 shadow-[0_16px_48px_-8px_rgba(0,0,0,0.4)]';
const contextItemClass = 'flex w-full cursor-pointer items-center gap-2.5 border-0 bg-transparent px-3.5 py-2 text-left text-[13px] font-medium text-[#eef1f6]';
const submenuClass = 'border-t border-[#2a323d]';
const menuHeadingClass = 'mb-1 border-b border-[#2a323d] px-3.5 pb-1 pt-1.5 text-[9px] font-bold uppercase tracking-[0.5px] text-[#94a0b2]';
const submenuArrowClass = 'ml-auto text-[9px] text-[#94a0b2]';
const panelToggleClass = ['docflow-panel-toggle inline-flex size-[30px] shrink-0 cursor-pointer', 'items-center justify-center rounded-md border-0 bg-transparent p-0 text-[#94a0b2]',].join(' ');
const contextMenuClass = [menuSurfaceClass, 'fixed left-0 top-0 z-[100] w-[210px] backdrop-blur-[12px]', 'max-w-[calc(100vw_-_16px)] max-h-[calc(100dvh_-_16px)] overflow-y-auto',].join(' ');

export const EditorCanvas: React.FC<EditorCanvasProps> = ({
	onDismissFailedDraft,
	saveStatus,
	failedDraft = null,
	isDocumentSidebarVisible = true,
	isAiSidebarVisible = true,
	onToggleDocumentSidebar,
	onToggleAiSidebar,
	canEdit,
	lockedBy,
	title,
	workspaceName,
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
	const [titleDraft, setTitleDraft] = useState(title);
	const [isEditingTitle, setIsEditingTitle] = useState(false);

	useEffect(() => {
		if (!isEditingTitle) setTitleDraft(title);
	}, [title, isEditingTitle]);
	const [contextMenu, setContextMenu] = useState<{
		x: number;
		y: number;
		visible: boolean;
		selectedText: string;
		startIndex: number;
		endIndex: number;
	} | null>(null);

	const [submenuVisible, setSubmenuVisible] = useState<boolean>(false);
	const [cursorCoords, setCursorCoords] = useState<Record<string, { x: number; y: number; username: string }>>({});
	const contextMenuRef = useRef<HTMLDivElement>(null);

	useLayoutEffect(() => {
		if (!contextMenu?.visible) return;

		const menu = contextMenuRef.current;
		if (!menu) return;

		const positionMenu = () => {
			const { width, height } = menu.getBoundingClientRect();
			const edge = 8;

			menu.style.left = `${Math.max(edge, Math.min(contextMenu.x, window.innerWidth - width - edge))}px`;
			menu.style.top = `${Math.max(edge, Math.min(contextMenu.y, window.innerHeight - height - edge))}px`;
		};

		positionMenu();
		window.addEventListener('resize', positionMenu);
		return () => window.removeEventListener('resize', positionMenu);
	}, [contextMenu, submenuVisible]);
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
		const handleGlobalClick = (event: MouseEvent) => {
			if (
				event.target instanceof Node &&
				contextMenuRef.current?.contains(event.target)
			) return;

			if (contextMenu?.visible) {
				setContextMenu(null);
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
			setSubmenuVisible(false);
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

	const handleActionClick = (actionType: 'summarize' | 'rewrite' | 'translate', langCode?: 'EN' | 'FR' | 'AR') => {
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
	const { user: currentUser } = useAuth();
	const avatarBubbles = activeUsers.map((user) => {
		const filename = user.userId === currentUser?.id
			? currentUser?.avatarUrl
			: user.avatarUrl;
		const photo = filename
			? `${API_BASE_URL}/uploads/avatars/${encodeURIComponent(filename)}`
			: defaultAvatar;

		return (
			<div key={user.userId} className={avatarBubbleClass}>
				{photo ? (
					<img
						src={photo}
						alt=""
						className="block h-full w-full object-cover"
						onError={(e) => {
							const img = e.currentTarget;
							if (img.getAttribute('src') !== defaultAvatar) {
								img.src = defaultAvatar;
							}
						}}
					/>
				) : (
					user.username.substring(0, 2).toUpperCase()
				)}
			</div>
		);
	});
	return (
		<main className={mainAreaClass}>
			<header className={topHeaderClass}>
				<div className={breadcrumbClass}>
					{!isDocumentSidebarVisible && onToggleDocumentSidebar && (
						<button type="button" className={panelToggleClass}
							onClick={onToggleDocumentSidebar} aria-label="Show document sidebar" title="Show document sidebar"
							aria-expanded={isDocumentSidebarVisible} aria-controls="docflow-document-sidebar">
							<PanelLeftOpen size={18} />
						</button>
					)}
					<span className="max-w-[40%] truncate max-[600px]:hidden" title={workspaceName ?? undefined}>
						{workspaceName ?? 'Workspace'}
					</span>
					<span className="max-[600px]:hidden">/</span>
					<span className={documentTitleClass} title={title || 'Untitled'}>
						{title || 'Untitled'}
					</span>
				</div>

				<div className={headerRightClass}>
					<div className={avatarGroupClass}>{avatarBubbles}</div>
					{activeUsers.length > 0 && (
						<span className={onlineCountClass}>{activeUsers.length} online</span>
					)}
					{!isAiSidebarVisible && onToggleAiSidebar && (
						<button type="button" className={panelToggleClass}
							onClick={onToggleAiSidebar} aria-label="Show AI sidebar" title="Show AI sidebar"
							aria-expanded={isAiSidebarVisible} aria-controls="docflow-ai-sidebar">
							<PanelRightOpen size={18} />
						</button>
					)}
				</div>
			</header>

			<div className={scrollViewClass}>
				<article className={canvasWrapperClass}>
					<div className="mb-[18px] grid min-w-0 grid-cols-[minmax(0,1fr)]">
						<div aria-hidden="true" className={titleMirrorClass}>
							{titleDraft || 'Untitled'}{'\u200b'}
						</div>
						<textarea
							aria-label="Document title"
							rows={1}
							value={titleDraft}
							onFocus={() => setIsEditingTitle(true)}
							onChange={(e) =>
								setTitleDraft(e.target.value.replace(/[\r\n]+/g, ' '))
							}
							onBlur={() => {
								const nextTitle = titleDraft.trim();
								setIsEditingTitle(false);

								if (canEdit && isConnected && nextTitle !== title) {
									setTitle(nextTitle);
								}
							}}
							onKeyDown={(e) => {
								if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
									e.preventDefault();
									e.currentTarget.blur();
								}
							}}
							placeholder="Untitled"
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
					{failedDraft !== null && (
						<div className="mb-4 rounded border border-[#ff777c] p-3">
							<label className="block">
								Unsaved draft. Copy it before refreshing.
								<textarea
									readOnly
									value={failedDraft}
									rows={4}
									className="mt-2 block w-full rounded bg-[#0D1117] p-2"
								/>
							</label>

							<button
								type="button"
								className="mt-2 text-sm text-violet-300 underline hover:text-violet-200"
								onClick={onDismissFailedDraft}
							>
								Dismiss draft
							</button>
						</div>
					)}
					<div className="relative min-h-[400px] w-full">
						{Object.entries(cursorCoords).map(([id, cursor]) => (
							<div
								key={id}
								className="pointer-events-none absolute z-10 h-5 w-0.5 bg-[#ffe8d4]"
								style={{ top: cursor.y, left: cursor.x }}
							>
								<div className="absolute -top-5 left-0 whitespace-nowrap rounded bg-[#ffe8d4] px-1.5 py-0.5 text-[10px] font-bold text-[#854e2b] shadow-[0_2px_4px_rgba(0,0,0,0.2)]">
									{cursor.username}
								</div>
							</div>
						))}
						<textarea
							ref={textareaRef}
							value={content}
							onChange={(e) => {
								onChange(e.target.value);
								sendCursorPosition(e.target.selectionStart, e.target.value);
							}}
							onContextMenu={handleTextAreaContextMenu}
							onSelect={(e) => sendCursorPosition(e.currentTarget.selectionStart, e.currentTarget.value)}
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
					<div ref={contextMenuRef} className={contextMenuClass}>
						<div className={menuHeadingClass}>
							Ask AI Copilot
						</div>
						<button onClick={() => handleActionClick('summarize')} className={contextItemClass}>
							<span>📝</span> Summarize
						</button>
						<button onClick={() => handleActionClick('rewrite')} className={contextItemClass}>
							<span>✍️</span> Correct Grammar
						</button>

						<div>
							<button
								type="button"
								className={contextItemClass}
								aria-expanded={submenuVisible}
								onClick={() => setSubmenuVisible(open => !open)}
							>
								<span aria-hidden="true">🌐</span> Translate to...
								<span className={submenuArrowClass} aria-hidden="true">
									{submenuVisible ? '▾' : '▸'}
								</span>
							</button>
							{submenuVisible && (
								<div className={submenuClass}>
									<button onClick={() => handleActionClick('translate', 'EN')} className={contextItemClass}>🇬🇧 English</button>
									<button onClick={() => handleActionClick('translate', 'FR')} className={contextItemClass}>🇫🇷 French</button>
									<button onClick={() => handleActionClick('translate', 'AR')} className={contextItemClass}>🇸🇦 Arabic</button>
								</div>
							)}
						</div>
					</div>
				)
			}
		</main >
	);
};