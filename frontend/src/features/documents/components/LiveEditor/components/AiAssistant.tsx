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
	// State to manage the width of the AI sidebar
	const [sidebarWidth, setSidebarWidth] = useState(320);
	const dragRef = useRef<{ x: number; width: number } | null>(null);
	// Classes for styling the AI sidebar and its components
	const aiSidebarClass = ['relative h-full min-h-0 max-w-[50%] shrink-0 flex-col overflow-hidden','border-l border-[#2a323d] bg-[#0D1117]',isVisible ? 'flex' : 'hidden',].join(' ');
	const resizeHandleClass = ['absolute inset-y-0 left-0 z-[2] w-2.5','cursor-ew-resize touch-none select-none border-0 bg-transparent p-0',].join(' ');
	const aiHeaderClass ='box-border flex h-14 shrink-0 items-center justify-between border-b border-[#2a323d] px-3.5';
	const aiHeaderTitleClass ='flex items-center gap-2 text-[13px] font-semibold text-[#eef1f6]';
	const aiHeaderActionsClass = 'flex items-center gap-2';
	const streamingLabelClass ='text-[10px] font-bold uppercase tracking-[0.5px] text-[#B59AFF]';
	const aiCloseButtonClass ='docflow-panel-toggle inline-flex size-[30px] shrink-0 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 text-[#94a0b2]';

	return (
		<aside
			id="docflow-ai-sidebar"
			aria-label="AI assistant"
			className={aiSidebarClass}
			style={{ width: sidebarWidth }}>

			<button
				type="button"
				aria-label="Resize AI sidebar"
				title="Drag left to widen, right to narrow"
				onPointerDown={(e) => {
					if (!e.isPrimary || e.button !== 0) return;
					dragRef.current = {x: e.clientX,width: e.currentTarget.parentElement?.getBoundingClientRect().width?? sidebarWidth,
					};
					e.currentTarget.setPointerCapture(e.pointerId);
				}}
				onPointerMove={(e) => {
					const start = dragRef.current;
					if (!start || !e.currentTarget.hasPointerCapture(e.pointerId)) return;

					const nextWidth = start.width + start.x - e.clientX;
					setSidebarWidth(Math.max(280, Math.min(560, nextWidth)));
				}}
				onLostPointerCapture={() => {dragRef.current = null;}}
				onKeyDown={(e) => {
					if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
					e.preventDefault();
					const step = e.key === 'ArrowLeft' ? 20 : -20;
					setSidebarWidth(width => Math.max(280, Math.min(560, width + step)));
				}}
				className={resizeHandleClass}
				>
			</button>
			<div className={aiHeaderClass}>
				<div className={aiHeaderTitleClass}>AI Copilot</div>

				<div className={aiHeaderActionsClass}>
					{isAiStreaming && (
						<span className={streamingLabelClass}>Streaming...</span>
					)}
					{onToggle && (
						<button
							type="button"
							className={aiCloseButtonClass}
							onClick={onToggle}
							aria-label="Hide AI sidebar"
							title="Hide AI sidebar"
							aria-expanded={isVisible}
							aria-controls="docflow-ai-sidebar"
						>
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
