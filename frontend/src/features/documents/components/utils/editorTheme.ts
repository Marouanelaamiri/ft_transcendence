import type { CSSProperties } from 'react';

// Shared colors keep both sidebars and the editor visually consistent.
export const editorTheme = {
  background: '#15191e',
  surface: '#1c222a',
  border: '#2a323d',
  text: '#eef1f6',
  muted: '#94a0b2',
  accent: '#8b5cf6',
  active: '#30274c',
  headerHeight: 56,
} as const;

export const panelToggleStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 30,
  height: 30,
  padding: 0,
  border: 'none',
  borderRadius: 6,
  background: 'transparent',
  color: editorTheme.muted,
  cursor: 'pointer',
  flexShrink: 0,
};
