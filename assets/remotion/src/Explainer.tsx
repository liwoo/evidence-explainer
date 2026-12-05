import React from 'react';
import {AbsoluteFill, Audio, Img, interpolate, spring, staticFile, useCurrentFrame} from 'remotion';
import {C, MONO, clamp, dotGrid, easeInOut, easeOut} from './brand';
import {DotText} from './DotText';
import SHOTS from './shots.json';
import LOGOS from './logos.json';
import WORDS from './words.json';
import VIDEO from './video.json';

// Evidence explainer: 1080x1920 vertical. Engine only; everything about a particular video lives in video.json.
// Layers (bottom → top): scene (full-screen evidence shot | step diagram | card | steps | cta), hook, logo stamps,
// dictionary cards, ching chips, click flashes, brand chip + progress bar, bottom-anchored subtitles.

export const FPS = 30;
const V = VIDEO as unknown as Video;
export const TOTAL_SEC = V.total;
const GREEN = '#4ADE80';
const COLORS: Record<string, string> = {cyan: C.cyan, yellow: C.yellow, amber: C.amber, green: GREEN};

// ---------- types (mirror video.json) ----------
type CamK = [number, number, number, number]; // [t, fx, fy, zoom] in source-image px
type Hl = {i: number; at: number; wide?: [number, number]; block?: boolean};
type Shot = {kind: 'shot'; from: number; to: number; img: string; domain: string; label: string; cam: CamK[]; hl?: Hl[]; dim?: number; white?: boolean; fitWidth?: number;
  callouts?: {at: number; x: number; y: number; w: number; h: number}[]; note?: {at: number; text: string}};
type Scene = Shot | {kind: 'arch' | 'card' | 'steps' | 'cta' | 'idcard'; from: number; to: number};
type Video = {
  total: number; brand: {handle: string; site: string}; keywords: string[]; subtitles: {bottom: number; fontSize: number; maxChars: number};
  hook?: {until: number; big: string; line: string}; scenes: Scene[];
  stamps: {logo: string; at: number; to: number; x: number; y: number; w: number; tilt?: number; note?: string}[];
  gloss: {at: number; to: number; word: string; def: string; logo?: string; full?: boolean}[];
  chings: {at: number; text: string; x: number; y: number}[]; extraClicks: number[];
  arch?: {steps: [number, string, string][]; hot: [number, number][]; firstAppear: number[];
    nodes: {icon: string; title: string; subs: [number, string][]; unknownUntil?: number; unknownSub?: string}[];
    packets: {a: number; b: number; s: number; e: number; label: string; color: string; logo?: string}[];
    badges?: {node: number; from: number; to: number; text: string; logo?: string; after?: string}[];
    panels?: {from: number; to: number; left?: {logo: string; at: number}; right?: {logo: string; at: number}; title: string; sub?: string}[]};
  card?: {kicker: string; title: string; top: string; fund: string; fundLogo?: string; network: string; last4: string; chips: {at: number; text: string}[]; pop?: {at: number; logo: string}};
  steps?: {kicker: string; title: string; note?: string; noteAt?: number; rows: {at: number; text: string}[]};
  cta: {chain: string[]; big: string; line: string; button: string};
  // cover: the landing frame. Fully drawn at frame 0 (no fade/reveal), so the paused/resting frame is never black.
  cover?: {until: number; kicker: string; lines: string[]; img: string; imgW: number; imgTop: number; sticker: string; stickerY: number; tag?: string; nodes?: string[]; nodesTop?: number; logos?: string[]; logosLabel?: string};
  // idcard: a phone ID image with timed blur boxes + chips (e.g. zero-knowledge proof: hide the DOB, show 18+)
  idcard?: {kicker: string; title: string; img: string; w: number; top: number; blur: {at: number; x: number; y: number; w: number; h: number}[];
    chips: {at: number; text: string; x: number; y: number; color?: string}[]; note?: string; noteAt?: number; credit?: string};
};
type Rect = {x: number; y: number; w: number; h: number};
const SH = SHOTS as unknown as Record<string, {w: number; h: number; targets?: {text: string; rects: Rect[]}[]}>;
const LG = LOGOS as unknown as Record<string, [number, number]>;

// every camera click (shot landings, stamps, logo glosses, extra) — sfx.py computes the same list from video.json
export const CLICKS = [
  ...V.scenes.filter((s) => s.kind === 'shot' && s.from > 0.5).map((s) => s.from),
  ...V.stamps.map((s) => s.at),
  ...V.gloss.filter((g) => g.logo).map((g) => g.at),
  ...(V.extraClicks ?? []),
];

// ---------- helpers ----------
const k01 = (t: number, a: number, d = 0.35) => easeOut(Math.min(Math.max((t - a) / d, 0), 1));
const pop = (t: number, a: number) => (t < a ? 0 : spring({frame: Math.round((t - a) * FPS), fps: FPS, config: {damping: 11, stiffness: 190}}));
const pick = <T,>(list: [number, ...unknown[]][], t: number): T => (list.find((x) => t < x[0]) ?? list[list.length - 1]) as unknown as T;

