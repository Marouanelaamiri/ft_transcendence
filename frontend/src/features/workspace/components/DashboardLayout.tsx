import { useState } from 'react';
import Sidebar from './Sidebar';
import DashboardTopbar from './DashboardTopbar';
import { useLocation, useMatch, Outlet } from 'react-router';
import { ChatInboxProvider } from '../../chat/context/ChatInboxContext';
import { NotificationsProvider } from '../../notifications/context/NotificationsContext';

function DashboardContent() {
	const [isSidebarOpen, setIsSidebarOpen] = useState(false);
	const [pageName, setPageName] = useState('');
	const [sectionName, setSectionName] = useState('');

	const { pathname } = useLocation();
	const isEditor = Boolean(useMatch("/workspace/document/:documentId"));

	const isMessagesPage =
		pathname === '/messages' || pathname.startsWith('/messages/');

	const socialPageName = isMessagesPage
		? 'Messages'
		: pathname === '/friends'
			? 'Friends'
			: pathname === '/notifications'
				? 'Notifications'
				: null;
	let defaultPage = 'My Workspaces';

	if (pathname === '/messages') {
		defaultPage = 'Messages';
	} else if (pathname === '/notifications') {
		defaultPage = 'Notifications';
	} else if (pathname === '/account/settings') {
		defaultPage = 'Account Settings';
	}

	return (
		<div
			className={`
          flex h-screen w-full overflow-hidden
          bg-[#0D1117] text-[#F2F3F7] font-[system-ui]
          max-[900px]:flex-col
          max-[900px]:h-auto
          max-[900px]:min-h-dvh
          max-[900px]:overflow-visible
        `}
		>
			<div
				className={`max-[900px]:hidden
          ${isSidebarOpen ? 'max-[900px]:!flex' : ''}`}
			>
				<Sidebar
					title="DocFlow"
					isSidebarOpen={isSidebarOpen}
					onClose={() => setIsSidebarOpen(false)}
				/>
			</div>

			<div
				className="
        flex flex-1 flex-col min-w-0 min-h-0 h-full
        max-[900px]:w-full
        max-[900px]:h-auto
        max-[900px]:flex-none
        max-[900px]:overflow-visible
      "
			>
				<DashboardTopbar
					isSidebarOpen={isSidebarOpen}
					onToggleSidebar={() => setIsSidebarOpen((current) => !current)}
					pageName={socialPageName ?? (pageName || defaultPage)}
					sectionName={socialPageName ? '' : sectionName}
				/>

				<main
					className={`dashboard-content flex-1 min-w-0 min-h-0 bg-[#0D1117] max-[900px]:w-full ${isEditor
							? 'flex overflow-hidden'
							: `p-6 ${isMessagesPage
								? 'overflow-hidden'
								: 'overflow-y-auto overflow-x-hidden'
							} max-[900px]:h-auto max-[900px]:flex-none max-[900px]:px-4 max-[900px]:py-5 max-[900px]:overflow-visible`
						}`}
				>
					<Outlet context={{ setPageName, setSectionName }} />
				</main>
			</div>
		</div>
	);
}

export default function DashboardLayout() {
	return (
		<NotificationsProvider>
			<ChatInboxProvider>
				<DashboardContent />
			</ChatInboxProvider>
		</NotificationsProvider>
	);
}