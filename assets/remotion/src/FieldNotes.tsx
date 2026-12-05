import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {slide} from '@remotion/transitions/slide';
import {wipe} from '@remotion/transitions/wipe';
import {evolvePath} from '@remotion/paths';
import {Box as RBox, Circle as RCircle, Underline as RUnderline} from '@remotion/rough-notation';
import {loadFont as loadSans} from '@remotion/google-fonts/Inter';
import {loadFont as loadPlexMono} from '@remotion/google-fonts/IBMPlexMono';
import SHOTS from './shots.json';
import LOGOS from './logos.json';
import WORDS from './words.json';
import VIDEO from './video.json';

// Field-notes engine (default skin). Built for the agent-drift shorts (5 Dec 2026); see references/07-field-notes-motion.md.
// Process: lock the visual direction, storyboard scene by scene, render SILENT stills and inspect, then add sound last.
// Field-notes skin (paper / ink / one accent / warn; Inter + Plex Mono for records only).
// Motion vocabulary: connectors draw (evolvePath), records travel, the ledger appends, the lock stamps,
// the scanner sweeps, code types in, rough-notation marks the one word that matters. One moving focus at a time.
// Every reveal is keyed to a spoken word (times are voice seconds from words.json).

const {fontFamily: SANS} = loadSans('normal', {weights: ['400', '500', '600', '700'], subsets: ['latin']});
const {fontFamily: MONO} = loadPlexMono('normal', {weights: ['400', '500'], subsets: ['latin']});

export const FPS = 30;
const P = {paper: '#F6F3EC', card: '#FFFFFF', ink: '#173E34', text: '#22302A', muted: '#66716B', rule: '#D9D3C6', accent: '#B9D58E', accentInk: '#3E6B2E', warn: '#9D4B37'};
const PILL: Record<string, [string, string]> = {cyan: [P.ink, '#fff'], yellow: [P.accent, P.ink], amber: [P.warn, '#fff'], green: [P.accentInk, '#fff']};

// ---------- types ----------
type CamK = [number, number, number, number];
type Hl = {i: number; at: number; wide?: [number, number]};
type Shot = {kind: 'shot'; from: number; to: number; img: string; domain: string; label: string; cam: CamK[]; hl?: Hl[]};
type Scene = Shot | {kind: 'arch' | 'steps' | 'cta' | 'code' | 'chart' | 'ledger' | 'alert'; from: number; to: number; cfg?: string};
type StepSet = {kicker: string; title: string; note?: string; noteAt?: number; rows: {at: number; text: string}[]};
type Part = {n: number; a: number; b: number; title: string};
type Chapter = {at: number; gap: number; kicker: string; title: string; part: number};
type Video = {
  total: number; brand: {handle: string; site: string; name?: string}; keywords: string[]; subtitles: {bottom: number; fontSize: number; maxChars: number};
  scenes: Scene[]; parts?: Part[]; cardSec?: number; teaseSec?: number; chapters?: Chapter[]; segments?: string[];
  stamps: {logo: string; at: number; to: number; x: number; y: number; w: number; note?: string}[];
  gloss: {at: number; to: number; word: string; def: string; full?: boolean; kicker?: string}[];
  arch: {steps?: [number, string, string][]; hot?: [number, number][]; firstAppear?: number[]; ledgerNode?: number;
    nodes: {icon: string; title: string; subs: [number, string][]; unknownUntil?: number; unknownSub?: string; h?: number}[];
    packets: {a: number; b: number; s: number; e: number; label: string; color: string}[];
    badges?: {node: number; from: number; to: number; text: string; tone?: string}[];
    ledger?: {at: number; id: string; text: string}[]; lockAt?: number; bounce?: {s: number; hit: number; e: number; label: string; a?: number; b?: number};
    sweeps?: [number, number][]; rain?: [number, number]; spark?: {flatFrom: number; flatTo: number; driftFrom: number; driftTo: number; until: number; label?: string; band?: string; xLabels?: string[]}};
  stepsSets: Record<string, StepSet & {marks?: boolean; gemLast?: boolean}>;
  code: Record<string, any>; chart: any; ledger: any; alert: any;
  cta: {kicker: string; big: string; line: string; chain: string[]};
  cover?: {until: number; kicker: string; lines: string[]; img: string; caption: string; question: string};
  chings?: {at: number; text: string}[]; buzzes?: {at: number; text: string}[];
};
const V0 = VIDEO as unknown as Video;
// one part covering the whole video unless video.json splits it
const V: Video & {parts: Part[]; cardSec: number; teaseSec: number; chapters: Chapter[]; segments: string[]} = {
  ...V0, parts: V0.parts ?? [{n: 1, a: 0, b: V0.total, title: ''}], cardSec: V0.cardSec ?? 1.5, teaseSec: V0.teaseSec ?? 1.2,
  chapters: V0.chapters ?? [], segments: V0.segments ?? []};
type Rect = {x: number; y: number; w: number; h: number};
const SH = SHOTS as unknown as Record<string, {w: number; h: number; targets?: {text: string; rects: Rect[]}[]}>;
const LG = LOGOS as unknown as Record<string, [number, number]>;

// ---------- timing helpers (30 fps: entrances 10-17 frames, exits 5-10) ----------
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const EO = Easing.bezier(0.16, 1, 0.3, 1); // ease-out, clear endpoint, no overshoot
const EIO = Easing.bezier(0.65, 0, 0.35, 1);
const k01 = (t: number, at: number, d = 0.4) => interpolate(t, [at, at + d], [0, 1], {...clamp, easing: EO});
const kIO = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], {...clamp, easing: EIO});
const pick = <T,>(list: [number, ...unknown[]][], t: number): T => (list.find((x) => t < x[0]) ?? list[list.length - 1]) as unknown as T;
const useT = (t0: number) => t0 + useCurrentFrame() / FPS;

// **bold ink** ==warn== ++accent ink++ ^^marker^^
const Rich: React.FC<{text: string}> = ({text}) => (
  <>
    {text.split(/(\*\*[^*]+\*\*|==[^=]+==|\+\+[^+]+\+\+|\^\^[^^]+\^\^)/g).filter(Boolean).map((p, i) => {
      if (p.startsWith('**')) return <b key={i} style={{color: P.ink, fontWeight: 700}}>{p.slice(2, -2)}</b>;
      if (p.startsWith('==')) return <b key={i} style={{color: P.warn, fontWeight: 700}}>{p.slice(2, -2)}</b>;
      if (p.startsWith('++')) return <b key={i} style={{color: P.accentInk, fontWeight: 700}}>{p.slice(2, -2)}</b>;
      if (p.startsWith('^^')) return <span key={i} style={{background: `linear-gradient(transparent 52%, ${P.accent} 52%)`, padding: '0 4px'}}>{p.slice(2, -2)}</span>;
      return <React.Fragment key={i}>{p}</React.Fragment>;
    })}
  </>
);
const Kicker: React.FC<{text: string; color?: string}> = ({text, color = P.muted}) => (
  <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 25, letterSpacing: 3, textTransform: 'uppercase', color}}>{text}</div>
);
// heading: words rise in with a 3-frame stagger (order matters when reading)
const Heading: React.FC<{kicker: string; title: string; t: number; from: number}> = ({kicker, title, t, from}) => (
  <div style={{position: 'absolute', left: 72, right: 72, top: 150}}>
    <div style={{opacity: k01(t, from, 0.33)}}><Kicker text={kicker} /></div>
    <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 66, lineHeight: 1.1, letterSpacing: -1.5, color: P.ink, marginTop: 14}}>
      {title.split(' ').map((w, i) => {
        const k = k01(t, from + 0.08 + i * 0.1, 0.42);
        return <span key={i} style={{display: 'inline-block', marginRight: 18, opacity: k, translate: `0 ${(1 - k) * 18}px`}}>{w}</span>;
      })}
    </div>
  </div>
);
const Card: React.FC<{style?: React.CSSProperties; children: React.ReactNode}> = ({style, children}) => (
  <div style={{position: 'absolute', background: P.card, borderRadius: 14, boxShadow: '0 2px 0 rgba(23,62,52,0.06), 0 14px 36px rgba(23,62,52,0.10)', ...style}}>{children}</div>
);

