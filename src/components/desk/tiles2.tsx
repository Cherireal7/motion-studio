import type {CSSProperties, ReactNode} from 'react';
import {Easing, Freeze, OffthreadVideo, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Marked, Stamp} from '../../compositions/DocStory';
import type {DeskTile, DeskTileOf} from '../../schemas/DeskStory';
import {DESK_AT, type Placed} from '../../utils/desk';
import {EditCredit} from '../EditCredit';
import {has} from '../minimal/textures';
import {CARD, Depth, F, INK, P3D, Pic, Placeholder, Scrawl, Tape, balanceLines, clamp, emsOf, fitSize, treatmentFilter, useClock, useDesk} from './kit';

// A second set of tiles, drawn in the same paper world but with their own furniture: a message thread, a
// terminal window, a kit of labelled cards and a film clip. Same rules as tiles.tsx: frame pixels inside a
// frame-sized View, and everything with depth is a `Depth` leaf.

type TP<T extends DeskTile['type']> = {readonly tile: DeskTileOf<T>; readonly p: Placed};
const ease = {...clamp, easing: Easing.out(Easing.cubic)} as const;
const View: React.FC<{readonly p: Placed; readonly children: ReactNode}> = ({p, children}) => {
	const {W, H} = useDesk();
	return <div style={{position: 'absolute', left: (p.w - W) / 2, top: (p.h - H) / 2, width: W, height: H, ...P3D}}>{children}</div>;
};

// ---------------------------------------------------------------------------------------------------
// chat: a message thread on a note pad
// ---------------------------------------------------------------------------------------------------

export const chatTimes = (tile: DeskTileOf<'chat'>): number[] => tile.messages.map((m, k) => m.at ?? tile.at + 0.25 + k * 0.95);

