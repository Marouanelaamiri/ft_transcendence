/**
 * Notion-Style Pastel Color Mapping Utility
 * Matches the CSS hex-token spectrum in DESIGN.md.
 */

export const pastelTints = [
  { bg: '#ffe8d4', text: '#854e2b' }, // Peach
  { bg: '#fde0ec', text: '#9c3a64' }, // Rose
  { bg: '#d9f3e1', text: '#2a6d41' }, // Mint
  { bg: '#e6e0f5', text: '#5645d4' }, // Lavender
  { bg: '#dcecfa', text: '#2b5985' }, // Sky
];

export const getTintForUser = (userId: string) => {
  if (!userId) return pastelTints[0];
  const hash = userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return pastelTints[hash % pastelTints.length];
};