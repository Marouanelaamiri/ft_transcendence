import React, { useState } from 'react';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';

//render a prompt box for the user to input prompts for the AI assistant
interface PromptBoxProps {
	onSendPrompt: (prompt: string) => void;
	isAiStreaming: boolean;
	isConnected: boolean;
}
export default function PromptBox({
	onSendPrompt,
	isAiStreaming,
	isConnected,
}: PromptBoxProps) {
	const [aiPrompt, setAiPrompt] = useState<string>('');

	const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();

		if (!aiPrompt.trim() || !isConnected || isAiStreaming) {
			return;
		}

		onSendPrompt(aiPrompt);
		setAiPrompt('');
	};
// Determine if the submit button should be disabled based on the current state
	const isSubmitDisabled =
		isAiStreaming ||
		!aiPrompt.trim() ||
		!isConnected;
// Classes for styling the prompt input area and its components
	const promptFooterClass = 'border-t border-[#2a323d] bg-[#0D1117] p-4';
	const promptInputContainerClass = ['flex items-center rounded-[10px] border bg-[#1c222a] px-1.5 py-1', isAiStreaming ? 'border-[#2B3543]' : 'border-[#3B4758]', 'focus-within:ring-2 focus-within:ring-[#8b5cf6]',].join(' ');
	const promptInputClass ='min-w-0 flex-1 border-0 bg-transparent px-2.5 py-2 text-[13px] text-[#eef1f6] [font-family:inherit] [outline:none]';
	const promptSubmitClass = ['flex size-8 shrink-0 items-center justify-center rounded-md border-0 bg-[#8b5cf6] text-[#eef1f6]','cursor-pointer [transition:opacity_0.2s] disabled:cursor-default disabled:opacity-40',].join(' ');
	const promptDisclaimerClass ='mt-3 text-center text-[10px] leading-[1.4] text-[#94a0b2]';
	
	return (
		<div className={promptFooterClass}>
			<form onSubmit={handleSubmit}>
				<div className={promptInputContainerClass}
				>
					<Input
						type="text"
						value={aiPrompt}
						onChange={(e) => setAiPrompt(e.target.value)}
						placeholder="Message AI..."
						className={promptInputClass}
						disabled={isAiStreaming || !isConnected}
					/>
					<Button
						type="submit"
						disabled={isSubmitDisabled}
						className={promptSubmitClass}
						aria-label="Send message"
					>
						<svg
							width="14"
							height="14"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2.5"
							strokeLinecap="round"
							strokeLinejoin="round"
							aria-hidden="true"
						>
							<line x1="12" y1="19" x2="12" y2="5" />
							<polyline points="5 12 12 5 19 12" />
						</svg>
					</Button>
				</div>
			</form>

			<div className={promptDisclaimerClass}>
				AI can make mistakes. Please verify important information.
			</div>
		</div>
	);
}
