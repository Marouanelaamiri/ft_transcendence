import React, { useState } from 'react';

interface SidebarProps {
  title: string;
  username: string;
  isConnected: boolean;
  showCover: boolean;
  setShowCover: React.Dispatch<React.SetStateAction<boolean>>;
  pageIcon: string;
  setPageIcon: React.Dispatch<React.SetStateAction<string>>;
}

export const Sidebar: React.FC<SidebarProps> = ({
  title,
  username,
  isConnected,
  showCover,
  setShowCover,
  pageIcon,
  setPageIcon,
}) => {
  const [favoritesExpanded, setFavoritesExpanded] = useState<boolean>(true);
  const [workspaceExpanded, setWorkspaceExpanded] = useState<boolean>(true);
  const [privateExpanded, setPrivateExpanded] = useState<boolean>(false);

  const styles = {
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
    navGroupContainer: {
      display: 'flex',
      flexDirection: 'column' as const,
      height: '100%',
      overflowY: 'auto' as const,
    },
    navGroup: {
      padding: '12px 10px',
      flex: 1,
      overflowY: 'auto' as const,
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
  };

  return (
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

          {/* Favorites Tree */}
          <div style={{ marginBottom: '16px' }}>
            <div onClick={() => setFavoritesExpanded(!favoritesExpanded)} style={styles.navHeader}>
              <span>⭐ Favorites</span>
              <span style={{ fontSize: '8px' }}>{favoritesExpanded ? '▼' : '▶'}</span>
            </div>
            {favoritesExpanded && (
              <div style={{ paddingLeft: '8px', marginTop: '4px' }}>
                <button style={styles.navItemActive}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                    <span>📄</span>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {title || 'Untitled'}
                    </span>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Workspace Pages */}
          <div style={{ marginBottom: '16px' }}>
            <div onClick={() => setWorkspaceExpanded(!workspaceExpanded)} style={styles.navHeader}>
              <span>📁 Workspace Pages</span>
              <span style={{ fontSize: '8px' }}>{workspaceExpanded ? '▼' : '▶'}</span>
            </div>
            {workspaceExpanded && (
              <div style={{ paddingLeft: '8px', marginTop: '4px' }}>
                <button style={styles.navItemActive}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                    <span>📄</span>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {title || 'Untitled'}
                    </span>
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

          {/* Private Pages */}
          <div style={{ marginBottom: '16px' }}>
            <div onClick={() => setPrivateExpanded(!privateExpanded)} style={styles.navHeader}>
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

          {/* Aesthetics Controls */}
          <div style={{ borderTop: '1px solid #2c2c2c', paddingTop: '12px', marginTop: '12px' }}>
            <div style={{ ...styles.navHeader, cursor: 'default' }}>Workspace Aesthetics</div>
            <button onClick={() => setShowCover((p) => !p)} style={styles.navItem}>
              <span>🖼️</span>
              <span>{showCover ? 'Remove Cover Banner' : 'Add Cover Banner'}</span>
            </button>
            <button onClick={() => setPageIcon((p) => (p === '🚀' ? '📝' : '🚀'))} style={styles.navItem}>
              <span>🔄</span>
              <span>Change Page Icon</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sync Footer */}
      <div style={styles.userFooter}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
          <div style={styles.userBadge}>{username.substring(0, 2).toUpperCase()}</div>
          <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#ffffff',
                textOverflow: 'ellipsis',
                overflow: 'hidden',
                whiteSpace: 'nowrap',
              }}
            >
              {username}
            </span>
            <span style={{ fontSize: '9px', color: '#787671' }}>Architect</span>
          </div>
        </div>
        <span style={styles.connectionPill(isConnected)}>
          <span>{isConnected ? '☁️ Synced' : '⚠️ Offline'}</span>
        </span>
      </div>
    </aside>
  );
};