export const ChatTile: React.FC<TP<'chat'>> = ({tile, p}) => {
	const {W, H, u, land, accent, stamp} = useDesk();
	const {t, pop} = useClock();
	const times = chatTimes(tile);
	const hp = pop(tile.at - 0.7, 200, 150);
	const colX = W * (land ? 0.2 : 0.06), colW = W * (land ? 0.6 : 0.88);
	const size = u * (land ? 4.4 : 5.6);
	const av = u * (land ? 10 : 14.5);
	const typing = times.findIndex((at, k) => tile.messages[k].from === 'them' && t >= at - 0.55 && t < at);
	return (
		<View p={p}>
			<Depth z={34} style={{left: colX, top: H * (land ? 0.085 : 0.1), width: colW, display: 'flex', alignItems: 'center', gap: u * 2.2, opacity: hp, translate: `0 ${(1 - hp) * -u * 2}px`}}>
				<div style={{position: 'relative', width: av, height: av, flexShrink: 0, borderRadius: '50%', overflow: 'hidden', border: `${u * 0.5}px solid ${INK}`, background: '#d9d2c2', boxSizing: 'border-box'}}>
					<Pic src={tile.avatar} label="" focus={tile.avatarFocus ?? '50% 35%'} />
				</div>
				<div style={{minWidth: 0}}>
					<div style={{fontFamily: F.display, fontSize: fitSize(tile.name, colW - av - u * 4, u * (land ? 6.6 : 9.2)), lineHeight: 1, color: INK, whiteSpace: 'nowrap', letterSpacing: '0.01em'}}>{tile.name}</div>
					<div style={{display: 'flex', alignItems: 'center', gap: u * 0.9, marginTop: u * 0.5, fontFamily: F.hand, fontWeight: 700, fontSize: u * (land ? 3.8 : 4.8), lineHeight: 1, color: stamp}}>
						<span style={{width: u * 1.5, height: u * 1.5, borderRadius: '50%', background: stamp, opacity: 0.55 + 0.45 * Math.sin(t * 5)}} />
						{typing >= 0 ? tile.typing ?? 'typing…' : tile.status ?? 'online'}
					</div>
				</div>
			</Depth>
			<Depth z={30} style={{left: colX, top: H * (land ? 0.085 : 0.1) + av + u * 1.6, width: colW, height: u * 0.3, background: INK, opacity: 0.25 * hp}} />
			<Depth z={44} style={{left: colX, top: H * (land ? 0.085 : 0.1) + av + u * 4.4, width: colW, display: 'flex', flexDirection: 'column', gap: u * 2.6}}>
				{tile.messages.map((m, k) => {
					const at = times[k], mp = pop(at, 13, 190);
					const mine = m.from === 'me';
					const dots = !mine && typing === k;
					if (mp <= 0.001 && !dots) return null;
					const bubble: CSSProperties = {maxWidth: colW * 0.86, alignSelf: mine ? 'flex-end' : 'flex-start', background: mine ? accent : CARD, border: `${u * 0.4}px solid ${INK}`, boxShadow: `${u * 0.7}px ${u * 0.7}px 0 ${INK}`,
						borderRadius: mine ? `${u * 2.4}px ${u * 2.4}px ${u * 0.5}px ${u * 2.4}px` : `${u * 2.4}px ${u * 2.4}px ${u * 2.4}px ${u * 0.5}px`, padding: `${u * 1.7}px ${u * 2.8}px ${u * 1.9}px`, boxSizing: 'border-box',
						rotate: `${mine ? 0.8 : -0.8}deg`, transformOrigin: mine ? '100% 100%' : '0% 100%'};
					if (dots) return (
						<div key={k} style={{...bubble, display: 'flex', gap: u * 1.1, padding: `${u * 1.9}px ${u * 2.4}px`}}>
							{[0, 1, 2].map((d) => <span key={d} style={{width: u * 1.5, height: u * 1.5, borderRadius: '50%', background: INK, opacity: 0.45, translate: `0 ${Math.sin(t * 11 - d * 0.9) * u * 0.5}px`}} />)}
						</div>
					);
					const body = <div style={{...bubble, alignSelf: undefined, fontFamily: F.sans, fontWeight: 600, fontSize: size, lineHeight: 1.16, color: INK, textWrap: 'balance'}}>{m.text}</div>;
					// your own messages can carry your picture, on the outside edge
					return (
						<div key={k} style={{alignSelf: mine ? 'flex-end' : 'flex-start', display: 'flex', alignItems: 'flex-end', gap: u * 1.4, maxWidth: colW, scale: interpolate(mp, [0, 1], [0.55, 1]), opacity: Math.min(1, mp * 2), transformOrigin: mine ? '100% 100%' : '0% 100%'}}>
							{body}
							{mine && has(tile.avatarMe) ? (
								<div style={{position: 'relative', width: av * 0.78, height: av * 0.78, flexShrink: 0, borderRadius: '50%', overflow: 'hidden', border: `${u * 0.45}px solid ${INK}`, boxSizing: 'border-box', background: '#d9d2c2'}}>
									<Pic src={tile.avatarMe} label="" focus={tile.avatarMeFocus ?? '50% 30%'} />
								</div>
							) : null}
						</div>
					);
				})}
			</Depth>
			{tile.stamp ? (
				<Depth z={74} style={{left: W * (land ? 0.62 : 0.5), top: H * (land ? 0.66 : 0.535)}}>
					<Stamp text={tile.stamp} at={tile.stampAt ?? times[times.length - 1] + 0.5} color={stamp} rotate={-6} />
				</Depth>
			) : null}
		</View>
	);
};

// ---------------------------------------------------------------------------------------------------
// terminal: a big window that types what is asked for and shows a render running
// ---------------------------------------------------------------------------------------------------

const TYPE = 0.028; // seconds per typed character
type TermLine = DeskTileOf<'terminal'>['lines'][number];
const typed = (l: TermLine) => (l.kind ?? 'cmd') === 'cmd' || l.kind === 'say';
/** When every line starts: its own `at`, or right after the one before has finished. */
export const terminalTimes = (tile: DeskTileOf<'terminal'>): number[] => {
	let next = tile.at + 0.15;
	return tile.lines.map((l) => {
		const at = l.at ?? next;
		next = at + (typed(l) ? l.text.length * TYPE + 0.3 : 0.22);
		return at;
	});
};

