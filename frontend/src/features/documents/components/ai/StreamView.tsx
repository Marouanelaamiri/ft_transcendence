interface StreamViewProps {
	aiResponse: string;
}
export default function StreamView({
	aiResponse,
}: StreamViewProps) {
	// Classes for styling the AI response area and its components
	const streamContentClass = 'flex min-h-0 flex-1 flex-col overflow-y-auto p-4 [overflow-wrap:anywhere]';
	const responseCardClass ='rounded-xl border border-[#2a323d] bg-[#1c222a] p-4 text-[13px] leading-[1.75] text-[#D5DCE6]';
	const responseTextClass = 'whitespace-pre-wrap font-[Inter,sans-serif]';
	const emptyStateClass = 'mt-16 px-4 text-center';
	const emptyTitleClass = 'mb-2 text-[14px] font-semibold text-[#eef1f6]';
	const emptySubtitleClass = 'text-[12px] leading-[1.5] text-[#94a0b2]';
	
	return (
		<div className={streamContentClass}>
			{aiResponse ? (
				<div className={responseCardClass}>
					<div
						className={responseTextClass}
					>
						{aiResponse}
					</div>
				</div>
			) : (
				<div className={emptyStateClass}>
					<div className={emptyTitleClass}>
						How can I help you today?
					</div>

					<div className={emptySubtitleClass}>
						Ask me something and wait ...
					</div>
				</div>
			)}
		</div>
	);
}