// ---------- evidence (unchanged premise: context -> exact line -> interpretation; straight cuts) ----------
const FOCUS_Y = 780;
const camAt = (cam: CamK[], t: number) => {
  if (cam.length === 1 || t <= cam[0][0]) return cam[0];
  for (let i = 0; i < cam.length - 1; i++) {
    const a = cam[i], b = cam[i + 1];
    if (t < b[0]) {
      const k = kIO(t, a[0], b[0]);
      return [t, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k] as CamK;
    }
  }
  return cam[cam.length - 1];
};
const ShotView: React.FC<{s: Shot; t0: number}> = ({s, t0}) => {
  const t = useT(t0);
  const meta = SH[s.img];
  const W = meta.w, H = meta.h;
  const [, fx, fy, zoom] = camAt(s.cam, t);
  const sc = Math.max(1080 / W, 1920 / H) * zoom;
  const ox = Math.min(0, Math.max(1080 - W * sc, 540 - fx * sc));
  const oy = Math.min(300, Math.max(Math.min(1920 - H * sc, 300), FOCUS_Y - fy * sc));
  return (
    <AbsoluteFill style={{background: P.paper}}>
      <Img src={staticFile(`shots/${s.img}.png`)} style={{position: 'absolute', left: ox, top: oy, width: W * sc, height: H * sc, maxWidth: 'none'}} />
      {(s.hl ?? []).map((h, hi) => {
        const tg = (meta.targets ?? [])[h.i];
        const kh = interpolate(t, [h.at, h.at + 0.5], [0, 1], clamp);
        if (!tg || kh <= 0) return null;
        return tg.rects.map((r, ri) => {
          const kk = EO(Math.min(Math.max(kh * tg.rects.length - ri, 0), 1));
          return <div key={`${hi}-${ri}`} style={{position: 'absolute', left: ox + (r.x - 6) * sc, top: oy + (r.y + r.h * 0.12) * sc, width: (r.w + 12) * sc * kk, height: r.h * 0.84 * sc, background: P.accent, mixBlendMode: 'multiply', opacity: 0.85}} />;
        });
      })}
      <AbsoluteFill style={{background: `linear-gradient(rgba(246,243,236,0) 62%, rgba(246,243,236,0.85) 74%, ${P.paper} 84%)`}} />
      <div style={{position: 'absolute', left: 48, right: 48, top: 140, display: 'flex'}}>
        <div style={{background: P.card, borderRadius: 10, padding: '14px 22px', boxShadow: '0 10px 30px rgba(23,62,52,0.12)', borderLeft: `6px solid ${P.ink}`, maxWidth: 900}}>
          <div style={{fontFamily: MONO, fontSize: 23, color: P.muted}}>{s.domain}</div>
          <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 34, lineHeight: 1.2, color: P.ink, marginTop: 2}}>{s.label}</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- behaviour line (shared by the diagram panel and the drift chart) ----------
// x: 0..1 across time, y: 0..1 (0.5 = what you intended). Flat early, then wanders out of the band.
const BAND: [number, number] = [0.36, 0.64];
const behaviour = (x: number) => {
  const late = Math.max(0, x - 0.38);
  const n = 0.6 * Math.sin(19 * x) + 0.4 * Math.sin(47 * x + 1.3);
  return 0.5 + n * (0.05 + 0.55 * late) + 0.7 * Math.pow(late, 1.4);
};
const FIRST_EXIT = (() => {
  for (let x = 0; x <= 1; x += 0.002) { const y = behaviour(x); if (y > BAND[1] || y < BAND[0]) return x; }
  return 1;
})();
const linePath = (x0: number, x1: number, w: number, h: number) => {
  const pts: string[] = [];
  const steps = Math.max(2, Math.round((x1 - x0) * 240));
  for (let i = 0; i <= steps; i++) {
    const x = x0 + ((x1 - x0) * i) / steps;
    pts.push(`${i ? 'L' : 'M'} ${(x * w).toFixed(1)} ${((1 - Math.min(Math.max(behaviour(x), 0.02), 0.98)) * h).toFixed(1)}`);
  }
  return pts.join(' ');
};
const BehaviourChart: React.FC<{w: number; h: number; prog: number; pin?: number; pinLabel?: string; xLabels: string[]; band: string; big?: boolean}> = ({w, h, prog, pin = 0, pinLabel, xLabels, band, big}) => {
  const fs = big ? 26 : 22;
  const exitX = FIRST_EXIT * w, exitY = (1 - behaviour(FIRST_EXIT)) * h;
  return (
    <svg width={w} height={h + 50} style={{overflow: 'visible', display: 'block'}}>
      <rect x={0} y={(1 - BAND[1]) * h} width={w} height={(BAND[1] - BAND[0]) * h} fill={P.accent} opacity={0.35} />
      <text x={12} y={(1 - BAND[1]) * h + fs + 6} fontFamily={MONO} fontSize={fs} fill={P.accentInk}>{band}</text>
      <line x1={0} x2={w} y1={h} y2={h} stroke={P.rule} strokeWidth={2} />
      <text x={0} y={h + fs + 14} fontFamily={MONO} fontSize={fs} fill={P.muted}>{xLabels[0]}</text>
      <text x={w} y={h + fs + 14} textAnchor="end" fontFamily={MONO} fontSize={fs} fill={P.muted}>{xLabels[1]}</text>
      {prog > 0 && <path d={linePath(0, Math.min(prog, FIRST_EXIT), w, h)} fill="none" stroke={P.ink} strokeWidth={big ? 5 : 4} strokeLinejoin="round" strokeLinecap="round" />}
      {prog > FIRST_EXIT && <path d={linePath(FIRST_EXIT, prog, w, h)} fill="none" stroke={P.warn} strokeWidth={big ? 5 : 4} strokeLinejoin="round" strokeLinecap="round" />}
      {prog > 0 && <circle cx={prog * w} cy={(1 - Math.min(Math.max(behaviour(prog), 0.02), 0.98)) * h} r={big ? 9 : 7} fill={prog > FIRST_EXIT ? P.warn : P.ink} />}
      {pin > 0 && (
        <g opacity={pin} transform={`translate(${exitX} ${exitY - 14 * (1 - pin)})`}>
          <circle r={16} fill="none" stroke={P.accentInk} strokeWidth={4} />
          <line x1={0} y1={-16} x2={0} y2={-70} stroke={P.accentInk} strokeWidth={3} />
          <rect x={-8} y={-128} width={pinLabel ? pinLabel.length * 15 + 40 : 0} height={58} rx={8} fill={P.accentInk} />
          <text x={12} y={-90} fontFamily={SANS} fontWeight={700} fontSize={28} fill="#fff">{pinLabel}</text>
        </g>
      )}
    </svg>
  );
};

