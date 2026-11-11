// "Dev mode" look: near-black page with a dot grid, Space Mono everywhere,
// a dot-matrix display face for big words, cyan for actions/braces, yellow JSON keys, amber `~/` + rules.
import {loadFont as loadMono} from '@remotion/google-fonts/SpaceMono';

export const {fontFamily: MONO} = loadMono('normal', {weights: ['400', '700'], subsets: ['latin']});
export const GROTESK = MONO; // one family, like the site
export const ANTON = MONO;

export const C = {
  bg: '#0B0C0E', // page
  panel: '#121417', // cards / sidebar
  panel2: '#1A1D21',
  line: '#2A2F35',
  text: '#ECECEC',
  heading: '#F8F8F8',
  muted: '#8A9097',
  ghost: 'rgba(255,255,255,0.06)', // the huge faded section words
  cyan: '#22D3EE', // buttons, braces, links
  cyanDeep: '#0E7490',
  yellow: '#FACC15', // JSON keys
  amber: '#D89121', // `~/`, vertical rules, `---`
  peach: '#FFDBA3',
  red: '#F87171', // used only for "red marks" in explainers
  // aliases so older components keep compiling
  ink: '#0B0C0E',
  paper: '#ECECEC',
  sun: '#22D3EE',
  leaf: '#FACC15',
};

export const BRAND = {
  name: 'your channel',
  handle: '@yourhandle',
  person: 'Your Name',
  role: 'AI Engineer',
  site: 'example.com',
  gloss: '',
};

// Dot grid used as the page background on every graphic
export const dotGrid = (size = 22, alpha = 0.07) => ({
  backgroundColor: C.bg,
  backgroundImage: `radial-gradient(rgba(255,255,255,${alpha}) 1.2px, transparent 1.3px)`,
  backgroundSize: `${size}px ${size}px`,
});

export type EpId = number | string; // a number for the weekly show, or a named slot like "EVs in Malawi"
export const epTag = (ep: EpId) => (typeof ep === 'number' ? `EP ${String(ep).padStart(2, '0')}` : ep);
export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const easeOut = (k: number) => 1 - Math.pow(1 - Math.min(Math.max(k, 0), 1), 3);