// **cyan** ==amber== ++green++ ^^yellow-highlight^^ \n
const Rich: React.FC<{text: string}> = ({text}) => {
  const parts = text.split(/(\*\*[^*]+\*\*|==[^=]+==|\+\+[^+]+\+\+|\^\^[^^]+\^\^|\\n|\n)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) => {
        if (p === '\\n' || p === '\n') return <br key={i} />;
        if (p.startsWith('**')) return <b key={i} style={{color: C.cyan}}>{p.slice(2, -2)}</b>;
        if (p.startsWith('==')) return <b key={i} style={{color: C.amber}}>{p.slice(2, -2)}</b>;
        if (p.startsWith('++')) return <b key={i} style={{color: GREEN}}>{p.slice(2, -2)}</b>;
        if (p.startsWith('^^')) return <span key={i} style={{background: C.yellow, color: C.bg, padding: '0 8px'}}>{p.slice(2, -2)}</span>;
        return <React.Fragment key={i}>{p}</React.Fragment>;
      })}
    </>
  );
};

const LogoImg: React.FC<{name: string; w: number; style?: React.CSSProperties}> = ({name, w, style}) => {
  const [lw, lh] = LG[name] ?? [1, 1];
  return <Img src={staticFile(`logos/${name}.png`)} style={{width: w, height: (w * lh) / lw, display: 'block', ...style}} />;
};
const White: React.FC<{children: React.ReactNode; size?: number}> = ({children, size = 110}) => (
  <div style={{width: size, height: size, borderRadius: 24, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{children}</div>
);
const Phone: React.FC = () => (
  <svg width={70} height={110} viewBox="0 0 70 110">
    <rect x={4} y={4} width={62} height={102} rx={12} fill="none" stroke={C.heading} strokeWidth={6} />
    <rect x={26} y={92} width={18} height={5} rx={2.5} fill={C.heading} />
  </svg>
);
// "phone" | "logo:name" | "white:name"
const Icon: React.FC<{spec: string}> = ({spec}) => {
  if (spec === 'phone') return <Phone />;
  if (spec.startsWith('glyph:')) return <White><span style={{fontFamily: MONO, fontWeight: 700, fontSize: 64, color: '#111', lineHeight: 1}}>{spec.slice(6)}</span></White>;
  const [kind, name] = spec.split(':');
  if (kind === 'white') return <White><LogoImg name={name} w={(LG[name]?.[0] ?? 1) / (LG[name]?.[1] ?? 1) > 1.6 ? 92 : 76} /></White>;
  return <LogoImg name={name} w={110} style={{borderRadius: 24}} />;
};
const Heading: React.FC<{kicker: string; title: string; t: number; from: number}> = ({kicker, title, t, from}) => (
  <div style={{position: 'absolute', left: 60, top: 150, opacity: k01(t, from, 0.3)}}>
    <div style={{fontFamily: MONO, fontSize: 30, color: C.amber}}>// {kicker}</div>
    <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 64, color: C.heading, marginTop: 4}}>{title}</div>
  </div>
);

// ---------- full-screen evidence shot ----------
const FOCUS_Y = 760; // the camera puts the focus point here (above the subtitles)
const camAt = (cam: CamK[], t: number) => {
  if (cam.length === 1 || t <= cam[0][0]) return cam[0];
  for (let i = 0; i < cam.length - 1; i++) {
    const a = cam[i], b = cam[i + 1];
    if (t < b[0]) {
      const k = easeInOut(Math.min(Math.max((t - a[0]) / (b[0] - a[0]), 0), 1));
      return [t, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k] as CamK;
    }
  }
  return cam[cam.length - 1];
};

const EvidenceTag: React.FC<{domain: string; label: string; t: number; from: number}> = ({domain, label, t, from}) => {
  const k = k01(t, from + 0.1, 0.3);
  return (
    <div style={{position: 'absolute', left: 40, top: 150, opacity: k, transform: `translateY(${(1 - k) * -20}px)`}}>
      <div style={{display: 'inline-flex', alignItems: 'center', gap: 12, background: 'rgba(11,12,14,0.92)', borderRadius: 30, padding: '10px 22px', fontFamily: MONO, fontSize: 26, color: C.text, border: `2px solid ${C.line}`}}>
        <span style={{width: 12, height: 12, borderRadius: 6, background: GREEN}} />
        <span style={{color: C.cyan}}>https://</span>
        {domain}
      </div>
      <br />
      <div style={{marginTop: 10, display: 'inline-block', background: C.yellow, color: C.bg, fontFamily: MONO, fontWeight: 700, fontSize: 30, padding: '6px 16px', borderRadius: 8}}>
        {'// evidence: '}
        {label}
      </div>
    </div>
  );
};