// ---------- the diagram: one evolving system ----------
// node boxes top to bottom; the ledger node (default: 3rd) is taller so its event rows fit
const LEDGER_NODE = V.arch?.ledgerNode ?? 2;
const NL = (() => {
  const out: {y: number; h: number}[] = [];
  let y = 300;
  (V.arch?.nodes ?? []).forEach((n, i) => { const h = n.h ?? (i === LEDGER_NODE && V.arch?.ledger ? 318 : 130); out.push({y, h}); y += h + 56; });
  return out;
})();
const PX = 812; // the lane records travel along
const mid = (i: number) => NL[i].y + NL[i].h / 2;
const Glyph: React.FC<{spec: string}> = ({spec}) =>
  spec.startsWith('logo:') ? (
    <Img src={staticFile(`logos/${spec.slice(5)}.png`)} style={{maxWidth: 76, maxHeight: 76, objectFit: 'contain'}} />
  ) : spec === 'phone' ? (
    <svg width={46} height={72} viewBox="0 0 70 110"><rect x={5} y={5} width={60} height={100} rx={12} fill="none" stroke={P.ink} strokeWidth={6} /><rect x={26} y={90} width={18} height={5} rx={2.5} fill={P.ink} /></svg>
  ) : (
    <span style={{fontFamily: SANS, fontWeight: 700, fontSize: 46, color: P.ink, lineHeight: 1}}>{spec.replace(/^glyph:/, '')}</span>
  );
