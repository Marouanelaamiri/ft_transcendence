import { useState } from 'react';

import Sidebar from './Sidebar';
import DashboardTopbar from './DashboardTopbar';

import { useLocation, Outlet, useMatch } from 'react-router';

import { ChatInboxProvider } from '../../chat/context/ChatInboxContext';
import { NotificationsProvider } from '../../notifications/context/NotificationsContext';

function DashboardContent() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [pageName, setPageName] = useState('');
  const [sectionName, setSectionName] = useState('');

  const { pathname } = useLocation();
  const isEditor = Boolean(useMatch('/workspace/document/:documentId'));

  const isMessagesPage =
    pathname === '/messages' || pathname.startsWith('/messages/');

  const isFriendsPage = pathname === '/friends';
  const isNotificationsPage = pathname === '/notifications';

  // Resolve page title
  let defaultPage = 'My Workspaces';

  if (
    pathname === '/account/settings' ||
    pathname.startsWith('/account/settings/')
  ) {
    defaultPage = 'Account Settings';
  }

  const socialPageName = isMessagesPage
    ? 'Messages'
    : isFriendsPage
      ? 'Friends'
      : isNotificationsPage
        ? 'Notifications'
        : null;

  return (
    <div
      className={`
        flex h-screen w-full overflow-hidden
        bg-[#0D1117] text-[#F2F3F7] font-[system-ui]

        max-[900px]:flex-col
        max-[900px]:h-auto
        max-[900px]:min-h-dvh
        max-[900px]:overflow-visible

        dashboard-layout

        ${isSidebarOpen ? 'mobile-sidebar-open' : ''}
      `}
    >
      {/* Main Sidebar */}
      <div
        className={`
          max-[900px]:hidden
          ${isSidebarOpen ? 'max-[900px]:!flex' : ''}
        `}
      >
        <Sidebar
          title="DocFlow"
          isSidebarOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />
      </div>

      {/* Dashboard Content */}
      <div
        className="
          flex flex-1 flex-col min-w-0 min-h-0 h-full

          max-[900px]:w-full
          max-[900px]:h-auto
          max-[900px]:flex-none
          max-[900px]:overflow-visible
        "
      >
        {/* Topbar */}
        <DashboardTopbar
          isSidebarOpen={isSidebarOpen}
          onToggleSidebar={() => setIsSidebarOpen((current) => !current)}
          pageName={socialPageName ?? (pageName || defaultPage)}
          sectionName={socialPageName ? '' : sectionName}
        />

        {/* Page Content */}
        <main
          className={`
            flex-1 min-w-0 min-h-0 p-6
            bg-[#0D1117]

            ${
              isMessagesPage
                ? 'overflow-hidden'
                : 'overflow-y-auto overflow-x-hidden'
            }

            max-[900px]:w-full
            max-[900px]:h-auto
            max-[900px]:flex-none
            max-[900px]:px-4
            max-[900px]:py-5
            max-[900px]:overflow-visible
          `}
        >
          <Outlet
            context={{
              setPageName,
              setSectionName,
            }}
          />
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