export const TerminalTile: React.FC<TP<'terminal'>> = ({tile, p}) => {
	const {W, H, u, land, accent, stamp} = useDesk();
	const {t, pop} = useClock();
	const times = terminalTimes(tile);
	const zone = land ? {x: W * 0.14, y: H * 0.11, w: W * 0.72, h: H * 0.64} : {x: W * 0.05, y: H * 0.115, w: W * 0.9, h: H * 0.495};
	const wp = pop(tile.at - 0.75, 15, 150);
	const pad = u * 3, bar = u * 5;
	const pr = tile.progress;
	const wide = (s: string) => Array.from(s).reduce((n, ch) => n + (/[ሀ-᎟ⶀ-⷟]/u.test(ch) ? 1.75 : 1), 0);
	const longest = Math.max(16, ...tile.lines.map((l) => wide(l.text) + 2), pr ? Math.max(wide(pr.label), 20) : 0);
	const fs = Math.min(u * (land ? 3.8 : 5.4), (zone.w - pad * 2) / (longest * 0.602));
	const lh = fs * 1.55;
	// the window is as tall as what it will show (never taller than its zone) and sits a little above the middle
	const need = bar + pad * 1.6 + lh * (tile.lines.length + (pr ? 3.5 + (pr.done ? 1 : 0) : 0)) + u * 2;
	const winH = Math.min(zone.h, Math.max(zone.h * 0.5, need));
	const win = {x: zone.x, y: zone.y + (zone.h - winH) * 0.3, w: zone.w, h: winH};
	const GREEN = '#8fd694', DIM = '#b9b3a2', PAPER = '#f4efe2';
	const active = times.reduce((last, at, k) => (t >= at ? k : last), -1);
	const blink = Math.floor(t * 2.4) % 2 === 0;
	const prog = pr ? interpolate(t, [pr.at, pr.at + pr.seconds], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)}) : 0;
	const cells = 22, filled = Math.round(prog * cells);
	return (
		<View p={p}>
			<Depth z={38} style={{left: win.x, top: win.y, width: win.w, height: win.h, borderRadius: u * 1.8, overflow: 'hidden', background: '#16161a', boxShadow: `0 ${u * 1.8}px ${u * 5}px #0009, 0 0 0 ${u * 0.3}px #000`, scale: interpolate(wp, [0, 1], [0.92, 1]), opacity: Math.min(1, wp * 2), rotate: '-0.7deg'}}>
				<div style={{height: bar, background: '#26262c', display: 'flex', alignItems: 'center', gap: u * 1, padding: `0 ${u * 1.8}px`}}>
					{['#ff5f57', '#febc2e', '#28c840'].map((c) => <span key={c} style={{width: u * 1.5, height: u * 1.5, borderRadius: '50%', background: c}} />)}
					<span style={{marginLeft: u * 1.6, fontFamily: F.mono, fontSize: u * 2.2, color: '#8f8b80', whiteSpace: 'nowrap'}}>{tile.title ?? 'terminal'}</span>
				</div>
				<div style={{padding: `${pad * 0.8}px ${pad}px`, fontFamily: F.mono, fontSize: fs, lineHeight: `${lh}px`, color: PAPER, whiteSpace: 'pre'}}>
					{tile.lines.map((l, k) => {
						if (t < times[k]) return null;
						const kind = l.kind ?? 'cmd';
						const shown = typed(l) ? l.text.slice(0, Math.max(0, Math.floor((t - times[k]) / TYPE))) : l.text;
						const typingNow = typed(l) && shown.length < l.text.length;
						const cursor = k === active && (typingNow || blink) && !(pr && t >= pr.at);
						return (
							<div key={k} style={{height: lh, color: kind === 'out' ? DIM : kind === 'ok' ? GREEN : PAPER, opacity: typed(l) ? 1 : interpolate(t, [times[k], times[k] + 0.15], [0, 1], clamp)}}>
								<span style={{color: kind === 'cmd' ? GREEN : kind === 'say' ? accent : kind === 'ok' ? GREEN : DIM, fontWeight: 700}}>{kind === 'cmd' ? '$ ' : kind === 'say' ? '> ' : kind === 'ok' ? '✓ ' : '  '}</span>
								<span style={{fontWeight: kind === 'say' ? 700 : 400}}>{shown}</span>
								{cursor ? <span style={{display: 'inline-block', width: fs * 0.56, height: fs * 1.05, background: kind === 'say' ? accent : PAPER, verticalAlign: 'text-bottom', marginLeft: fs * 0.08}} /> : null}
							</div>
						);
					})}
					{pr && t >= pr.at ? (
						<>
							<div style={{height: lh * 0.5}} />
							<div style={{height: lh, color: DIM}}>{pr.label}</div>
							<div style={{height: lh, display: 'flex', alignItems: 'center', gap: fs * 0.7}}>
								<div style={{display: 'flex', gap: fs * 0.14}}>
									{Array.from({length: cells}, (_, c) => <span key={c} style={{width: (win.w - pad * 2) * 0.026, height: fs * 1.05, borderRadius: fs * 0.12, background: c < filled ? accent : '#3a3a42'}} />)}
								</div>
								<span style={{color: PAPER, fontWeight: 700}}>{Math.round(prog * 100)}%</span>
							</div>
							<div style={{height: lh, color: DIM}}>{`${Math.round(prog * pr.total)} / ${pr.total} ${pr.unit ?? 'frames'}`}</div>
							{prog >= 1 && pr.done ? <div style={{height: lh, color: GREEN, fontWeight: 700}}>{`✓ ${pr.done}`}</div> : null}
						</>
					) : null}
				</div>
			</Depth>
			{tile.note ? (
				<Depth z={62} style={{left: win.x + u * 2, top: win.y - u * 6.2}}>
					<Scrawl text={tile.note} at={tile.noteAt ?? tile.at + DESK_AT.note} />
				</Depth>
			) : null}
			{tile.stamp ? (
				<Depth z={76} style={{left: win.x + win.w - u * 2, top: win.y + win.h - u * 6, width: 0, height: 0}}>
					<div style={{position: 'absolute', right: 0, top: 0}}><Stamp text={tile.stamp} at={tile.stampAt ?? (pr ? pr.at + pr.seconds + 0.15 : tile.at + DESK_AT.stamp)} color={stamp} rotate={-5} /></div>
				</Depth>
			) : null}
		</View>
	);
};