const Padlock: React.FC<{k: number}> = ({k}) => (
  // stamps once: lands from 1.3x with a short settle, no bounce
  <svg width={64} height={76} viewBox="0 0 64 76" style={{scale: `${1 + 0.3 * (1 - k)}`, opacity: Math.min(1, k * 2)}}>
    <path d="M16 34 V22 a16 16 0 0 1 32 0 V34" fill="none" stroke={P.ink} strokeWidth={7} strokeLinecap="round" />
    <rect x={6} y={32} width={52} height={40} rx={8} fill={P.ink} />
    <circle cx={32} cy={50} r={6} fill={P.accent} />
  </svg>
);
const Connector: React.FC<{i: number; t: number; at: number; active: boolean; dashed: boolean}> = ({i, t, at, active, dashed}) => {
  const y0 = NL[i].y + NL[i].h, y1 = NL[i + 1].y;
  const d = `M ${PX} ${y0} L ${PX} ${y1 - 2}`;
  const draw = kIO(t, at, at + 0.5);
  if (draw <= 0) return null;
  const ev = evolvePath(draw, d);
  const head = k01(t, at + 0.45, 0.25);
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
      <path d={d} fill="none" stroke={active ? P.ink : dashed ? P.rule : P.muted} strokeWidth={active ? 4 : 3}
        {...(draw < 1 ? ev : active ? {strokeDasharray: '10 8', strokeDashoffset: -t * 60} : dashed ? {strokeDasharray: '6 8'} : {})} />
      <path d={`M ${PX - 11} ${y1 - 14} L ${PX} ${y1 - 1} L ${PX + 11} ${y1 - 14}`} fill="none" stroke={active ? P.ink : dashed ? P.rule : P.muted} strokeWidth={active ? 4 : 3} strokeLinecap="round" strokeLinejoin="round" opacity={head} />
    </svg>
  );
};
const Arch: React.FC<{t0: number; from: number}> = ({t0, from}) => {
  const t = useT(t0);
  const A = V.arch;
  const steps = A.steps ?? [[1e9, '', '']];
  const [, kick, title] = pick<[number, string, string]>(steps, t);
  const [, hot] = pick<[number, number]>(A.hot ?? [[1e9, -1]], t);
  const firstScene = from === V.scenes.find((s) => s.kind === 'arch')!.from;
  const FA = A.firstAppear ?? A.nodes.map((_, i) => from + 0.1 + i * 0.2);
  const appear = (i: number) => (firstScene || FA[i] > from ? FA[i] : -1);
  const LN = LEDGER_NODE;
  const visible = (i: number) => t >= appear(i);
  const locked = A.lockAt !== undefined && t >= A.lockAt;
  const lockK = A.lockAt !== undefined ? k01(t, A.lockAt, 0.4) : 0;
  const rows = (A.ledger ?? []).filter((r) => t >= r.at);
  const activePk = A.packets.find((p) => t >= p.s && t <= p.e);
  const B = A.bounce;
  const bouncing = !!B && t >= B.s && t <= B.e + 0.4;
  const sweep = (A.sweeps ?? []).find(([a, b]) => t >= a && t < b);
  const raining = !!A.rain && t >= A.rain[0] && t < A.rain[1];
  const sp = A.spark;
  return (
    <AbsoluteFill style={{background: P.paper}}>
      {kick && <Heading key={kick} kicker={kick} title={title} t={t} from={stepStart(t, from)} />}
      {A.nodes.slice(1).map((_, i) => visible(i + 1) && (
        <Connector key={i} i={i} t={t} at={appear(i + 1) + 0.1} dashed={!!A.nodes[i + 1].unknownUntil && t < A.nodes[i + 1].unknownUntil!}
          active={(!!activePk && Math.min(activePk.a, activePk.b) === i) || (bouncing && i === Math.min(B!.a ?? 1, B!.b ?? LN)) || ((!!sweep || raining) && i === LN)} />
      ))}
      {A.nodes.map((n, i) => {
        if (!visible(i)) return null;
        const k = firstScene || FA[i] > from ? k01(t, appear(i), 0.45) : 1;
        const isHot = hot === i;
        const unknown = n.unknownUntil !== undefined && t < n.unknownUntil;
        const sub = unknown ? n.unknownSub ?? '' : ([...n.subs].reverse().find(([at]) => t >= at) ?? n.subs[0])[1];
        const badge = (A.badges ?? []).find((b) => b.node === i && t > b.from && t < b.to);
        const L = NL[i];
        return (
          <div key={i} style={{position: 'absolute', left: 72, top: L.y, width: 936, height: L.h, boxSizing: 'border-box', borderRadius: 14,
            background: unknown ? 'rgba(255,255,255,0.35)' : P.card, border: `${isHot ? 3 : 2}px ${unknown ? 'dashed' : 'solid'} ${isHot ? P.ink : P.rule}`,
            boxShadow: unknown ? 'none' : isHot ? '0 14px 36px rgba(23,62,52,0.14)' : '0 4px 14px rgba(23,62,52,0.06)', opacity: k, translate: `0 ${(1 - k) * 16}px`}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 26, height: Math.min(L.h, 132), padding: '0 30px 0 24px'}}>
              <div style={{width: 92, height: 92, borderRadius: 10, background: unknown ? 'transparent' : P.paper, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
                {unknown ? <span style={{fontFamily: MONO, fontSize: 38, color: P.muted}}>{String(i + 1).padStart(2, '0')}</span> : <Glyph spec={n.icon} />}
              </div>
              <div style={{flex: 1}}>
                <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 44, color: unknown ? P.muted : P.ink}}>{unknown ? 'Coming up' : n.title}</div>
                <div style={{fontFamily: SANS, fontSize: 29, color: P.muted, marginTop: 2}}>{sub}</div>
              </div>
              {i === LN && locked && <Padlock k={lockK} />}
              {badge && !(i === LN && locked) && (
                <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 24, color: badge.tone === 'warn' ? '#fff' : P.ink, background: badge.tone === 'warn' ? P.warn : P.accent, padding: '6px 14px', borderRadius: 6, opacity: k01(t, badge.from, 0.3)}}>{badge.text}</div>
              )}
            </div>
            {i === LN && !!A.ledger && !unknown && (
              // the trail: a real list of events, one row per step, typed in as it lands
              <div style={{position: 'absolute', left: 24, right: 24, top: 128, bottom: 20, borderTop: `2px solid ${P.rule}`, paddingTop: 10, overflow: 'hidden'}}>
                {rows.length === 0 && <div style={{fontFamily: MONO, fontSize: 25, color: P.rule, marginTop: 10}}>no events yet</div>}
                {rows.map((r, j) => {
                  const kr = k01(t, r.at, 0.33);
                  const chars = Math.floor(interpolate(t, [r.at, r.at + 0.6], [0, r.text.length], clamp));
                  return (
                    <div key={j} style={{display: 'flex', gap: 18, alignItems: 'baseline', fontFamily: MONO, fontSize: 27, lineHeight: '36px', color: P.text, opacity: kr, translate: `${(1 - kr) * -10}px 0`}}>
                      <span style={{color: P.muted, width: 42}}>{String(j + 1).padStart(2, '0')}</span>
                      <span style={{background: P.accent, color: P.ink, padding: '0 8px', borderRadius: 4}}>{r.id}</span>
                      <span>{r.text.slice(0, chars)}</span>
                    </div>
                  );
                })}
                {locked && <div style={{position: 'absolute', inset: 0, background: `repeating-linear-gradient(135deg, rgba(23,62,52,0.045) 0 10px, transparent 10px 20px)`, opacity: lockK}} />}
                {sweep && (() => {
                  const [a, b] = sweep;
                  const ph = ((t - a) % 1.4) / 1.4;
                  return <div style={{position: 'absolute', left: 0, right: 0, top: `${-20 + ph * 120}%`, height: 34, background: `linear-gradient(transparent, ${P.accent}, transparent)`, opacity: 0.75 * Math.min(1, (t - a) / 0.2, (b - t) / 0.2)}} />;
                })()}
              </div>
            )}
          </div>
        );
      })}
      {/* part 1 only: how the agent behaves, Day 1 vs six months */}
      {sp && t < sp.until + 0.05 && firstScene && (
        <div style={{position: 'absolute', left: 72, top: 690, width: 936, opacity: k01(t, sp.flatFrom - 0.3, 0.4), translate: `0 ${(1 - k01(t, sp.flatFrom - 0.3, 0.4)) * 16}px`}}>
          <Kicker text={sp.label ?? 'How it behaves'} />
          <div style={{marginTop: 22}}>
            <BehaviourChart w={936} h={300} xLabels={sp.xLabels ?? ['Day 1', 'later']} band={sp.band ?? 'what you built it to do'}
              prog={t < sp.driftFrom ? interpolate(t, [sp.flatFrom, sp.flatTo], [0, 0.36], clamp) : interpolate(t, [sp.driftFrom, sp.driftTo], [0.36, 1], {...clamp, easing: EIO})} />
          </div>
        </div>
      )}
      {A.packets.map((pk, pi) => {
        if (t < pk.s || t > pk.e + 0.6) return null;
        const p = kIO(t, pk.s, pk.e);
        const y = mid(pk.a) + (mid(pk.b) - mid(pk.a)) * p;
        const o = interpolate(t, [pk.s, pk.s + 0.15, pk.e + 0.3, pk.e + 0.6], [0, 1, 1, 0], clamp);
        const [bg, fg] = PILL[pk.color] ?? PILL.cyan;
        return <Record key={pi} y={y} o={o} bg={bg} fg={fg} label={pk.label} />;
      })}
      {bouncing && B && (() => {
        // the edit attempt: travels to the trail, stops at the lock, shakes once, returns red
        const ia = B.a ?? 1, ib = B.b ?? LN;
        const yA = mid(ia), yStop = ib > ia ? NL[ib].y - 6 : NL[ib].y + NL[ib].h + 6;
        const y = t < B.hit ? yA + (yStop - yA) * kIO(t, B.s, B.hit) : yStop + (yA - yStop) * kIO(t, B.hit + 0.35, B.e);
        const shake = t >= B.hit && t < B.hit + 0.35 ? Math.sin((t - B.hit) * 60) * 10 * (1 - (t - B.hit) / 0.35) : 0;
        const red = t >= B.hit;
        const o = interpolate(t, [B.s, B.s + 0.15, B.e + 0.1, B.e + 0.4], [0, 1, 1, 0], clamp);
        return <Record y={y} x={PX + shake} o={o} bg={red ? P.warn : P.ink} fg="#fff" label={red ? `${B.label.replace('?', '')} ✗ blocked` : B.label} />;
      })()}
      {A.rain && NL[LN + 1] && t >= A.rain[0] && t < A.rain[1] + 0.6 && (
        // thousands of spans: a steady stream of records into the scanner
        <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
          {Array.from({length: 26}).map((_, j) => {
            const period = 0.9, off = (j * 0.37) % period;
            const ph = ((t - A.rain![0] + off) % period) / period;
            const live = t < A.rain![1];
            const x = 160 + ((j * 211) % 760);
            const y = NL[LN].y + NL[LN].h + 4 + ph * (NL[LN + 1].y - NL[LN].y - NL[LN].h - 14);
            return live ? <rect key={j} x={x} y={y} width={44} height={12} rx={6} fill={j % 7 === 3 ? P.warn : P.ink} opacity={0.75 * Math.sin(Math.PI * ph)} /> : null;
          })}
        </svg>
      )}
    </AbsoluteFill>
  );
};
const stepStart = (t: number, from: number) => {
  const st = [...(V.arch.steps ?? [])].reverse().find(([a]) => a <= t);
  return Math.max(from, st ? st[0] : from);
};
const Record: React.FC<{y: number; x?: number; o: number; bg: string; fg: string; label: string}> = ({y, x = PX, o, bg, fg, label}) => (
  <div style={{position: 'absolute', left: x, top: y, translate: '-50% -50%', display: 'flex', alignItems: 'center', gap: 12, opacity: o}}>
    <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 27, color: fg, background: bg, padding: '10px 20px', borderRadius: 8, whiteSpace: 'nowrap', boxShadow: '0 8px 22px rgba(23,62,52,0.22)'}}>{label}</div>
  </div>
);