const ShotView: React.FC<{s: Shot; t: number}> = ({s, t}) => {
  const meta = SH[s.img];
  const W = meta.w, H = meta.h;
  const [, fx, fy, zoom] = camAt(s.cam, t);
  const drift = 1 + 0.03 * ((t - s.from) / Math.max(s.to - s.from, 1));
  const base = s.fitWidth ? 1080 / s.fitWidth : Math.max(1080 / W, 1920 / H);
  const sc = base * zoom * drift;
  let ox = 540 - fx * sc;
  let oy = FOCUS_Y - fy * sc;
  ox = Math.min(0, Math.max(1080 - W * sc, ox));
  oy = Math.min(250, Math.max(Math.min(1920 - H * sc, 250), oy));
  const dimK = s.dim ? interpolate(t, [s.dim - 0.25, s.dim], [1, 0], clamp) : 0;
  const targets = meta.targets ?? [];
  return (
    <AbsoluteFill style={{opacity: s.from <= 0.01 ? 1 : k01(t, s.from, 0.22), background: s.white ? '#fff' : undefined}}>
      <Img src={staticFile(`shots/${s.img}.png`)} style={{position: 'absolute', left: ox, top: oy, width: W * sc, height: H * sc, maxWidth: 'none', filter: dimK ? `blur(${8 * dimK}px)` : undefined}} />
      {(s.hl ?? []).map((h, hi) => {
        const tg = targets[h.i];
        if (!tg) return null;
        const kh = k01(t, h.at, 0.4);
        if (kh <= 0) return null;
        return tg.rects.map((r, ri) => {
          const kk = Math.min(Math.max(kh * tg.rects.length - ri, 0), 1);
          if (h.block)
            return <div key={`${hi}-${ri}`} style={{position: 'absolute', left: ox + (r.x - 14) * sc, top: oy + (r.y - 10) * sc, width: (r.w + 28) * sc, height: (r.h + 20) * sc, border: `6px solid ${C.cyan}`, borderRadius: 14, background: 'rgba(34,211,238,0.10)', opacity: kh}} />;
          const x = h.wide ? h.wide[0] : r.x - 6;
          const w = h.wide ? h.wide[1] - h.wide[0] : r.w + 12;
          return <div key={`${hi}-${ri}`} style={{position: 'absolute', left: ox + x * sc, top: oy + (r.y - 4) * sc, width: w * sc * kk, height: (r.h + 8) * sc, background: 'rgba(250,204,21,0.5)', mixBlendMode: 'multiply', borderBottom: `5px solid ${C.amber}`, borderRadius: 4}} />;
        });
      })}
      {(s.callouts ?? []).map((c, i) => {
        const k = k01(t, c.at, 0.3);
        if (k <= 0) return null;
        return <div key={i} style={{position: 'absolute', left: ox + c.x * sc - 10, top: oy + c.y * sc - 10, width: c.w * sc + 20, height: c.h * sc + 20, border: `7px solid ${C.cyan}`, borderRadius: 16, opacity: k, boxShadow: `0 0 0 ${(1 - k) * 40}px rgba(34,211,238,0.3)`}} />;
      })}
      {dimK > 0 && <AbsoluteFill style={{background: `rgba(11,12,14,${0.72 * dimK})`}} />}
      <AbsoluteFill style={{background: 'linear-gradient(transparent 55%, rgba(11,12,14,0.55) 68%, rgba(11,12,14,0.88) 100%)'}} />
      {s.note && (
        <div style={{position: 'absolute', left: 60, right: 60, top: 1010, fontFamily: MONO, fontWeight: 700, fontSize: 40, lineHeight: 1.3, color: C.heading, opacity: k01(t, s.note.at)}}>
          <Rich text={s.note.text} />
        </div>
      )}
      <EvidenceTag domain={s.domain} label={s.label} t={t} from={s.from} />
    </AbsoluteFill>
  );
};

// ---------- hook ----------
// Frame-0 safe: the hook is fully drawn at t = 0 (no scale-in, no dot reveal, no fade-in), so the resting frame is
// never a blank screen. Motion comes from a gentle pulse; it fades out at `until`. Prefer `cover` for a designed poster.
const Hook: React.FC<{t: number}> = ({t}) => {
  const h = V.hook;
  if (!h || V.cover || t > h.until) return null;
  const out = interpolate(t, [h.until - 0.35, h.until - 0.05], [1, 0], clamp);
  return (
    <AbsoluteFill style={{opacity: out, alignItems: 'center', paddingTop: 420}}>
      <div style={{transform: `scale(${1 + 0.02 * Math.sin(t * 6)})`}}>
        <DotText text={h.big} px={Math.min(19, Math.floor(1000 / (h.big.length * 6)))} color={C.amber} reveal={1} />
      </div>
      <div style={{marginTop: 56, width: 940, textAlign: 'center', fontFamily: MONO, fontWeight: 700, fontSize: 76, lineHeight: 1.16, color: C.heading}}>
        <Rich text={h.line} />
      </div>
    </AbsoluteFill>
  );
};