// ---------------------------------------------------------------------------------------------------
// kit: a few labelled cards with drawn icons, dealt onto the sheet (a short "what you need" list)
// ---------------------------------------------------------------------------------------------------

type IconName = NonNullable<DeskTileOf<'kit'>['items'][number]['icon']>;
/** Line icons in a 100 x 100 box, drawn with the pen of the desk: ink outline, one accent fill. */
const ICONS: Record<IconName, (ink: string, accent: string) => ReactNode> = {
	spark: (ink, accent) => (<><path d="M50 8 L59 39 L92 50 L59 61 L50 92 L41 61 L8 50 L41 39 Z" fill={accent} stroke={ink} /><path d="M80 12 L83 22 L93 25 L83 28 L80 38 L77 28 L67 25 L77 22 Z" fill={ink} stroke="none" /></>),
	hex: (ink, accent) => (<><path d="M50 7 L88 28 V72 L50 93 L12 72 V28 Z" fill={accent} stroke={ink} /><path d="M38 40 V60 Q38 68 30 66 M52 62 Q60 68 66 62 Q70 54 60 50 Q51 46 55 39 Q61 33 68 39" fill="none" stroke={ink} /></>),
	film: (ink, accent) => (<><rect x="10" y="20" width="80" height="60" rx="6" fill={accent} stroke={ink} />{[30, 50, 70].map((y) => <g key={y}><rect x="15" y={y - 4} width="8" height="8" rx="1.5" fill={ink} stroke="none" /><rect x="77" y={y - 4} width="8" height="8" rx="1.5" fill={ink} stroke="none" /></g>)}<path d="M42 37 L64 50 L42 63 Z" fill={ink} stroke={ink} /></>),
	laptop: (ink, accent) => (<><rect x="20" y="20" width="60" height="42" rx="4" fill={accent} stroke={ink} /><path d="M8 78 L20 62 H80 L92 78 Z" fill="#fbf8f0" stroke={ink} /><path d="M40 71 H60" stroke={ink} /></>),
	wand: (ink, accent) => (<><path d="M14 88 L60 42" stroke={ink} strokeWidth={9} /><path d="M70 10 L75 26 L91 31 L75 36 L70 52 L65 36 L49 31 L65 26 Z" fill={accent} stroke={ink} /><path d="M30 20 L32 27 L39 29 L32 31 L30 38 L28 31 L21 29 L28 27 Z M86 60 L88 66 L94 68 L88 70 L86 76 L84 70 L78 68 L84 66 Z" fill={ink} stroke="none" /></>),
	tools: (ink, accent) => (<><path d="M18 84 L58 44" stroke={ink} strokeWidth={10} /><path d="M56 46 Q46 30 60 18 Q68 12 78 16 L66 28 L72 36 L84 24 Q88 34 82 42 Q70 54 56 46 Z" fill={accent} stroke={ink} /><path d="M70 86 L44 60 M82 74 L70 86 L76 92 L88 80 Z" fill="#fbf8f0" stroke={ink} /></>),
	terminal: (ink, accent) => (<><rect x="10" y="18" width="80" height="64" rx="7" fill={accent} stroke={ink} /><path d="M26 40 L40 50 L26 60 M48 62 H68" fill="none" stroke={ink} /></>),
	mic: (ink, accent) => (<><rect x="37" y="10" width="26" height="46" rx="13" fill={accent} stroke={ink} /><path d="M26 44 Q26 68 50 68 Q74 68 74 44 M50 68 V88 M36 88 H64" fill="none" stroke={ink} /></>),
	image: (ink, accent) => (<><rect x="10" y="18" width="80" height="64" rx="5" fill="#fbf8f0" stroke={ink} /><circle cx="34" cy="38" r="8" fill={accent} stroke={ink} /><path d="M14 76 L40 52 L56 66 L68 56 L86 76 Z" fill={accent} stroke={ink} /></>),
	heart: (ink, accent) => <path d="M50 86 C10 58 12 26 32 20 C42 17 50 26 50 32 C50 26 58 17 68 20 C88 26 90 58 50 86 Z" fill={accent} stroke={ink} />,
};