// ---------- code: a rule set in stone vs an agent that improvises ----------
const Typed: React.FC<{t: number; at: number; text: string; cps?: number; caret?: boolean}> = ({t, at, text, cps = 34, caret}) => {
  const n = Math.floor(Math.max(0, (t - at) * cps));
  const done = n >= text.length;
  return <>{text.slice(0, n)}{caret && t >= at && !done && <span style={{background: P.ink, color: P.ink}}>_</span>}</>;
};
// code card typing in; optional `lanes` compare the same input run several times (code repeats, an agent varies)
const CodeRule: React.FC<{t0: number; from: number; cfg: string}> = ({t0, from, cfg}) => {
  const t = useT(t0);
  const C = V.code[cfg];
  return (
    <AbsoluteFill style={{background: P.paper}}>
      <Heading kicker={C.kicker} title={C.title} t={t} from={from} />
      <Card style={{left: 72, right: 72, top: 410, padding: '26px 32px', borderLeft: `6px solid ${P.ink}`, opacity: k01(t, from + 0.1)}}>
        <div style={{fontFamily: MONO, fontSize: 23, color: P.muted, marginBottom: 10}}>{C.file ?? 'code'}</div>
        {C.lines.map((l: {at: number; text: string}, i: number) => (
          <div key={i} style={{fontFamily: MONO, fontSize: 36, lineHeight: '50px', color: P.ink, whiteSpace: 'pre'}}><Typed t={t} at={l.at} text={l.text} caret /></div>
        ))}
      </Card>
      {(C.lanes ?? []).map((ln: any, li: number) => {
        const at0 = ln.runs[0][0] - 0.35;
        const top = 700 + li * 250;
        return (
          <div key={li} style={{position: 'absolute', left: 72, right: 72, top, opacity: k01(t, at0), translate: `0 ${(1 - k01(t, at0)) * 14}px`}}>
            <div style={{display: 'flex', alignItems: 'baseline', gap: 18}}>
              <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 36, color: P.ink}}>{ln.label}</div>
              <div style={{fontFamily: MONO, fontSize: 27, color: P.muted}}>{ln.mono} × {ln.runs.length}</div>
            </div>
            <div style={{display: 'flex', gap: 18, marginTop: 18, alignItems: 'center'}}>
              {ln.mark ? (
                <RBox progress={interpolate(t, [ln.mark, ln.mark + 0.6], [0, 1], clamp)} color={P.accentInk} strokeWidth={3} padding={{left: 12, right: 12, top: 10, bottom: 10}} seed={3}>
                  <div style={{display: 'flex', gap: 18}}>{ln.runs.map((r: any, ri: number) => <RunChip key={ri} t={t} r={r} />)}</div>
                </RBox>
              ) : (
                ln.runs.map((r: any, ri: number) => <RunChip key={ri} t={t} r={r} />)
              )}
            </div>
            {ln.markText && <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 30, color: P.accentInk, marginTop: 22, opacity: k01(t, ln.mark + 0.4)}}>{ln.markText}</div>}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
const RunChip: React.FC<{t: number; r: [number, string, string]}> = ({t, r}) => {
  const k = k01(t, r[0], 0.33);
  const warn = r[2] === 'warn';
  return (
    <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 32, padding: '12px 22px', borderRadius: 8, whiteSpace: 'nowrap',
      background: warn ? P.warn : P.ink, color: '#fff', opacity: k, scale: `${1 + 0.18 * (1 - k)}`}}>→ {r[1]}</div>
  );
};
// a log file typing in: one line per event, the verb underlined (`underlineFirstAt` marks the first line early)
const CodeLogs: React.FC<{t0: number; from: number; cfg: string}> = ({t0, from, cfg}) => {
  const t = useT(t0);
  const C = V.code[cfg];
  const all = [...(C.ghost ?? []), ...C.lines];
  return (
    <AbsoluteFill style={{background: P.paper}}>
      <Heading kicker={C.kicker} title={C.title} t={t} from={from} />
      <Card style={{left: 60, right: 60, top: 430, padding: '24px 28px 30px', opacity: k01(t, from + 0.15)}}>
        <div style={{fontFamily: MONO, fontSize: 23, color: P.muted, borderBottom: `2px solid ${P.rule}`, paddingBottom: 12, marginBottom: 12}}>{C.file ?? 'app.log'}</div>
        {all.map((l: any, i: number) => {
          if (t < l.at) return null;
          const typedEnd = l.at + (l.ts.length + l.svc.length + l.text.length + l.verb.length) / 40;
          const underlineAt = i === 0 && C.tenseAt ? C.tenseAt : typedEnd;
          return (
            <div key={i} style={{display: 'flex', gap: 18, fontFamily: MONO, fontSize: 30, lineHeight: '64px', color: P.text, whiteSpace: 'pre'}}>
              <span style={{color: P.muted}}>{l.ts}</span>
              <span style={{color: P.muted, width: 150}}>{l.svc}</span>
              <span><Typed t={t} at={l.at} text={l.text + ' '} cps={40} />
                {t >= l.at + (l.text.length + 1) / 40 && (
                  <RUnderline progress={interpolate(t, [underlineAt, underlineAt + 0.45], [0, 1], clamp)} color={P.warn} strokeWidth={4} seed={i + 2}>
                    <b style={{color: P.ink, fontWeight: 500}}><Typed t={t} at={l.at + (l.text.length + 1) / 40} text={l.verb} cps={40} /></b>
                  </RUnderline>
                )}
              </span>
            </div>
          );
        })}
      </Card>
      <div style={{position: 'absolute', left: 72, right: 72, top: 1010, fontFamily: SANS, fontSize: 40, lineHeight: 1.3, color: P.text, opacity: k01(t, C.noteAt)}}>
        <Rich text={C.note ?? ''} />
      </div>
    </AbsoluteFill>
  );
};

// ---------- drift chart: you can't stop it, you can catch it ----------
const ChartScene: React.FC<{t0: number; from: number}> = ({t0, from}) => {
  const t = useT(t0);
  const C = V.chart;
  const prog = t < C.contextAt ? interpolate(t, [C.drawFrom, C.drawTo], [0, 0.72], {...clamp, easing: EIO}) : interpolate(t, [C.contextAt, C.contextTo], [0.72, 1], {...clamp, easing: EIO});
  const ctx = interpolate(t, [C.drawFrom, C.drawTo, C.contextAt, C.contextTo], [0.1, 0.5, 0.5, 1], clamp);
  return (
    <AbsoluteFill style={{background: P.paper}}>
      <Heading kicker={C.kicker} title={C.title} t={t} from={from} />
      <div style={{position: 'absolute', left: 72, top: 470, opacity: k01(t, from + 0.2)}}>
        <BehaviourChart w={936} h={470} prog={prog} pin={k01(t, C.catchAt, 0.4)} pinLabel={C.catchLabel} xLabels={C.xLabels} band={C.band} big />
      </div>
      <div style={{position: 'absolute', left: 72, right: 72, top: 1050, opacity: k01(t, C.drawFrom)}}>
        <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 25, color: P.muted}}><span>context it has seen</span><span>{t >= C.contextAt ? 'more context, more drift' : ''}</span></div>
        <div style={{height: 22, borderRadius: 11, background: '#E8E3D7', marginTop: 12, overflow: 'hidden'}}>
          <div style={{height: '100%', width: `${ctx * 100}%`, background: ctx > 0.6 ? P.warn : P.ink, borderRadius: 11}} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- the refund log the scanner reads ----------
