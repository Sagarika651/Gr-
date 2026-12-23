// IMPORTANT: your phone can't reach "localhost" on your computer.
// Put your computer's local IP here (Windows: `ipconfig`, Mac/Linux: `ifconfig`), e.g. http://192.168.1.5:4000
// After deploying the backend, use its public https URL instead.
// You can also set EXPO_PUBLIC_API_URL in a .env file.
export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.5:4000';

export const SUPPORT_PHONE = '+919000000000';

// "Teal & Tangerine" palette – FreshCart's own look.
// Change these to re-theme the whole app.
export const COLORS = {
  primary: '#0E6E6A',      // deep teal: buttons, ADD, active states
  primaryDark: '#0A4F4C',
  primaryLight: '#E3F2F0',
  accent: '#FF6A3D',       // tangerine: offers, discounts, highlights
  accentDark: '#E0531F',
  accentLight: '#FFEDE5',
  sun: '#FFC24B',          // warm yellow: ratings, tips, cash
  sunLight: '#FFF4DC',
  text: '#18211F',
  muted: '#5F6B69',
  faint: '#98A2A0',
  border: '#EDE6DD',
  bg: '#FAF6F0',           // warm cream background
  white: '#ffffff',
  danger: '#D7263D',
  dangerLight: '#FDE9EC',
};

export const GRADIENTS = {
  header: ['#0A4F4C', '#12827B'],
  success: ['#0E6E6A', '#1AA398'],
  warning: ['#C77700', '#F0A93B'],
  danger: ['#C81E35', '#EF5B6D'],
  deals: ['#FF6A3D', '#FF9B5E'],
};