export const kitTimes = (tile: DeskTileOf<'kit'>): number[] => tile.items.map((it, k) => it.at ?? tile.at + 0.1 + k * 0.5);

export const KitTile: React.FC<TP<'kit'> & {readonly credit?: string}> = ({tile, p, credit}) => {
	const {W, H, u, land, accent, stamp} = useDesk();
	const {pop} = useClock();
	const n = tile.items.length, cols = land ? Math.min(n, n > 4 ? 3 : 2) : n > 3 ? 2 : 1, rows = Math.ceil(n / cols);
	const times = kitTimes(tile);
	const x0 = W * 0.055, gw = W * 0.89, gap = u * 2.4;
	const top = H * (land ? 0.225 : 0.19), bottom = H * (land ? 0.765 : 0.615);
	const cw = (gw - gap * (cols - 1)) / cols, ch = Math.min(u * 30, (bottom - top - gap * (rows - 1)) / rows);
	const icon = Math.min(ch * 0.6, cw * 0.26);
	return (
		<View p={p}>
			<Depth z={30} style={{left: x0, top: H * (land ? 0.085 : 0.085), width: gw, display: 'flex', alignItems: 'flex-end', gap: u * 3}}>
				<Marked text={tile.heading} mark={tile.mark} at={tile.at - 0.9} accent={accent} font={F.display} weight={400} lineHeight={0.98} size={Math.min(land ? 8.6 : 9.4, (gw * 0.66) / (u * Math.max(3, emsOf(tile.heading))))} align="left" />
				{tile.sub ? <div style={{marginBottom: u * 1.1}}><Scrawl text={tile.sub} at={tile.at + 0.1} arrow="right-down" size={land ? 4.2 : 4.6} /></div> : null}
			</Depth>
			{tile.items.map((it, k) => {
				const cp = pop(times[k], 12, 190);
				if (cp <= 0.001) return null;
				const c = k % cols, r = Math.floor(k / cols);
				const rot = ((k * 37) % 5 - 2) * 0.7;
				const textW = cw - icon - u * 6.4;
				return (
					<Depth key={k} z={38 + (k % 3) * 4 + (1 - cp) * 90} style={{left: x0 + c * (cw + gap), top: top + r * (ch + gap), width: cw, height: ch, rotate: `${rot + (1 - cp) * (k % 2 ? 9 : -9)}deg`, scale: interpolate(cp, [0, 1], [1.35, 1]), opacity: Math.min(1, cp * 2.2)}}>
						<div style={{position: 'absolute', inset: 0, background: CARD, border: `${u * 0.4}px solid ${INK}`, boxShadow: `${u * 0.9}px ${u * 0.9}px 0 ${INK}`, borderRadius: u * 1.2, display: 'flex', alignItems: 'center', gap: u * 2, padding: `0 ${u * 2}px`, boxSizing: 'border-box'}}>
							<div style={{position: 'relative', width: icon, height: icon, flexShrink: 0, borderRadius: u * 1, overflow: 'hidden'}}>
								{has(it.image) ? <Pic src={it.image} label="" focus={it.focus ?? '50% 40%'} />
									: <svg viewBox="0 0 100 100" width={icon} height={icon} style={{overflow: 'visible'}} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none">{ICONS[it.icon ?? 'spark'](INK, accent)}</svg>}
							</div>
							<div style={{minWidth: 0}}>
								<div style={{fontFamily: F.display, fontSize: fitSize(it.name, textW, Math.min(u * 6.6, ch * 0.3)), lineHeight: 1, color: INK, whiteSpace: 'nowrap', letterSpacing: '0.01em'}}>{it.name}</div>
								{it.note ? <div style={{marginTop: u * 0.5, fontFamily: F.hand, fontWeight: 700, fontSize: Math.min(u * 3.7, ch * 0.165), lineHeight: 1.02, color: '#3d3a31', textWrap: 'balance', maxWidth: textW}}>{it.note}</div> : null}
							</div>
						</div>
						{k % 2 === 0 ? <Tape w={9} rot={-6} style={{left: '12%', top: -u * 1.6}} /> : null}
						{it.tag ? <div style={{position: 'absolute', right: -u * 1.2, top: -u * 1.6, fontFamily: F.cond, fontWeight: 700, fontSize: u * 2.4, letterSpacing: '0.1em', textTransform: 'uppercase', color: stamp, background: '#f6f1e4', border: `${u * 0.4}px solid ${stamp}`, borderRadius: u * 0.6, padding: `${u * 0.2}px ${u * 1}px`, rotate: '6deg', opacity: pop(times[k] + 0.3, 12, 200)}}>{it.tag}</div> : null}
					</Depth>
				);
			})}
			{tile.credit ? (
				<Depth z={36} style={{left: 0, top: H * (land ? 0.8 : 0.875), width: W, display: 'flex', justifyContent: 'center'}}>
					<EditCredit text={credit} from={times[n - 1] + 0.6} color={INK} inline style={{fontSize: u * (land ? 2.6 : 3.2)}} />
				</Depth>
			) : null}
		</View>
	);
};

// ---------------------------------------------------------------------------------------------------
// clip: a full-bleed film print (a short video that plays once and holds its last frame)
// ---------------------------------------------------------------------------------------------------

/** Big overlay words as cut paper strips, one word each: the label-maker look. */
export const LabelWords: React.FC<{readonly text: string; readonly at: number; readonly maxW: number; readonly big: number}> = ({text, at, maxW, big}) => {
	const {u, accent} = useDesk();
	const {pop} = useClock();
	const words = text.split(/\s+/).filter(Boolean);
	const ems = Math.max(2, emsOf(text) + words.length * 0.5), fit = maxW / big;
	const rows = balanceLines(words, ems <= fit ? 1 : ems <= fit * 1.9 ? 2 : 3);
	const size = Math.min(big, maxW / Math.max(2, ...rows.map((r) => emsOf(r.join(' ')) + r.length * 0.62)));
	let i = 0;
	return (
		<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: size * 0.16}}>
			{rows.map((row, r) => (
				<div key={r} style={{display: 'flex', gap: size * 0.14, whiteSpace: 'nowrap'}}>
					{row.map((word) => {
						const k = i++;
						const wp = pop(at + k * 0.07, 12, 210);
						return <span key={k} style={{display: 'inline-block', fontFamily: F.display, fontSize: size, lineHeight: 1, letterSpacing: '0.01em', color: INK, background: k % 3 === 1 ? accent : '#FBF9F3', padding: `${size * 0.1}px ${size * 0.2}px ${size * 0.02}px`,
							boxShadow: `0 ${u * 0.5}px ${u * 1.4}px #0008`, rotate: `${((k * 37) % 7 - 3) * 0.9}deg`, scale: interpolate(wp, [0, 1], [1.6, 1]), opacity: Math.min(1, wp * 2.2)}}>{word}</span>;
					})}
				</div>
			))}
		</div>
	);
};