const Dots: React.FC<{n: number; of?: number; size?: number}> = ({n, of = 4, size = 30}) => (
  <div style={{display: 'flex', gap: 14}}>
    {Array.from({length: of}).map((_, i) => (
      <div key={i} style={{width: size, height: size, borderRadius: size / 2, boxSizing: 'border-box', background: i < n ? P.ink : 'transparent', border: i < n ? 'none' : `3px dashed ${P.warn}`}} />
    ))}
  </div>
);
const LedgerScene: React.FC<{t0: number; from: number}> = ({t0, from}) => {
  const t = useT(t0);
  const C = V.ledger;
  const Row: React.FC<{r: any}> = ({r}) => {
    const k = k01(t, r.at, 0.38);
    const of = C.of ?? 4;
    const bad = r.checks < of;
    const dots = <Dots n={r.checks} of={of} />;
    return (
      <div style={{display: 'flex', alignItems: 'center', padding: '22px 0', borderTop: `2px solid ${P.rule}`, opacity: k, translate: `${(1 - k) * -16}px 0`}}>
        <span style={{fontFamily: MONO, fontSize: 32, width: 130, color: bad ? P.warn : P.ink}}>{r.id}</span>
        <span style={{fontFamily: SANS, fontWeight: 600, fontSize: 40, width: 260, color: bad ? P.warn : P.text}}>{r.amt}</span>
        {bad && C.circleAt ? <RCircle progress={interpolate(t, [C.circleAt, C.circleAt + 0.6], [0, 1], clamp)} color={P.warn} strokeWidth={4} padding={{left: 18, right: 18, top: 18, bottom: 18}} seed={5}>{dots}</RCircle> : dots}
      </div>
    );
  };
  return (
    <AbsoluteFill style={{background: P.paper}}>
      <Heading kicker={C.kicker} title={C.title} t={t} from={from} />
      <div style={{position: 'absolute', left: 72, right: 72, top: 400}}>
        <div style={{display: 'flex', fontFamily: MONO, fontSize: 23, color: P.muted, paddingBottom: 14, opacity: k01(t, from + 0.3)}}>
          {(C.headers ?? ['id', 'value', 'checks']).map((h: string, i: number) => <span key={i} style={{width: i === 0 ? 130 : i === 1 ? 260 : undefined}}>{h}</span>)}
        </div>
        {C.rows.map((r: any, i: number) => (
          <React.Fragment key={i}>
            {C.gapBefore === i && <div style={{fontFamily: MONO, fontSize: 25, color: P.muted, textAlign: 'center', padding: '20px 0', borderTop: `2px dashed ${P.rule}`, opacity: k01(t, C.gapAt)}}>· · · {C.gapText} · · ·</div>}
            <Row r={r} />
          </React.Fragment>
        ))}
        {C.cols && <div style={{fontFamily: MONO, fontSize: 22, color: P.muted, marginTop: 18, opacity: k01(t, from + 0.6)}}>checks: {C.cols.join(' · ')}</div>}
      </div>
      <div style={{position: 'absolute', left: 72, right: 72, top: 1110, fontFamily: SANS, fontWeight: 600, fontSize: 40, lineHeight: 1.25, color: P.ink, opacity: k01(t, C.noteAt)}}>{C.note}</div>
    </AbsoluteFill>
  );
};

// ---------- the gem: the scanner's flag ----------
const AlertScene: React.FC<{t0: number; from: number}> = ({t0, from}) => {
  const t = useT(t0);
  const C = V.alert;
  const k = k01(t, C.at, 0.4);
  return (
    <AbsoluteFill style={{background: P.paper}}>
      <Heading kicker={C.kicker} title={C.title} t={t} from={from} />
      <Card style={{left: 60, right: 60, top: 420, padding: '28px 34px 30px', borderLeft: `8px solid ${P.warn}`, opacity: k, scale: `${1 + 0.08 * (1 - k)}`}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 14, fontFamily: MONO, fontWeight: 500, fontSize: 26, color: P.warn, textTransform: 'uppercase', letterSpacing: 2}}>
          <svg width={26} height={30} viewBox="0 0 26 30"><path d="M3 2 V28" stroke={P.warn} strokeWidth={4} strokeLinecap="round" /><path d="M5 3 H23 L18 10 L23 17 H5 Z" fill={P.warn} /></svg>
          {C.head}
        </div>
        <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 52, lineHeight: 1.12, color: P.ink, marginTop: 14}}>{C.body}</div>
        <div style={{fontFamily: SANS, fontSize: 36, lineHeight: 1.3, color: P.text, marginTop: 16, opacity: k01(t, C.quoteAt)}}>“<Rich text={C.quote} />”</div>
        <div style={{marginTop: 22}}>
          {C.cmp.map((c: any, i: number) => (
            <div key={i} style={{display: 'flex', alignItems: 'center', gap: 22, padding: '14px 0', borderTop: `2px solid ${P.rule}`, opacity: k01(t, c.at, 0.35)}}>
              <span style={{fontFamily: MONO, fontSize: 26, color: P.muted, width: 210}}>{c.label}</span>
              {c.n !== undefined && <Dots n={c.n} of={C.of ?? 4} size={26} />}
              <span style={{fontFamily: SANS, fontWeight: 600, fontSize: 30, color: c.warn || (c.n !== undefined && c.n < (C.of ?? 4)) ? P.warn : P.ink}}>{c.val}</span>
            </div>
          ))}
        </div>
      </Card>
      <div style={{position: 'absolute', left: 72, right: 72, top: 1110, fontFamily: SANS, fontWeight: 700, fontSize: 52, lineHeight: 1.15, color: P.ink, opacity: k01(t, C.defAt)}}><Rich text={C.def} /></div>
    </AbsoluteFill>
  );
};

// ---------- numbered lists (plan, interrogate) ----------
const Steps: React.FC<{t0: number; from: number; cfg: string}> = ({t0, from, cfg}) => {
  const t = useT(t0);
  const s = V.stepsSets[cfg];
  const mark = !!s.marks; // rough underline under each row as it lands
  return (
    <AbsoluteFill style={{background: P.paper}}>
      <Heading kicker={s.kicker} title={s.title} t={t} from={from} />
      <div style={{position: 'absolute', top: 470, left: 72, right: 72}}>
        {s.rows.map((r, i) => {
          const k = k01(t, r.at, 0.38);
          const gem = !!s.gemLast && i === s.rows.length - 1; // the gem row stays dashed (held to the end)
          const body = <div style={{fontFamily: SANS, fontWeight: 500, fontSize: 46, lineHeight: 1.2, color: P.text}}><Rich text={r.text} /></div>;
          return (
            <div key={i} style={{display: 'flex', alignItems: 'baseline', gap: 28, padding: '26px 0', borderTop: `2px ${gem ? 'dashed' : 'solid'} ${P.rule}`, opacity: k, translate: `0 ${(1 - k) * 12}px`}}>
              <div style={{fontFamily: MONO, fontSize: 28, color: P.muted, width: 52, flexShrink: 0}}>{String(i + 1).padStart(2, '0')}</div>
              {mark ? <RUnderline progress={interpolate(t, [r.at + 0.3, r.at + 0.8], [0, 1], clamp)} color={P.accentInk} strokeWidth={4} seed={i + 9}>{body}</RUnderline> : body}
            </div>
          );
        })}
      </div>
      {s.note && <div style={{position: 'absolute', left: 72, right: 72, top: 1150, fontFamily: SANS, fontWeight: 600, fontSize: 40, lineHeight: 1.3, color: P.ink, opacity: k01(t, s.noteAt ?? from + 1)}}>{s.note}</div>}
    </AbsoluteFill>
  );
};
const Cta: React.FC<{t0: number; from: number}> = ({t0, from}) => {
  const t = useT(t0);
  const c = V.cta;
  return (
    <AbsoluteFill style={{background: P.paper}}>
      <div style={{position: 'absolute', left: 72, top: 360, opacity: k01(t, from)}}><Kicker text={c.kicker} /></div>
      <div style={{position: 'absolute', left: 72, right: 72, top: 420, fontFamily: SANS, fontWeight: 700, fontSize: 120, lineHeight: 1.02, letterSpacing: -3, color: P.ink, opacity: k01(t, from + 0.15)}}><Rich text={c.big} /></div>
      <div style={{position: 'absolute', left: 72, right: 72, top: 720, fontFamily: SANS, fontSize: 44, lineHeight: 1.3, color: P.text, opacity: k01(t, from + 0.4)}}><Rich text={c.line} /></div>
      <div style={{position: 'absolute', left: 72, right: 72, top: 900, display: 'flex', alignItems: 'center', gap: 16, opacity: k01(t, from + 0.6)}}>
        {c.chain.map((x, i) => (
          <React.Fragment key={i}>
            {i > 0 && <span style={{fontFamily: MONO, fontSize: 28, color: P.muted}}>→</span>}
            <span style={{fontFamily: MONO, fontSize: 28, color: P.ink, background: i === c.chain.length - 1 ? P.accent : P.card, padding: '8px 16px', borderRadius: 8}}>{x}</span>
          </React.Fragment>
        ))}
      </div>
      <div style={{position: 'absolute', left: 72, top: 1010, fontFamily: SANS, fontWeight: 600, fontSize: 36, color: P.ink, opacity: k01(t, from + 0.8)}}>{V.brand.name ?? 'liwu codes'} <span style={{color: P.muted, fontWeight: 400}}>· {V.brand.site}</span></div>
    </AbsoluteFill>
  );
};

