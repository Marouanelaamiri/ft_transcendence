import React, { useRef, useState } from 'react';
import { PanelRightClose } from 'lucide-react';
import { editorTheme, panelToggleStyle } from '../../utils/editorTheme';
import PromptBox from '../../ai/PromptBox';
import StreamView from '../../ai/StreamView';

interface AiAssistantProps {
	aiResponse: string;
	isAiStreaming: boolean;
	onSendPrompt: (prompt: string) => void;
	isConnected: boolean;
	isVisible?: boolean;
	onToggle?: () => void;
}

export const AiAssistant: React.FC<AiAssistantProps> = ({
	aiResponse,
	isAiStreaming,
	onSendPrompt,
	isConnected,
	isVisible = true,
	onToggle,


}) => {
	const [sidebarWidth, setSidebarWidth] = useState(320);
	const dragRef = useRef<{ x: number; width: number } | null>(null);
	return (
		<aside

			id="docflow-ai-sidebar"
			aria-label="ai assistant"
			style={{
				position: 'relative',
				width: sidebarWidth,
				maxWidth: '50%',
				height: '100%',
				minHeight: 0,
				borderLeft: `1px solid ${editorTheme.border}`,
				backgroundColor: editorTheme.background,
				display: isVisible ? 'flex' : 'none',
				flexDirection: 'column',
				overflow: 'hidden',
				flexShrink: 0,
			}}
		>
			<button
				type="button"
				aria-label="Resize AI sidebar"
				title="Drag left to widen, right to narrow"
				onPointerDown={(e) => {
					if (!e.isPrimary || e.button !== 0) return;

					dragRef.current = {
						x: e.clientX,
						width: e.currentTarget.parentElement?.getBoundingClientRect().width
							?? sidebarWidth,
					};

					e.currentTarget.setPointerCapture(e.pointerId);
				}}
				onPointerMove={(e) => {
					const start = dragRef.current;
					if (!start || !e.currentTarget.hasPointerCapture(e.pointerId)) return;

					const nextWidth = start.width + start.x - e.clientX;
					setSidebarWidth(Math.max(280, Math.min(560, nextWidth)));
				}}
				onLostPointerCapture={() => {
					dragRef.current = null;
				}}
				onKeyDown={(e) => {
					if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
					e.preventDefault();
					const step = e.key === 'ArrowLeft' ? 20 : -20;
					setSidebarWidth(width => Math.max(280, Math.min(560, width + step)));
				}}
				style={{
					position: 'absolute',
					top: 0,
					bottom: 0,
					left: 0,
					width: 10,
					zIndex: 2,
					padding: 0,
					border: 0,
					background: 'transparent',
					cursor: 'ew-resize',
					touchAction: 'none',
					userSelect: 'none',
				}}
			>
			</button>
			<div
				style={{
					height: editorTheme.headerHeight,
					boxSizing: 'border-box',
					flexShrink: 0,
					padding: '0 14px',
					borderBottom: `1px solid ${editorTheme.border}`,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
				}}
			>
				<div
					style={{
						fontSize: '13px',
						fontWeight: 600,
						color: editorTheme.text,
						display: 'flex',
						alignItems: 'center',
						gap: '8px',
					}}
				>
					AI Copilot
				</div>

				<div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
					{isAiStreaming && (
						<span
							style={{
								fontSize: '10px',
								color: '#B59AFF',
								fontWeight: 'bold',
								textTransform: 'uppercase',
								letterSpacing: '0.5px',
							}}
						>
							Streaming...
						</span>
					)}
					{onToggle && (
						<button type="button" className="docflow-panel-toggle" style={panelToggleStyle}
							onClick={onToggle} aria-label="Hide AI sidebar" title="Hide AI sidebar"
							aria-expanded={isVisible} aria-controls="docflow-ai-sidebar">
							<PanelRightClose size={18} />
						</button>
					)}
				</div>
			</div>

			<StreamView aiResponse={aiResponse} />

			<PromptBox
				onSendPrompt={onSendPrompt}
				isAiStreaming={isAiStreaming}
				isConnected={isConnected}
			/>
		</aside>
	);
};