// ---------- cover (landing frame: complete at t = 0) ----------
const Cover: React.FC<{t: number}> = ({t}) => {
  const c = V.cover;
  if (!c || t > c.until) return null;
  const out = interpolate(t, [c.until - 0.4, c.until], [1, 0], clamp);
  const zoomOut = interpolate(t, [c.until - 0.4, c.until], [1, 1.08], clamp);
  const [iw, ih] = LG[c.img] ?? [1, 1];
  const h = (c.imgW * ih) / iw;
  const float = Math.sin(t * 2.2) * 6;
  return (
    <AbsoluteFill style={{...dotGrid(26, 0.07), opacity: out, transform: `scale(${zoomOut})`}}>
      <AbsoluteFill style={{background: 'radial-gradient(circle at 62% 58%, rgba(34,211,238,0.28), rgba(11,12,14,0) 55%)'}} />
      <div style={{position: 'absolute', left: 60, top: 150, fontFamily: MONO, fontSize: 34, color: C.amber}}>// {c.kicker}</div>
      <div style={{position: 'absolute', left: 60, right: 60, top: 205, fontFamily: MONO, fontWeight: 700, fontSize: 92, lineHeight: 1.3, color: C.heading, letterSpacing: -2}}>
        {c.lines.map((l, i) => <div key={i}><Rich text={l} /></div>)}
      </div>
      {(c.nodes ?? []).map((n, i) => (
        <div key={i} style={{position: 'absolute', left: 60, top: (c.nodesTop ?? 720) + i * 170, width: 330}}>
          {i > 0 && <div style={{position: 'absolute', left: 60, top: -60, width: 6, height: 60, background: C.line}} />}
          <div style={{display: 'flex', alignItems: 'center', gap: 16, background: C.panel, border: `3px dashed ${C.yellow}`, borderRadius: 18, padding: '18px 22px', fontFamily: MONO, fontWeight: 700, fontSize: 32, color: C.yellow, transform: `translateY(${Math.sin(t * 3 + i) * 3}px)`}}>
            <span style={{width: 54, height: 54, borderRadius: 12, border: `4px solid ${C.yellow}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34}}>?</span>
            {n}
          </div>
        </div>
      ))}
      <div style={{position: 'absolute', right: 70, top: c.imgTop + float, width: c.imgW, height: h, transform: 'rotate(-5deg)', borderRadius: 36, overflow: 'hidden', border: `10px solid #1A1D21`, boxShadow: `0 0 0 3px ${C.cyan}, 0 40px 120px rgba(34,211,238,0.35)`}}>
        <Img src={staticFile(`logos/${c.img}.png`)} style={{width: c.imgW, height: h, display: 'block'}} />
      </div>
      {c.tag && <div style={{position: 'absolute', right: 90, top: c.imgTop - 70, fontFamily: MONO, fontSize: 24, color: C.muted, transform: 'rotate(-5deg)'}}>{c.tag}</div>}
      <div style={{position: 'absolute', left: 50, top: c.stickerY, transform: `rotate(-4deg) scale(${1 + 0.025 * Math.sin(t * 6)})`, transformOrigin: '0% 50%', background: C.yellow, color: C.bg, fontFamily: MONO, fontWeight: 700, fontSize: 54, padding: '14px 26px', borderRadius: 12, boxShadow: '0 20px 60px rgba(0,0,0,0.6)'}}>
        {c.sticker}
      </div>
      {c.logos && (
        <div style={{position: 'absolute', left: 0, right: 0, top: 1580, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22}}>
          {c.logosLabel && <span style={{fontFamily: MONO, fontSize: 30, color: C.muted, marginRight: 6}}>{c.logosLabel}</span>}
          {c.logos.map((l) => {
            const [lw, lh] = LG[l] ?? [1, 1];
            return <div key={l} style={{background: '#fff', borderRadius: 16, padding: 12}}><Img src={staticFile(`logos/${l}.png`)} style={{height: 96, width: (96 * lw) / lh, display: 'block'}} /></div>;
          })}
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------- phone ID with zero-knowledge reveal ----------
const IdCard: React.FC<{t: number; from: number}> = ({t, from}) => {
  const c = V.idcard!;
  const [iw, ih] = LG[c.img] ?? [1, 1];
  const sc = c.w / iw, h = ih * sc;
  const k = spring({frame: Math.round((t - from) * FPS), fps: FPS, config: {damping: 14, stiffness: 120}});
  const left = (1080 - c.w) / 2;
  return (
    <AbsoluteFill>
      <Heading kicker={c.kicker} title={c.title} t={t} from={from} />
      <div style={{position: 'absolute', left, top: c.top, width: c.w, height: h, borderRadius: 30, overflow: 'hidden', border: '8px solid #1A1D21', boxShadow: `0 0 0 3px ${C.cyan}, 0 30px 100px rgba(34,211,238,0.25)`, transform: `scale(${0.85 + 0.15 * k})`, opacity: k}}>
        <Img src={staticFile(`logos/${c.img}.png`)} style={{width: c.w, height: h, display: 'block'}} />
        {c.blur.map((b, i) => {
          const kb = k01(t, b.at, 0.35);
          return kb > 0 ? <div key={i} style={{position: 'absolute', left: b.x * sc, top: b.y * sc, width: b.w * sc, height: b.h * sc, backdropFilter: `blur(${14 * kb}px)`, background: `rgba(26,29,33,${0.55 * kb})`, borderRadius: 10, border: `3px dashed rgba(216,145,33,${kb})`}} /> : null;
        })}
      </div>
      {c.credit && <div style={{position: 'absolute', left, top: c.top + h + 14, fontFamily: MONO, fontSize: 22, color: C.muted, opacity: k}}>{c.credit}</div>}
      {c.chips.map((ch, i) => t >= ch.at && (
        <div key={i} style={{position: 'absolute', left: ch.x, top: ch.y, transform: `translate(-50%,-50%) rotate(-3deg) scale(${pop(t, ch.at)})`, fontFamily: MONO, fontWeight: 700, fontSize: 44, color: C.bg, background: COLORS[ch.color ?? 'cyan'] ?? ch.color, padding: '14px 28px', borderRadius: 40, whiteSpace: 'nowrap', boxShadow: '0 20px 60px rgba(0,0,0,0.6)'}}>{ch.text}</div>
      ))}
      {c.note && <div style={{position: 'absolute', left: 60, right: 60, top: c.top - 52, fontFamily: MONO, fontSize: 30, color: C.amber, opacity: k01(t, c.noteAt ?? from + 1)}}>{c.note}</div>}
    </AbsoluteFill>
  );
};

// ---------- step diagram (one diagram, built up across every arch scene) ----------
const NODE_Y = [310, 540, 770, 1000];
const NODE_H = 190;
const Arch: React.FC<{t: number; from: number}> = ({t, from}) => {
  const A = V.arch!;
  const [, kick, title] = pick<[number, string, string]>(A.steps, t);
  const [, hot] = pick<[number, number]>(A.hot, t);
  const first = from === V.scenes.find((s) => s.kind === 'arch')!.from;
  return (
    <AbsoluteFill>
      <Heading kicker={`how it works · ${kick}`} title={title} t={t} from={from} />
      {A.nodes.slice(0, -1).map((_, i) => {
        const ap = first ? A.firstAppear[i + 1] : from + 0.15 * (i + 1);
        return <div key={i} style={{position: 'absolute', left: 538, top: NODE_Y[i] + NODE_H, width: 4, height: (NODE_Y[i + 1] - NODE_Y[i] - NODE_H) * k01(t, ap, 0.3), background: C.line}} />;
      })}
      {A.nodes.map((n, i) => {
        const ap = first ? A.firstAppear[i] : from + 0.05 + 0.1 * i;
        const k = k01(t, ap, 0.35);
        const isHot = hot === i;
        const unknown = n.unknownUntil !== undefined && t < n.unknownUntil;
        const sub = unknown ? n.unknownSub ?? '' : ([...n.subs].reverse().find(([at]) => t >= at) ?? n.subs[0])[1];
        return (
          <div key={i} style={{position: 'absolute', left: 60, top: NODE_Y[i], width: 960, height: NODE_H, borderRadius: 22, boxSizing: 'border-box', padding: '0 36px', display: 'flex', alignItems: 'center', gap: 34,
            background: isHot ? 'rgba(34,211,238,0.10)' : C.panel, border: `${isHot ? 5 : 2}px ${unknown ? 'dashed' : 'solid'} ${isHot ? C.cyan : C.line}`,
            boxShadow: isHot ? `0 0 ${34 + 12 * Math.sin(t * 6)}px rgba(34,211,238,0.35)` : 'none', opacity: k, transform: `translateX(${(1 - k) * -50}px) scale(${isHot ? 1.02 : 1})`}}>
            <div style={{width: 110, display: 'flex', justifyContent: 'center'}}>
              {unknown ? <div style={{width: 110, height: 110, borderRadius: 24, border: `4px dashed ${C.yellow}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontSize: 60, color: C.yellow}}>?</div> : <Icon spec={n.icon} />}
            </div>
            <div>
              <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 54, color: unknown ? C.yellow : C.heading, opacity: unknown ? 0.6 + 0.4 * Math.abs(Math.sin(t * 4)) : 1}}>{unknown ? '???' : n.title}</div>
              <div style={{fontFamily: MONO, fontSize: 31, color: C.muted, marginTop: 4}}>{sub}</div>
            </div>
            {(A.badges ?? []).filter((b) => b.node === i && t > b.from && t < b.to).map((b, bi) => (
              <div key={bi} style={{position: 'absolute', right: 22, top: 18, display: 'flex', alignItems: 'center', gap: 10, fontFamily: MONO, fontWeight: 700, fontSize: 32, color: C.bg, background: C.cyan, padding: '6px 14px', borderRadius: 10, transform: `scale(${pop(t, b.from)})`}}>
                {b.text} {b.logo && <LogoImg name={b.logo} w={40} />} {b.after}
              </div>
            ))}
          </div>
        );
      })}
      {(A.panels ?? []).filter((p) => t > p.from && t < p.to).map((p, pi) => (
        <div key={pi} style={{position: 'absolute', left: 60, right: 60, top: 1010, height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 36, background: '#fff', borderRadius: 22, boxShadow: '0 20px 60px rgba(0,0,0,0.6)', transform: `scale(${pop(t, p.from)})`}}>
          {p.left && <div style={{transform: `scale(${pop(t, p.left.at)})`}}><LogoImg name={p.left.logo} w={120} /></div>}
          <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 34, color: '#111', textAlign: 'center', lineHeight: 1.25}}>
            {p.title}
            {p.sub && <><br /><span style={{fontWeight: 400, fontSize: 27}}>{p.sub}</span></>}
          </div>
          {p.right && <div style={{transform: `scale(${pop(t, p.right.at)})`}}><LogoImg name={p.right.logo} w={100} /></div>}
        </div>
      ))}
      {A.packets.map((pk, pi) => {
        if (t < pk.s || t > pk.e + 0.25) return null;
        const p = easeInOut(Math.min(Math.max((t - pk.s) / (pk.e - pk.s), 0), 1));
        const y0 = NODE_Y[pk.a] + NODE_H / 2, y1 = NODE_Y[pk.b] + NODE_H / 2;
        const o = interpolate(t, [pk.s, pk.s + 0.12, pk.e, pk.e + 0.25], [0, 1, 1, 0], clamp);
        const col = COLORS[pk.color] ?? pk.color;
        return (
          <div key={pi} style={{position: 'absolute', left: 870, top: y0 + (y1 - y0) * p, transform: 'translate(-50%,-50%)', display: 'flex', alignItems: 'center', gap: 10, fontFamily: MONO, fontWeight: 700, fontSize: 28, color: C.bg, background: col, padding: '10px 22px', borderRadius: 36, opacity: o, whiteSpace: 'nowrap', boxShadow: `0 0 34px ${col}`}}>
            {pk.logo && <LogoImg name={pk.logo} w={34} />}
            {pk.label}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ---------- overlays ----------
const Stamps: React.FC<{t: number}> = ({t}) => (
  <>
    {V.stamps.filter((s) => t >= s.at && t < s.to).map((s, i) => (
      <div key={i} style={{position: 'absolute', left: s.x, top: s.y, transform: `translate(-50%,-50%) rotate(${s.tilt ?? 0}deg) scale(${1.6 - 0.6 * pop(t, s.at)})`, opacity: Math.min(1, (t - s.at) / 0.06)}}>
        <div style={{background: '#fff', borderRadius: 26, padding: '28px 40px', boxShadow: '0 24px 70px rgba(0,0,0,0.55)', border: `4px solid ${C.bg}`}}>
          <LogoImg name={s.logo} w={s.w} />
          {s.note && <div style={{marginTop: 14, fontFamily: MONO, fontWeight: 700, fontSize: 30, color: '#111', textAlign: 'center'}}>{s.note}</div>}
        </div>
      </div>
    ))}
  </>
);

const Glosses: React.FC<{t: number}> = ({t}) => (
  <>
    {V.gloss.filter((g) => t >= g.at && t < g.to).map((g, i) => {
      const k = k01(t, g.at, 0.25);
      const out = interpolate(t, [g.to - 0.2, g.to], [1, 0], clamp);
      if (g.full)
        return (
          <AbsoluteFill key={i} style={{...dotGrid(26, 0.07), opacity: Math.min(k * 1.5, out), alignItems: 'center'}}>
            <div style={{position: 'absolute', left: 60, top: 150, fontFamily: MONO, fontSize: 30, color: C.amber}}>// plain english</div>
            {g.logo && <div style={{position: 'absolute', top: 250, transform: `scale(${pop(t, g.at)})`}}><LogoImg name={g.logo} w={330} /></div>}
            <div style={{position: 'absolute', top: 650}}>
              <DotText text={g.word} px={Math.min(13, Math.floor(1000 / (g.word.length * 6)))} color={C.yellow} reveal={Math.min(1, (t - g.at) / 0.4)} />
            </div>
            <div style={{position: 'absolute', top: 790, width: 920, textAlign: 'center', fontFamily: MONO, fontWeight: 700, fontSize: 66, lineHeight: 1.2, color: C.heading, opacity: k01(t, g.at + 0.25)}}>= <Rich text={g.def} /></div>
          </AbsoluteFill>
        );
      return (
        <div key={i} style={{position: 'absolute', left: 50, right: 50, top: 880, opacity: Math.min(k, out), transform: `translateY(${(1 - k) * 40}px)`, background: 'rgba(11,12,14,0.96)', border: `3px solid ${C.yellow}`, borderRadius: 22, padding: '24px 34px', boxShadow: '0 30px 80px rgba(0,0,0,0.6)'}}>
          <div style={{fontFamily: MONO, fontSize: 28, color: C.amber}}>// plain english</div>
          <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 52, color: C.yellow, marginTop: 4}}>{g.word}</div>
          <div style={{fontFamily: MONO, fontSize: 40, lineHeight: 1.3, color: C.heading, marginTop: 6}}>= <Rich text={g.def} /></div>
        </div>
      );
    })}
  </>
);

const Chings: React.FC<{t: number}> = ({t}) => (
  <>
    {V.chings.filter((c) => t >= c.at && t <= c.at + 1.6).map((c, i) => {
      const ring = Math.min(Math.max((t - c.at) / 0.5, 0), 1);
      return (
        <div key={i} style={{position: 'absolute', left: c.x, top: c.y, transform: 'translate(-50%,-50%)', opacity: interpolate(t, [c.at + 1.3, c.at + 1.6], [1, 0], clamp)}}>
          <div style={{position: 'absolute', left: '50%', top: '50%', width: 200 + 520 * ring, height: 200 + 520 * ring, transform: 'translate(-50%,-50%)', borderRadius: '50%', border: `6px solid ${GREEN}`, opacity: 1 - ring}} />
          <div style={{position: 'relative', fontFamily: MONO, fontWeight: 700, fontSize: 46, color: C.bg, background: GREEN, padding: '16px 32px', borderRadius: 50, whiteSpace: 'nowrap', transform: `scale(${0.6 + 0.4 * pop(t, c.at)})`, boxShadow: `0 0 50px ${GREEN}`}}>{c.text}</div>
        </div>
      );
    })}
  </>
);

const Flashes: React.FC<{t: number}> = ({t}) => {
  const o = Math.max(0, ...CLICKS.map((c) => interpolate(t - c, [0, 0.03, 0.16], [0, 0.4, 0], clamp)));
  return o > 0 ? <AbsoluteFill style={{background: '#fff', opacity: o}} /> : null;
};

// ---------- card (spend) ----------
const Card: React.FC<{t: number; from: number}> = ({t, from}) => {
  const c = V.card!;
  const k = spring({frame: Math.round((t - from) * FPS), fps: FPS, config: {damping: 13, stiffness: 120}});
  const tilt = 14 * (1 - k) + 3 * Math.sin((t - from) * 1.4);
  return (
    <AbsoluteFill style={{alignItems: 'center'}}>
      <Heading kicker={c.kicker} title={c.title} t={t} from={from} />
      <div style={{position: 'absolute', top: 340, width: 900, height: 560, borderRadius: 44, padding: 52, boxSizing: 'border-box', background: 'linear-gradient(135deg, #0E7490 0%, #0B0C0E 55%, #1A1D21 100%)', border: `2px solid ${C.cyan}`,
        transform: `perspective(1400px) rotateY(${tilt}deg) rotateX(${tilt * 0.4}deg) scale(${0.7 + 0.3 * k})`, opacity: k, boxShadow: '0 40px 120px rgba(34,211,238,0.25)', fontFamily: MONO, color: C.heading}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 32, color: C.cyan}}>
          <span>{c.top}</span>
          <span style={{display: 'flex', alignItems: 'center', gap: 10, color: C.text}}>{c.fundLogo && <LogoImg name={c.fundLogo} w={44} />}{c.fund}</span>
        </div>
        <div style={{width: 116, height: 86, borderRadius: 14, background: 'linear-gradient(135deg,#FACC15,#D89121)', marginTop: 60}} />
        <div style={{fontSize: 60, letterSpacing: 6, marginTop: 44}}>•••• •••• •••• {c.last4}</div>
        <div style={{position: 'absolute', right: 46, bottom: 40, background: '#fff', borderRadius: 14, padding: '14px 20px'}}><LogoImg name={c.network} w={170} /></div>
      </div>
      {c.chips.map((ch, i) => (
        <div key={i} style={{position: 'absolute', top: 980 + i * 90, left: 70, fontFamily: MONO, fontWeight: 700, fontSize: 36, color: C.bg, background: C.cyan, padding: '14px 26px', borderRadius: 40, opacity: k01(t, ch.at, 0.25)}}>{ch.text}</div>
      ))}
      {c.pop && t > c.pop.at && (
        <div style={{position: 'absolute', top: 950, right: 70, background: '#fff', borderRadius: 22, padding: '22px 30px', transform: `rotate(-3deg) scale(${1.5 - 0.5 * pop(t, c.pop.at)})`, boxShadow: '0 24px 70px rgba(0,0,0,0.55)'}}>
          <LogoImg name={c.pop.logo} w={300} />
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------- numbered steps (e.g. "how they make money") ----------
const Steps: React.FC<{t: number; from: number}> = ({t, from}) => {
  const s = V.steps!;
  return (
    <AbsoluteFill>
      <Heading kicker={s.kicker} title={s.title} t={t} from={from} />
      <div style={{position: 'absolute', top: 420, left: 60, right: 60}}>
        {s.rows.map((r, i) => (
          <div key={i} style={{display: 'flex', alignItems: 'center', gap: 30, marginBottom: 40, opacity: k01(t, r.at, 0.25), transform: `translateX(${(1 - k01(t, r.at, 0.25)) * -40}px)`}}>
            <div style={{width: 96, height: 96, borderRadius: 48, background: C.panel2, border: `3px solid ${C.cyan}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontWeight: 700, fontSize: 48, color: C.cyan, flexShrink: 0}}>{i + 1}</div>
            <div style={{fontFamily: MONO, fontSize: 48, lineHeight: 1.2, color: C.heading}}><Rich text={r.text} /></div>
          </div>
        ))}
      </div>
      {s.note && <div style={{position: 'absolute', left: 60, top: 1050, fontFamily: MONO, fontSize: 32, color: C.muted, opacity: k01(t, s.noteAt ?? from + 1)}}><span style={{color: C.amber}}>// </span>{s.note}</div>}
    </AbsoluteFill>
  );
};

// ---------- CTA ----------
const Cta: React.FC<{t: number; from: number}> = ({t, from}) => {
  const c = V.cta;
  return (
    <AbsoluteFill style={{alignItems: 'center'}}>
      <div style={{position: 'absolute', top: 200, display: 'flex', alignItems: 'center', gap: 16, fontFamily: MONO, fontSize: 34, color: C.muted, opacity: k01(t, from)}}>
        {c.chain.map((x, i) => (
          <React.Fragment key={i}>
            {i > 0 && <span style={{color: C.cyan}}>→</span>}
            {x.startsWith('logo:') ? <LogoImg name={x.slice(5)} w={64} style={{borderRadius: 14}} /> : x.startsWith('white:') ? <span style={{background: '#fff', borderRadius: 12, padding: '14px 16px'}}><LogoImg name={x.slice(6)} w={(LG[x.slice(6)]?.[0] ?? 1) / (LG[x.slice(6)]?.[1] ?? 1) > 4 ? 170 : 90} /></span> : <span>{x}</span>}
          </React.Fragment>
        ))}
      </div>
      <div style={{position: 'absolute', top: 360}}><DotText text={c.big} px={Math.min(26, Math.floor(1000 / (c.big.length * 6)))} color={C.cyan} reveal={Math.min(1, (t - from) / 0.45)} /></div>
      <div style={{position: 'absolute', top: 610, fontFamily: MONO, fontWeight: 700, fontSize: 80, color: C.heading}}><span style={{color: C.amber}}>~/</span>{V.brand.handle}</div>
      <div style={{position: 'absolute', top: 735, width: 880, textAlign: 'center', fontFamily: MONO, fontSize: 38, lineHeight: 1.35, color: C.muted, opacity: k01(t, from + 0.4)}}>{c.line}</div>
      <div style={{position: 'absolute', top: 910, fontFamily: MONO, fontWeight: 700, fontSize: 46, color: C.bg, background: C.cyan, padding: '20px 36px', borderRadius: 12, transform: `scale(${1 + 0.03 * Math.sin((t - from) * 7)})`, opacity: k01(t, from + 0.6)}}>{c.button}</div>
      <div style={{position: 'absolute', top: 1050, fontFamily: MONO, fontSize: 32, color: C.text, opacity: k01(t, from + 0.9)}}>{V.brand.site}</div>
    </AbsoluteFill>
  );
};

// ---------- subtitles: bottom-anchored ----------
type W = {text: string; startMs: number; endMs: number};
const pagesFrom = (words: W[], maxChars: number) => {
  const pages: W[][] = [];
  let cur: W[] = [];
  for (const w of words) {
    const len = cur.reduce((n, x) => n + x.text.length + 1, 0) + w.text.length;
    const prev = cur.at(-1);
    if (prev && (len > maxChars || w.startMs - prev.endMs > 400 || /[.?!,]$/.test(prev.text))) {
      pages.push(cur);
      cur = [];
    }
    cur.push(w);
  }
  if (cur.length) pages.push(cur);
  return pages;
};
const PAGES = pagesFrom(WORDS as W[], V.subtitles.maxChars);
const KEY = new RegExp(`^(${V.keywords.join('|')})`, 'i');

const Subtitles: React.FC<{t: number}> = ({t}) => {
  const ms = t * 1000;
  const idx = PAGES.findIndex((p, i) => ms >= p[0].startMs - 60 && ms < (PAGES[i + 1]?.[0].startMs ?? p.at(-1)!.endMs + 500) - 60);
  if (idx === -1) return null;
  const page = PAGES[idx];
  const p = spring({frame: Math.round(((ms - page[0].startMs + 60) / 1000) * FPS), fps: FPS, config: {damping: 14, stiffness: 240}});
  return (
    // the box's bottom edge is fixed just above TikTok's username/caption block; 2-line pages grow upward;
    // padded away from the right-hand action rail
    <AbsoluteFill style={{top: 'auto', bottom: V.subtitles.bottom, height: 'auto', justifyContent: 'flex-end', alignItems: 'center', paddingRight: 120, paddingLeft: 40}}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 22, maxWidth: 860, fontFamily: MONO, fontWeight: 700, fontSize: V.subtitles.fontSize, lineHeight: 1.2, padding: '14px 30px', background: 'rgba(11,12,14,0.94)', borderRadius: 10, borderBottom: `6px solid ${C.amber}`, transformOrigin: '50% 100%', transform: `scale(${0.85 + 0.15 * p})`}}>
        {page.map((w, i) => {
          const active = ms >= w.startMs - 40 && ms < w.endMs + 40;
          const key = KEY.test(w.text);
          return <span key={i} style={{color: active ? (key ? C.yellow : C.cyan) : key ? C.yellow : C.heading, opacity: ms >= w.startMs - 40 ? 1 : 0.35}}>{w.text}</span>;
        })}
      </div>
    </AbsoluteFill>
  );
};

const Brand: React.FC<{t: number}> = ({t}) => (
  <>
    <div style={{position: 'absolute', right: 40, top: 160, fontFamily: MONO, fontSize: 26, color: C.muted, background: 'rgba(11,12,14,0.8)', padding: '6px 14px', borderRadius: 8}}>
      <span style={{color: C.amber}}>~/</span>{V.brand.handle}
    </div>
    <div style={{position: 'absolute', left: 0, top: 0, height: 8, width: `${(t / TOTAL_SEC) * 100}%`, background: C.cyan}} />
  </>
);

export const Explainer: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  return (
    <AbsoluteFill style={{...dotGrid(26, 0.07)}}>
      <Audio src={staticFile('audio/mix.wav')} />
      {V.scenes.filter((s) => t >= s.from && t < s.to).map((s, i) => {
        if (s.kind === 'shot') return <ShotView key={i} s={s} t={t} />;
        if (s.kind === 'arch') return <Arch key={i} t={t} from={s.from} />;
        if (s.kind === 'card') return <Card key={i} t={t} from={s.from} />;
        if (s.kind === 'steps') return <Steps key={i} t={t} from={s.from} />;
        if (s.kind === 'idcard') return <IdCard key={i} t={t} from={s.from} />;
        return <Cta key={i} t={t} from={s.from} />;
      })}
      <Hook t={t} />
      <Cover t={t} />
      <Stamps t={t} />
      <Glosses t={t} />
      <Chings t={t} />
      <Flashes t={t} />
      <Brand t={t} />
      <Subtitles t={t} />
    </AbsoluteFill>
  );
};