// ---------- overlays (voice time) ----------
const Cover: React.FC<{t: number}> = ({t}) => {
  const c = V.cover!;
  if (t > c.until) return null;
  return (
    <AbsoluteFill style={{background: P.paper, opacity: interpolate(t, [c.until - 0.25, c.until], [1, 0], clamp)}}>
      <div style={{position: 'absolute', left: 72, top: 150}}><Kicker text={c.kicker} /></div>
      <div style={{position: 'absolute', left: 72, right: 72, top: 205, fontFamily: SANS, fontWeight: 700, fontSize: 112, lineHeight: 1.04, letterSpacing: -3, color: P.ink}}>
        {c.lines.map((l, i) => <div key={i}><Rich text={l} /></div>)}
      </div>
      <div style={{position: 'absolute', left: 72, right: 72, top: 620, height: 560, overflow: 'hidden', borderRadius: 6}}>
        <Img src={staticFile(`logos/${c.img}.png`)} style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}} />
      </div>
      <div style={{position: 'absolute', left: 72, right: 72, top: 1196, fontFamily: MONO, fontSize: 22, color: P.muted}}>{c.caption}</div>
      <div style={{position: 'absolute', left: 72, top: 1262, background: P.ink, color: P.paper, fontFamily: SANS, fontWeight: 600, fontSize: 54, padding: '16px 28px', borderRadius: 6}}>{c.question}</div>
    </AbsoluteFill>
  );
};
const Stamps: React.FC<{t: number}> = ({t}) => (
  <>
    {V.stamps.filter((s) => t >= s.at && t < s.to).map((s, i) => {
      const k = k01(t, s.at, 0.35);
      const [lw, lh] = LG[s.logo] ?? [1, 1];
      return (
        <div key={i} style={{position: 'absolute', left: s.x, top: s.y, translate: `-50% calc(-50% + ${(1 - k) * 14}px)`, opacity: Math.min(k, interpolate(t, [s.to - 0.2, s.to], [1, 0], clamp))}}>
          <div style={{background: P.card, borderRadius: 12, padding: '24px 34px', boxShadow: '0 10px 30px rgba(23,62,52,0.16)'}}>
            <Img src={staticFile(`logos/${s.logo}.png`)} style={{width: s.w, height: (s.w * lh) / lw, display: 'block'}} />
            {s.note && <div style={{marginTop: 12, fontFamily: MONO, fontSize: 24, color: P.muted, textAlign: 'center'}}>{s.note}</div>}
          </div>
        </div>
      );
    })}
  </>
);
const Glosses: React.FC<{t: number}> = ({t}) => (
  <>
    {V.gloss.filter((g) => t >= g.at && t < g.to).map((g, i) => {
      const k = k01(t, g.at, 0.35);
      const out = interpolate(t, [g.to - 0.2, g.to], [1, 0], clamp);
      if (g.full)
        return (
          <AbsoluteFill key={i} style={{background: P.paper, opacity: Math.min(k * 1.5, out)}}>
            <div style={{position: 'absolute', left: 72, top: 470}}><Kicker text="In plain English" /></div>
            <div style={{position: 'absolute', left: 72, right: 72, top: 530, fontFamily: SANS, fontWeight: 700, fontSize: 120, letterSpacing: -3, color: P.ink}}><Rich text={`^^${g.word}^^`} /></div>
            <div style={{position: 'absolute', left: 72, right: 72, top: 720, fontFamily: SANS, fontWeight: 500, fontSize: 56, lineHeight: 1.22, color: P.text, opacity: k01(t, g.at + 0.25)}}><Rich text={g.def} /></div>
          </AbsoluteFill>
        );
      return (
        <div key={i} style={{position: 'absolute', left: 60, right: 60, top: 1196, opacity: Math.min(k, out), translate: `0 ${(1 - k) * 14}px`, background: P.card, borderTop: `6px solid ${P.ink}`, borderRadius: 10, padding: '22px 32px 26px', boxShadow: '0 12px 36px rgba(23,62,52,0.18)'}}>
          <Kicker text={g.kicker ?? 'In plain English'} />
          <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 46, color: P.ink, marginTop: 6}}>{g.word}</div>
          <div style={{fontFamily: SANS, fontSize: 38, lineHeight: 1.3, color: P.text, marginTop: 4}}><Rich text={g.def} /></div>
        </div>
      );
    })}
  </>
);
type Wd = {text: string; startMs: number; endMs: number};
const PAGES = (() => {
  const pages: Wd[][] = [];
  let cur: Wd[] = [];
  for (const w of WORDS as Wd[]) {
    const len = cur.reduce((n, x) => n + x.text.length + 1, 0) + w.text.length;
    const prev = cur.at(-1);
    if (prev && (len > V.subtitles.maxChars || w.startMs - prev.endMs > 450 || /[.?!]$/.test(prev.text))) { pages.push(cur); cur = []; }
    cur.push(w);
  }
  if (cur.length) pages.push(cur);
  return pages;
})();
const KEY = new RegExp(`^(${V.keywords.join('|')})`, 'i');
const Subtitles: React.FC<{t: number; end: number}> = ({t, end}) => {
  const ms = t * 1000;
  const idx = PAGES.findIndex((p, i) => ms >= p[0].startMs - 80 && ms < (PAGES[i + 1]?.[0].startMs ?? p.at(-1)!.endMs + 600) - 80);
  if (idx === -1 || PAGES[idx][0].startMs / 1000 >= end) return null;
  return (
    <AbsoluteFill style={{top: 'auto', bottom: V.subtitles.bottom, height: 'auto', justifyContent: 'flex-end', alignItems: 'center', paddingRight: 130, paddingLeft: 50}}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16, maxWidth: 880, fontFamily: SANS, fontWeight: 600, fontSize: V.subtitles.fontSize, lineHeight: 1.18, letterSpacing: -0.5, padding: '12px 26px', background: P.card, color: P.ink, borderRadius: 10, boxShadow: '0 6px 20px rgba(23,62,52,0.12)'}}>
        {PAGES[idx].map((w, i) => <span key={i} style={KEY.test(w.text) ? {background: `linear-gradient(transparent 58%, ${P.accent} 58%)`} : undefined}>{w.text}</span>)}
      </div>
    </AbsoluteFill>
  );
};
const Chips: React.FC<{t: number}> = ({t}) => (
  <>
    {[...(V.chings ?? []).map((c) => ({...c, ok: true})), ...(V.buzzes ?? []).map((c) => ({...c, ok: false}))]
      .filter((c) => t >= c.at && t < c.at + 1.6)
      .map((c, i) => {
        const k = k01(t, c.at, 0.3);
        return (
          <div key={i} style={{position: 'absolute', left: 540, top: 1262, translate: `-50% calc(-50% + ${(1 - k) * 12}px)`, scale: `${1 + 0.12 * (1 - k)}`, opacity: Math.min(k, interpolate(t, [c.at + 1.35, c.at + 1.6], [1, 0], clamp)),
            fontFamily: SANS, fontWeight: 700, fontSize: 40, color: '#fff', background: c.ok ? P.accentInk : P.warn, padding: '12px 26px', borderRadius: 10, whiteSpace: 'nowrap', boxShadow: '0 8px 24px rgba(23,62,52,0.2)'}}>{c.text}</div>
        );
      })}
  </>
);
const Overlays: React.FC<{part: Part}> = ({part}) => {
  const t = part.a + useCurrentFrame() / FPS;
  const prog = (t - part.a) / (part.b - part.a);
  return (
    <>
      {part.n === 1 && V.cover && <Cover t={t} />}
      <Stamps t={t} />
      <Glosses t={t} />
      <Chips t={t} />
      <div style={{position: 'absolute', right: 72, top: 152, fontFamily: SANS, fontWeight: 600, fontSize: 26, color: P.muted, opacity: part.n === 1 && V.cover && t < V.cover.until ? 0 : 1}}>
        {V.brand.name ?? 'liwu codes'}{V.parts.length > 1 && <span style={{fontFamily: MONO, fontWeight: 400}}> · {part.n}/{V.parts.length}</span>}
      </div>
      <div style={{position: 'absolute', left: 0, top: 0, height: 6, width: `${prog * 100}%`, background: P.ink, opacity: 0.7}} />
      <Subtitles t={t} end={part.b} />
    </>
  );
};