export const ClipTile: React.FC<TP<'clip'> & {readonly credit?: string}> = ({tile, p, credit}) => {
	const {W, H, u, land, accent, stamp} = useDesk();
	const {t, pop} = useClock();
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const s = t - tile.at;
	const border = u * 1.2;
	const inner: CSSProperties = {position: 'absolute', left: border, top: border, width: p.w - border * 2, height: p.h - border * 2, overflow: 'hidden'};
	const ox = (p.w - W) / 2, oy = (p.h - H) / 2;
	// the film starts a little before the camera lands, plays once (or `loops` times) and then holds its last frame
	const begin = Math.round((tile.at - 0.35) * fps), len = Math.max(1, Math.round((tile.length ?? 600) * fps) - 1);
	const played = Math.max(0, frame - begin), loops = tile.loops ?? 1;
	const k = played >= len * loops ? len : played % len;
	const grow = Math.min(12, Math.max(0, s + 0.9));
	const kAt = tile.kickerAt ?? tile.at + DESK_AT.kicker, kp = pop(kAt, 200, 120);
	const bottom = tile.kickerPosition === 'bottom';
	const kTop = bottom ? H * (land ? 0.47 : 0.425) : H * (land ? 0.09 : 0.105);
	const labels = tile.kickerStyle === 'labels';
	const words = (tile.kicker ?? '').split(/\s+/).filter(Boolean);
	const kBig = u * (land ? 12 : 13.5), kEms = Math.max(2, emsOf(tile.kicker ?? '')), kFit = (W * 0.84) / kBig;
	const rows = balanceLines(words, kEms <= kFit ? 1 : kEms <= kFit * 1.9 ? 2 : 3);
	const kSize = Math.min(kBig, (W * 0.84) / Math.max(2, ...rows.map((r) => emsOf(r.join(' ')))));
	return (
		<>
			<Depth z={6} style={{left: 0, top: 0, width: p.w, height: p.h, background: '#FBF9F3', boxShadow: `0 ${u * 1.6}px ${u * 5}px #0009`}}>
				<div style={{...inner, background: '#1d1c19'}}>
					{has(tile.video) ? (
						<Freeze frame={Math.round((tile.from ?? 0) * fps) + k}>
							<OffthreadVideo src={staticFile(tile.video)} muted style={{position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: tile.focus ?? '50% 50%', scale: 1.03 + 0.012 * grow, filter: treatmentFilter(tile.treatment)}} />
						</Freeze>
					) : <Placeholder label="Clip" tone="dark" />}
					<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 45%, transparent 50%, #00000066 100%)'}} />
				</div>
				<Tape w={12} rot={-41} style={{left: -u * 5.2, top: -u * 0.2}} />
				<Tape w={12} rot={39} style={{right: -u * 5.2, top: -u * 0.2}} />
			</Depth>
			{tile.kicker ? (
				<>
					{labels ? null : <Depth z={104} fit style={{left: border, top: border, width: p.w - border * 2, height: p.h - border * 2, opacity: kp, pointerEvents: 'none',
						background: bottom ? `linear-gradient(180deg, transparent ${land ? 36 : 34}%, #00000085 ${land ? 52 : 46}%, #00000085 ${land ? 70 : 58}%, transparent ${land ? 84 : 70}%)` : 'linear-gradient(180deg, #000000c2 0%, #00000080 17%, transparent 38%)'}} />}
					<Depth z={132} fit style={{left: ox + W * 0.08, top: oy + kTop, width: W * 0.84, display: 'flex', flexDirection: 'column', alignItems: 'center', rotate: '-1.5deg'}}>
						{labels ? <LabelWords text={tile.kicker} at={kAt} maxW={W * 0.84} big={u * (land ? 10 : 11.5)} /> : (
							<>
								{rows.map((row, r) => (
									<div key={r} style={{display: 'flex', gap: kSize * 0.22, whiteSpace: 'nowrap'}}>
										{row.map((word, i) => {
											const wp = pop(kAt + (rows.slice(0, r).reduce((sum, x) => sum + x.length, 0) + i) * 0.06, 12, 210);
											return <span key={i} style={{display: 'inline-block', fontFamily: F.display, fontSize: kSize, lineHeight: 0.98, letterSpacing: '0.01em', color: '#FFF9EC', textShadow: `0 ${u * 0.4}px ${u * 2}px #000c`, scale: interpolate(wp, [0, 1], [1.5, 1]), opacity: Math.min(1, wp * 2.2)}}>{word}</span>;
										})}
									</div>
								))}
								<div style={{width: u * 18 * interpolate(t, [kAt + 0.3, kAt + 0.7], [0, 1], ease), height: u * 0.9, background: accent, borderRadius: u, marginTop: u * 0.9, rotate: '0.6deg'}} />
							</>
						)}
					</Depth>
				</>
			) : null}
			{(tile.labels ?? []).map((l, i) => (
				<Depth key={i} z={118 + i * 3} style={{left: ox + W * l.x, top: oy + H * l.y}}>
					<Scrawl text={l.text} at={l.at ?? tile.at + DESK_AT.note + i * 0.4} color="#FFF9EC" halo="#000000b0" size={5.6} arrow={l.arrow ?? 'right-down'} />
				</Depth>
			))}
			{tile.stamp ? (
				<Depth z={126} style={{left: ox + W * (tile.stampX ?? (land ? 0.72 : 0.56)), top: oy + H * (tile.stampY ?? (land ? 0.62 : 0.545))}}>
					<Stamp text={tile.stamp} at={tile.stampAt ?? tile.at + DESK_AT.stamp} color={stamp} rotate={-6} />
				</Depth>
			) : null}
			{tile.credit ? (
				<Depth z={128} style={{left: ox, top: oy + H * (land ? 0.9 : 0.885), width: W, display: 'flex', justifyContent: 'center'}}>
					<EditCredit text={credit} from={tile.at + 1.4} color="#FFF9EC" inline style={{fontSize: u * (land ? 2.6 : 3.2), textShadow: '0 0 12px #000'}} />
				</Depth>
			) : null}
		</>
	);
};