// ---------- chapter card: finished on its first frame (opens parts 2-4, teases at the end of 1-3) ----------
const ChapterCard: React.FC<{n: number}> = ({n}) => {
  const c = V.chapters.find((x) => x.part === n) ?? {kicker: `Part ${n} of ${V.parts.length}`, title: V.parts[n - 1]?.title ?? '', part: n, at: 0, gap: 0};
  return (
    <AbsoluteFill style={{background: P.ink}}>
      <div style={{position: 'absolute', left: 72, top: 560}}><Kicker text={c.kicker} color={P.accent} /></div>
      <div style={{position: 'absolute', left: 72, right: 72, top: 620, fontFamily: SANS, fontWeight: 700, fontSize: 96, lineHeight: 1.05, letterSpacing: -2.5, color: P.paper}}>{c.title}</div>
      <div style={{position: 'absolute', left: 72, right: 72, top: 1060, display: 'flex', gap: 14}}>
        {V.segments.map((sg, j) => (
          <div key={j} style={{flex: 1}}>
            <div style={{height: 8, borderRadius: 4, background: j < n ? P.accent : 'rgba(246,243,236,0.22)'}} />
            <div style={{fontFamily: SANS, fontWeight: 500, fontSize: 28, color: j === n - 1 ? P.paper : 'rgba(246,243,236,0.55)', marginTop: 14}}>{sg}</div>
          </div>
        ))}
      </div>
      <div style={{position: 'absolute', right: 72, top: 152, fontFamily: SANS, fontWeight: 600, fontSize: 26, color: 'rgba(246,243,236,0.6)'}}>{V.brand.name ?? 'liwu codes'}</div>
    </AbsoluteFill>
  );
};

// ---------- part timeline ----------
const CARD_WIPE = 12, PUSH = 9;
type Item = {key: string; start: number; el: (t0: number) => React.ReactNode; kind: string; t0: number};
export const partFrames = (n: number) => {
  const p = V.parts[n - 1];
  const O = n > 1 ? Math.round(V.cardSec * FPS) : 0;
  const L = Math.round((p.b - p.a) * FPS);
  const T = n < V.parts.length ? Math.round(V.teaseSec * FPS) : 0;
  return {p, O, L, T, total: O + L + T};
};
const sceneEl = (s: Scene, t0: number) => {
  if (s.kind === 'shot') return <ShotView s={s as Shot} t0={t0} />;
  if (s.kind === 'arch') return <Arch t0={t0} from={s.from} />;
  if (s.kind === 'steps') return <Steps t0={t0} from={s.from} cfg={s.cfg!} />;
  if (s.kind === 'code') return V.code[s.cfg!].lines.some((l: any) => l.verb) ? <CodeLogs t0={t0} from={s.from} cfg={s.cfg!} /> : <CodeRule t0={t0} from={s.from} cfg={s.cfg!} />;
  if (s.kind === 'chart') return <ChartScene t0={t0} from={s.from} />;
  if (s.kind === 'ledger') return <LedgerScene t0={t0} from={s.from} />;
  if (s.kind === 'alert') return <AlertScene t0={t0} from={s.from} />;
  return <Cta t0={t0} from={s.from} />;
};
export const Part: React.FC<{n: number; withAudio?: boolean}> = ({n, withAudio = true}) => {
  const {p, O, L, T, total} = partFrames(n);
  const items: Item[] = [];
  if (O) items.push({key: 'card', start: 0, kind: 'card', t0: p.a, el: () => <ChapterCard n={n} />});
  for (const s of V.scenes) {
    const a = Math.max(s.from, p.a), b = Math.min(s.to, p.b);
    if (b - a < 0.5) continue;
    items.push({key: `${s.kind}-${s.from}`, start: O + Math.round((a - p.a) * FPS), kind: s.kind, t0: a, el: (t0) => sceneEl(s, t0)});
  }
  if (T) items.push({key: 'tease', start: O + L, kind: 'card', t0: p.b, el: () => <ChapterCard n={n + 1} />});
  // transition into item i+1: wipe off the opening card, push between different graphic sections, straight cuts otherwise
  const trans = items.map((it, i) => {
    const nx = items[i + 1];
    if (!nx) return 0;
    if (it.key === 'card') return CARD_WIPE;
    if (nx.key === 'tease') return PUSH;
    if (nx.kind === 'shot' || it.kind === nx.kind) return 0;
    return PUSH;
  });
  const out: React.ReactNode[] = [];
  items.forEach((it, i) => {
    const end = i + 1 < items.length ? items[i + 1].start : total;
    out.push(<TransitionSeries.Sequence key={it.key} durationInFrames={Math.max(1, end - it.start + trans[i])}>{it.el(it.t0)}</TransitionSeries.Sequence>);
    if (trans[i]) {
      const pres: any = it.key === 'card' ? wipe({direction: 'from-bottom'}) : slide({direction: items[i + 1].key === 'tease' ? 'from-bottom' : 'from-right'});
      out.push(<TransitionSeries.Transition key={`${it.key}-x`} presentation={pres} timing={linearTiming({durationInFrames: trans[i], easing: EIO})} />);
    }
  });
  return (
    <AbsoluteFill style={{background: P.paper}}>
      {withAudio && <Audio src={staticFile(`audio/part${n}.wav`)} />}
      <TransitionSeries>{out}</TransitionSeries>
      <Sequence from={O} durationInFrames={L} layout="none"><Overlays part={p} /></Sequence>
    </AbsoluteFill>
  );
};
export const PART_DURATIONS = V.parts.map((_, i) => partFrames(i + 1).total);
