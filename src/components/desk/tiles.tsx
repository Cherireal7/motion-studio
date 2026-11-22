import type {CSSProperties, ReactNode} from 'react';
import {Easing, Freeze, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Cutout, MapScene, Marked, Stamp} from '../../compositions/DocStory';
import type {DeskClusterItem, DeskTile, DeskTileOf, DeskWallItem} from '../../schemas/DeskStory';
import {DESK_AT, lerp, rideProgress, wallLandAt, type Box, type ClusterLayout, type Placed, type WallLayout, type WallTag} from '../../utils/desk';
import {lerpPt, routePoints} from '../../utils/route';
import {EditCredit} from '../EditCredit';
import {DOODLES} from './dressing';
import {has} from '../minimal/textures';
import {BrowserFrame, CARD, CREAM, Depth, F, INK, IndexCard, P3D, PhoneFrame, Pic, Scrawl, Sheet, Sticker, Tag, Tape, balanceLines, clamp, emsOf, fitSize, treatmentFilter, useClock, useDesk, type Pattern} from './kit';
import {ChatTile, ClipTile, KitTile, LabelWords, TerminalTile} from './tiles2';
import {VIGNETTES} from './vignettes';

// The eight kinds of tile. A tile draws itself in frame pixels: plain tiles in a box the size of the frame
// (what the camera sees while it holds on the tile), walls and clusters around their own centre. Everything
// that should have depth is a `Depth` layer; see the rules on that component.

type TP<T extends DeskTile['type']> = {readonly tile: DeskTileOf<T>; readonly p: Placed};
const ease = {...clamp, easing: Easing.out(Easing.cubic)} as const;

/** The frame-sized box in the middle of a plain tile. Children are placed in frame pixels. */
const View: React.FC<{readonly p: Placed; readonly children: ReactNode}> = ({p, children}) => {
	const {W, H} = useDesk();
	return <div style={{position: 'absolute', left: (p.w - W) / 2, top: (p.h - H) / 2, width: W, height: H, ...P3D}}>{children}</div>;
};
/** For walls and clusters: a zero-size box at the tile centre. Children are placed relative to it. */
const Centre: React.FC<{readonly p: Placed; readonly children: ReactNode}> = ({p, children}) => (
	<div style={{position: 'absolute', left: p.w / 2, top: p.h / 2, width: 0, height: 0, ...P3D}}>{children}</div>
);
const boxStyle = (b: Box): CSSProperties => ({left: b.x - b.w / 2, top: b.y - b.h / 2, width: b.w, height: b.h});

// ---------------------------------------------------------------------------------------------------
// title
// ---------------------------------------------------------------------------------------------------

const TitleTile: React.FC<TP<'title'>> = ({tile, p}) => {
	const {W, H, u, land, accent, stamp} = useDesk();
	const {t, pop} = useClock();
	const at = tile.at, hAt = tile.headingAt ?? at + DESK_AT.heading;
	const pic = tile.picture;
	const box = !pic ? null : land ? {x: W * 0.07, y: H * 0.14, w: W * 0.37, h: H * 0.6} : {x: W * 0.13, y: H * 0.125, w: W * 0.74, h: H * 0.315};
	const col = land ? {x: pic ? W * 0.5 : W * 0.1, w: pic ? W * 0.43 : W * 0.8, y: H * 0.1, h: H * 0.65} : {x: W * 0.07, w: W * 0.86, y: pic ? H * 0.452 : H * 0.12, h: pic ? H * 0.165 : H * 0.48};
	const big = u * (pic ? 17 : land ? 22 : 25);
	const oneLine = Boolean(pic) || emsOf(tile.heading) <= 5.2;
	const size = oneLine ? fitSize(tile.heading, col.w, big) : fitSize(tile.heading, col.w * 1.8, big);
	const hp = pop(hAt, 13, 140), kp = pop(hAt - 0.2, 200, 150);
	const line = interpolate(t, [hAt + 0.25, hAt + 0.7], [0, 1], ease);
	const align = land ? 'left' : 'center';
	return (
		<View p={p}>
			{box ? (
				<Depth z={26} style={{left: box.x, top: box.y}}>
					<Cutout src={pic?.src ?? ''} w={box.w} h={box.h} rotate={land ? -2.5 : -2} at={at - 0.55} focus={pic?.focus} label="Picture" treatment={pic?.treatment} tint={stamp} />
				</Depth>
			) : null}
			<Depth z={40} style={{left: col.x, top: col.y, width: col.w, height: col.h, display: 'flex', flexDirection: 'column', justifyContent: pic && !land ? 'flex-start' : 'center', alignItems: land ? 'flex-start' : 'center'}}>
				{tile.kicker ? <div style={{fontFamily: F.hand, fontWeight: 700, fontSize: u * (pic ? 5.4 : 7), lineHeight: 1, color: INK, rotate: '-3deg', opacity: kp, translate: `0 ${(1 - kp) * u * 1.5}px`, marginBottom: u * 0.4, alignSelf: land ? 'flex-start' : 'center', marginRight: land ? 0 : col.w * 0.3}}>{tile.kicker}</div> : null}
				<div style={{fontFamily: F.display, fontSize: size, lineHeight: 0.96, color: INK, letterSpacing: '0.01em', textAlign: align, whiteSpace: oneLine ? 'nowrap' : 'normal', textWrap: 'balance', opacity: Math.min(1, hp * 1.4), scale: interpolate(hp, [0, 1], [1.25, 1]), transformOrigin: land ? 'left center' : 'center'}}>{tile.heading}</div>
				<div style={{width: Math.min(col.w * 0.7, u * 46) * line, height: u * 0.9, background: stamp, marginTop: u * 1.1, rotate: '-1deg', borderRadius: u}} />
				{tile.sub ? <div style={{marginTop: u * 1.8, maxWidth: col.w}}><Marked text={tile.sub} mark={tile.mark} at={hAt + 0.45} accent={accent} size={pic ? 4.4 : 5.2} italic weight={400} align={align} /></div> : null}
			</Depth>
			{tile.stamp ? (
				<Depth z={74} style={box ? {left: box.x + box.w - u * 19, top: box.y + box.h - u * 4.5} : {left: land ? W * 0.62 : W * 0.5, top: land ? H * 0.68 : H * 0.54}}>
					<Stamp text={tile.stamp} at={tile.stampAt ?? at + DESK_AT.stamp} color={stamp} rotate={7} />
				</Depth>
			) : null}
			{tile.note ? (
				<Depth z={60} style={box ? {left: box.x - u * 1.5, top: box.y - u * 6.6} : {left: land ? W * 0.1 : W * 0.1, top: land ? H * 0.12 : H * 0.125}}>
					<Scrawl text={tile.note} at={tile.noteAt ?? at + DESK_AT.note} />
				</Depth>
			) : null}
		</View>
	);
};

// ---------------------------------------------------------------------------------------------------
// photo: a full-bleed print with depth
// ---------------------------------------------------------------------------------------------------

const cover: CSSProperties = {position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover'};

const PhotoTile: React.FC<TP<'photo'>> = ({tile, p}) => {
	const {W, H, u, land, accent, stamp} = useDesk();
	const {t, frame, fps, pop} = useClock();
	const s = t - tile.at;
	const enter = tile.enter ?? 'punch';
	const pic = tile.picture;
	const layered = has(pic.fg);
	// The slow motion inside the picture is already running when the camera lands and never stops.
	const grow = Math.min(12, Math.max(0, s + 0.9));
	const punch = enter === 'punch' ? interpolate(s, [-0.1, 0.22], [1.15, 1], ease) : 1;
	const f0 = frame - Math.round(tile.at * fps);
	const shake = enter === 'punch' && (f0 === 0 || f0 === 1) ? (f0 === 0 ? {x: u * 0.9, y: -u * 0.6} : {x: -u * 0.6, y: u * 0.4}) : {x: 0, y: 0};
	const rate = enter === 'none' ? 0 : enter === 'calm' ? 0.016 : 0.011;
	const slide = enter === 'none' ? 0 : W * 0.0022 * (grow - 2.5);
	// The plate behind is always overscanned, so neither its push nor its slide can show an edge; the subject
	// starts a touch larger than drawn and grows faster than the plate, which is what reads as depth.
	const bgScale = (layered ? 1.07 + rate * 0.3 * grow : 1.035 + rate * grow) * punch;
	const fgScale = (1.012 + rate * 1.3 * grow) * punch;
	const border = u * 1.2;
	const filter = treatmentFilter(pic.treatment);
	const focus = pic.focus ?? '50% 50%';
	const inner: CSSProperties = {position: 'absolute', left: border, top: border, width: p.w - border * 2, height: p.h - border * 2, overflow: 'hidden'};
	const ox = (p.w - W) / 2, oy = (p.h - H) / 2;
	const kAt = tile.kickerAt ?? tile.at + DESK_AT.kicker;
	const bottom = tile.kickerPosition === 'bottom';
	const kp = pop(kAt, 200, 120);
	const words = (tile.kicker ?? '').split(/\s+/).filter(Boolean);
	// big words: one line when they fit at full size, otherwise two or three lines of nearly equal width
	const kBig = u * (land ? 12 : 13.5), kEms = Math.max(2, emsOf(tile.kicker ?? '')), kFit = (W * 0.84) / kBig;
	const rows = balanceLines(words, kEms <= kFit ? 1 : kEms <= kFit * 1.9 ? 2 : 3);
	const kSize = Math.min(kBig, (W * 0.84) / Math.max(2, ...rows.map((r) => emsOf(r.join(' ')))));
	const kTop = bottom ? H * (land ? 0.47 : 0.425) : H * (land ? 0.09 : 0.105);
	return (
		<>
			<Depth z={6} style={{left: 0, top: 0, width: p.w, height: p.h, background: '#FBF9F3', boxShadow: `0 ${u * 1.6}px ${u * 5}px #0009`}}>
				<div style={{...inner, background: '#2a2925'}}>
					<Pic src={pic.src} label="Picture" focus={focus} filter={filter} tone="dark" style={{scale: bgScale, translate: `${-slide + shake.x}px ${shake.y}px`}} />
					<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 45%, transparent 50%, #00000066 100%)'}} />
				</div>
				<Tape w={12} rot={-41} style={{left: -u * 5.2, top: -u * 0.2}} />
				<Tape w={12} rot={39} style={{right: -u * 5.2, top: -u * 0.2}} />
			</Depth>
			{layered ? (
				<Depth z={90} fit style={{left: 0, top: 0, width: p.w, height: p.h}}>
					<div style={inner}>
						<Img src={staticFile(pic.fg as string)} style={{...cover, objectPosition: focus, scale: fgScale, translate: `${slide * 1.3 + shake.x * 1.6}px ${shake.y * 1.6}px`,
							filter: `${filter ? `${filter} ` : ''}drop-shadow(0 ${u * 0.9}px ${u * 3}px #00000059)`}} />
					</div>
				</Depth>
			) : null}
			{tile.kicker ? (
				<>
					{tile.kickerStyle === 'labels' ? null : <Depth z={104} fit style={{left: border, top: border, width: p.w - border * 2, height: p.h - border * 2, opacity: kp, pointerEvents: 'none',
						background: bottom ? `linear-gradient(180deg, transparent ${land ? 36 : 34}%, #00000085 ${land ? 52 : 46}%, #00000085 ${land ? 70 : 58}%, transparent ${land ? 84 : 70}%)` : 'linear-gradient(180deg, #000000c2 0%, #00000080 17%, transparent 38%)'}} />}
					<Depth z={132} fit style={{left: ox + W * 0.08, top: oy + kTop, width: W * 0.84, display: 'flex', flexDirection: 'column', alignItems: 'center', rotate: '-1.5deg'}}>
						{tile.kickerStyle === 'labels' ? <LabelWords text={tile.kicker} at={kAt} maxW={W * 0.84} big={u * (land ? 10 : 11.5)} /> : rows.map((row, r) => (
							<div key={r} style={{display: 'flex', gap: kSize * 0.22, whiteSpace: 'nowrap'}}>
								{row.map((word, k) => {
									const wp = pop(kAt + (rows.slice(0, r).reduce((sum, x) => sum + x.length, 0) + k) * 0.06, 12, 210);
									return <span key={k} style={{display: 'inline-block', fontFamily: F.display, fontSize: kSize, lineHeight: 0.98, letterSpacing: '0.01em', color: '#FFF9EC', textShadow: `0 ${u * 0.4}px ${u * 2}px #000c`, scale: interpolate(wp, [0, 1], [1.5, 1]), opacity: Math.min(1, wp * 2.2)}}>{word}</span>;
								})}
							</div>
						))}
						{tile.kickerStyle === 'labels' ? null : <div style={{width: u * 18 * interpolate(t, [kAt + 0.3, kAt + 0.7], [0, 1], ease), height: u * 0.9, background: accent, borderRadius: u, marginTop: u * 0.9, rotate: '0.6deg'}} />}
					</Depth>
				</>
			) : null}
			{tile.note ? (
				<Depth z={118} style={{left: ox + W * (tile.noteX ?? (land ? 0.06 : 0.08)), top: oy + H * (tile.noteY ?? (bottom ? (land ? 0.2 : 0.2) : land ? 0.66 : 0.55))}}>
					<Scrawl text={tile.note} at={tile.noteAt ?? tile.at + DESK_AT.note} color="#FFF9EC" halo="#000000b0" size={5} />
				</Depth>
			) : null}
			{tile.stamp ? (
				<Depth z={124} style={{left: ox + W * (tile.stampX ?? (land ? 0.72 : 0.56)), top: oy + H * (tile.stampY ?? (bottom ? (land ? 0.1 : 0.125) : land ? 0.62 : 0.545))}}>
					<Stamp text={tile.stamp} at={tile.stampAt ?? tile.at + DESK_AT.stamp} color={stamp} rotate={-6} />
				</Depth>
			) : null}
		</>
	);
};

// ---------------------------------------------------------------------------------------------------
// wall: the camera rides along things that land one after another
// ---------------------------------------------------------------------------------------------------

const WallItem: React.FC<{readonly item: DeskWallItem; readonly box: Box; readonly k: number; readonly landAt: number; readonly tag: WallTag; readonly tagW: number}> = ({item, box, k, landAt, tag, tagW}) => {
	const {u, stamp} = useDesk();
	const {pop} = useClock();
	const lp = pop(landAt, 13, 150);
	if (lp <= 0.001) return null;
	const filter = treatmentFilter(item.treatment);
	const beside = tag === 'left' || tag === 'right';
	const tagStyle: CSSProperties = beside ? {position: 'absolute', top: box.h * 0.36, ...(tag === 'right' ? {left: box.w + u * 3.5} : {right: box.w + u * 3.5})}
		: {position: 'absolute', top: box.h - u * 3.4, ...(tag === 'below-left' ? {left: -u * 2.2} : {right: -u * 2.2})};
	return (
		<>
			{/* it drops onto the paper: starts high above it and a little too big */}
			<Depth z={16 + (k % 3) * 5 + (1 - lp) * 110} style={{...boxStyle(box), rotate: `${box.rot + (1 - lp) * 7}deg`, scale: 1 + (1 - lp) * 0.18, opacity: Math.min(1, lp * 2.5)}}>
				{item.frame === 'browser' ? <BrowserFrame w={box.w} h={box.h} src={item.image} focus={item.focus} label={item.title} filter={filter} />
					: item.frame === 'phone' ? <PhoneFrame w={box.w} h={box.h} src={item.image} focus={item.focus} label={item.title} filter={filter} />
						: item.frame === 'card' ? <IndexCard w={box.w} h={box.h} title={item.title} sub={item.sub} n={k + 1} />
							: (
								<div style={{width: box.w, height: box.h, background: CARD, padding: u * 1.1, boxSizing: 'border-box', boxShadow: `0 ${u * 1.4}px ${u * 4}px #0006`}}>
									<div style={{position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#d9d2c2'}}><Pic src={item.image} focus={item.focus} label={item.title} filter={filter} /></div>
								</div>
							)}
				{item.frame === 'phone' ? null : <Tape w={item.frame === 'print' ? 11 : 9} rot={k % 2 === 0 ? -5 : 6} style={{left: k % 2 === 0 ? '10%' : '66%', top: -u * 1.7}} />}
				{item.frame === 'print' ? <Tape w={10} rot={k % 2 === 0 ? 5 : -4} style={{left: k % 2 === 0 ? '68%' : '8%', top: -u * 1.5}} /> : null}
				{item.frame === 'card' ? null : <div style={tagStyle}><Tag title={item.title} sub={item.sub} maxW={beside ? tagW : Math.max(box.w * 0.92, u * 30)} size={beside ? 7 : 6} rot={k % 2 === 0 ? -1.6 : 1.4} align={tag === 'left' ? 'right' : 'left'} /></div>}
			</Depth>
			{item.stamp ? (
				<Depth z={70} style={{left: box.x + box.w / 2 + u * 2, top: box.y - box.h / 2 - u * 2.6, width: 0, height: 0}}>
					<div style={{position: 'absolute', right: 0, top: 0}}><Stamp text={item.stamp} at={landAt + 0.3} color={stamp} rotate={k % 2 === 0 ? 6 : -6} size={3.5} /></div>
				</Depth>
			) : null}
		</>
	);
};

/** The dashed route from item to item, drawn up to the point under the camera, with an arrow head. */
const WallRoute: React.FC<{readonly p: Placed; readonly L: WallLayout}> = ({p, L}) => {
	const {u, stamp} = useDesk();
	const {t} = useClock();
	const {pts, stopIndex} = routePoints(L.items.map((b) => ({x: b.x, y: b.y})), 0.16);
	const g = rideProgress(p, t), k = Math.min(stopIndex.length - 2, Math.floor(g));
	const headF = lerp(stopIndex[k], stopIndex[k + 1], g - k);
	if (headF <= 0.5) return null;
	const head = lerpPt(pts, headF), back = lerpPt(pts, Math.max(0, headF - 2.5));
	const d = [...pts.slice(0, Math.floor(headF) + 1), head].map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' ');
	return (
		<Depth z={4}>
			<svg width={1} height={1} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
				<path d={d} fill="none" stroke={stamp} strokeWidth={u * 0.6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${u * 1.7} ${u * 1.6}`} />
				<g transform={`translate(${head.x} ${head.y}) rotate(${(Math.atan2(head.y - back.y, head.x - back.x) * 180) / Math.PI})`}>
					<path d={`M${-u * 2.4} ${-u * 1.7} L${u * 0.6} 0 L${-u * 2.4} ${u * 1.7}`} fill="none" stroke={stamp} strokeWidth={u * 0.7} strokeLinecap="round" strokeLinejoin="round" />
				</g>
			</svg>
		</Depth>
	);
};

const WallTile: React.FC<TP<'wall'>> = ({tile, p}) => {
	const {u, land, accent} = useDesk();
	const L = p.wall as WallLayout;
	return (
		<Centre p={p}>
			<WallRoute p={p} L={L} />
			{L.heading && tile.heading ? (
				<Depth z={34} style={{...boxStyle(L.heading), rotate: `${L.heading.rot}deg`, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
					<Marked text={tile.heading} mark={tile.mark} at={tile.at - 0.5} accent={accent} font={F.display} weight={400} lineHeight={0.98}
						size={Math.min(land ? 9 : 11.5, (L.heading.w * (L.axis === 'x' ? 1.9 : 1)) / (u * Math.max(3, emsOf(tile.heading))))} align={L.axis === 'x' ? 'right' : 'center'} />
				</Depth>
			) : null}
			{tile.items.map((item, k) => <WallItem key={k} item={item} box={L.items[k]} k={k} landAt={wallLandAt(p, k)} tag={L.tags[k]} tagW={L.tagW} />)}
		</Centre>
	);
};

// ---------------------------------------------------------------------------------------------------
// cluster: a grid of panels, each with a small animation
// ---------------------------------------------------------------------------------------------------

const Panel: React.FC<{readonly item: DeskClusterItem; readonly box: Box; readonly k: number; readonly at: number}> = ({item, box, k, at}) => {
	const {u, land, stamp} = useDesk();
	const {t, pop} = useClock();
	const s = t - at;
	const pad = u * 2.4;
	const stage = land ? {x: pad, y: pad, w: box.w * 0.6, h: box.h - pad * 2} : {x: pad, y: pad, w: box.w - pad * 2, h: box.h * 0.66};
	const text = land ? {x: stage.x + stage.w + u * 2.6, y: pad, w: box.w - stage.w - pad * 2 - u * 2.6, h: box.h - pad * 2} : {x: pad, y: stage.y + stage.h + u * 0.6, w: box.w - pad * 2, h: box.h - stage.h - pad * 2 - u * 0.6};
	const Vignette = VIGNETTES[item.vignette];
	const lp = pop(at - 0.15, 200, 150);
	const fs = Math.min(u * (land ? 8.4 : 8), (text.w * (land ? 1.9 : 1)) / Math.max(2.4, emsOf(item.label)));
	const sp = pop(at + 0.25, 9, 170);
	return (
		<Depth z={12} keep3d style={{...boxStyle(box), rotate: `${box.rot}deg`}}>
			<div style={{position: 'absolute', inset: 0, background: CARD, boxShadow: `0 ${u * 1.2}px ${u * 3.6}px #0005, 0 0 0 ${u * 0.14}px #0003`}}>
				<Tape w={12} rot={k % 2 === 0 ? -3 : 4} style={{left: k % 2 === 0 ? '8%' : '70%', top: -u * 1.7}} />
				<div style={{position: 'absolute', right: pad, bottom: pad * 0.6, fontFamily: F.mono, fontWeight: 700, fontSize: u * 2, letterSpacing: '0.1em', color: stamp, opacity: 0.8}}>{String(k + 1).padStart(2, '0')}</div>
			</div>
			<Depth z={10} style={{left: text.x, top: text.y, width: text.w, height: text.h, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: u * 0.5, opacity: interpolate(lp, [0, 1], [0.55, 1])}}>
				<div style={{fontFamily: F.display, fontSize: fs, lineHeight: 0.98, color: INK, letterSpacing: '0.01em', textWrap: 'balance', whiteSpace: land ? 'normal' : 'nowrap'}}>{item.label}</div>
				{item.note ? <div style={{fontFamily: F.hand, fontWeight: 700, fontSize: u * (land ? 4.2 : 4.4), lineHeight: 1.02, color: '#3d3a31', rotate: '-1.2deg', transformOrigin: 'left center', textWrap: 'balance'}}>{item.note}</div> : null}
			</Depth>
			{/* a panel the camera has not reached yet waits a little dimmed, in its starting state */}
			<Depth z={22} fit style={{left: stage.x, top: stage.y, width: stage.w, height: stage.h, opacity: interpolate(s, [-0.6, -0.15], [0.6, 1], clamp)}}>
				<Vignette w={stage.w} h={stage.h} s={s} item={item} />
			</Depth>
			{item.sticker && sp > 0.001 ? (
				<Depth z={96} fit style={{left: box.w - u * 9, top: u * 6, width: 0, height: 0}}>
					<div style={{position: 'absolute', width: u * 20, translate: '-50% -50%', rotate: `${8 + Math.sin(t * 1.8 + k) * 2.5 + (1 - sp) * -14}deg`, scale: interpolate(sp, [0, 1], [0.3, 1]), opacity: Math.min(1, sp * 3)}}>
						{has(item.sticker) ? <Img src={staticFile(item.sticker)} style={{display: 'block', width: '100%', filter: `drop-shadow(${u * 0.4}px 0 0 #fff) drop-shadow(${-u * 0.4}px 0 0 #fff) drop-shadow(0 ${u * 0.4}px 0 #fff) drop-shadow(0 ${-u * 0.4}px 0 #fff) drop-shadow(0 ${u * 0.9}px ${u * 1.3}px #0006)`}} />
							: <div style={{width: u * 20, height: u * 20, borderRadius: '50%', border: `${u * 0.4}px dashed #8d846f`, background: '#fbf8f0cc', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.hand, fontWeight: 700, fontSize: u * 3.6, color: '#6b6456', boxSizing: 'border-box'}}>sticker</div>}
					</div>
				</Depth>
			) : null}
		</Depth>
	);
};

const ClusterTile: React.FC<TP<'cluster'>> = ({tile, p}) => {
	const {u, land, accent} = useDesk();
	const L = p.cluster as ClusterLayout;
	return (
		<Centre p={p}>
			{L.heading && tile.heading ? (
				<Depth z={30} style={{...boxStyle(L.heading), display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
					<Marked text={tile.heading} mark={tile.mark} at={tile.at - 0.5} accent={accent} font={F.display} weight={400} lineHeight={1} align="left"
						size={Math.min(land ? 6.6 : 7.2, L.heading.w / (u * Math.max(3, emsOf(tile.heading))))} />
				</Depth>
			) : null}
			{tile.items.map((item, k) => <Panel key={k} item={item} box={L.panels[k]} k={k} at={p.times[k]} />)}
		</Centre>
	);
};

// ---------------------------------------------------------------------------------------------------
// stats, quote, map, end
// ---------------------------------------------------------------------------------------------------

const StatsTile: React.FC<TP<'stats'>> = ({tile, p}) => {
	const {W, H, u, land, accent, stamp} = useDesk();
	const {pop} = useClock();
	const n = tile.items.length;
	// one row in landscape and one column in portrait while they fit, then a grid: six make 3 x 2 or 2 x 3
	const cols = land ? (n <= 4 ? n : 3) : n <= 3 ? 1 : 2;
	const rows = Math.ceil(n / cols);
	const top = H * (tile.heading ? (land ? 0.225 : 0.195) : land ? 0.12 : 0.115), bottom = H * (land ? 0.765 : 0.618);
	const x0 = W * 0.06, gw = W * 0.88, cw = gw / cols, ch = (bottom - top) / rows;
	const wide = cols === 1 && !land; // one column in a tall frame: the number and its label sit side by side
	return (
		<View p={p}>
			{tile.heading ? (
				<Depth z={30} style={{left: x0, top: H * (land ? 0.095 : 0.112), width: gw}}>
					<Marked text={tile.heading} mark={tile.mark} at={tile.at - 0.4} accent={accent} size={land ? 6.2 : 6.6} align="left" />
				</Depth>
			) : null}
			{tile.items.map((it, k) => {
				const at = it.at ?? tile.at + DESK_AT.stat + k * DESK_AT.statStep;
				const sp = pop(at, 11, 210), lp = pop(at + 0.2, 200, 150);
				const c = k % cols, r = Math.floor(k / cols);
				// the number is as big as its cell allows: the stamp border and padding take about 0.46 em of the width
				const fs = Math.min(ch * (wide ? 0.62 : 0.55), u * (wide || rows === 1 ? 22 : 16.5), (cw * (wide ? 0.52 : 0.9)) / (emsOf(it.value) + 0.46));
				const ls = Math.min(u * (wide ? 6.6 : 5.2), ch * 0.21);
				return (
					<Depth key={k} z={40 + k * 5} style={{left: x0 + c * cw, top: top + r * ch, width: cw, height: ch, display: 'flex', flexDirection: wide ? 'row' : 'column', alignItems: 'center', justifyContent: wide && n > 2 ? 'flex-start' : 'center',
						gap: wide ? u * 3 : u * 0.9, paddingLeft: wide && n > 2 ? (k % 2) * u * 5 : 0, translate: wide ? undefined : `${((k * 7) % 3 - 1) * u * 0.9}px ${(k % 2 ? 1 : -1) * u * 0.5}px`, boxSizing: 'border-box'}}>
						{sp > 0.001 ? <div style={{fontFamily: F.display, fontSize: fs, lineHeight: 0.95, color: stamp, border: `${Math.max(u * 0.5, fs * 0.05)}px solid ${stamp}`, borderRadius: fs * 0.1, padding: `${fs * 0.05}px ${fs * 0.17}px 0`, background: '#f6f1e4',
							rotate: `${k % 2 ? 3 : -4}deg`, scale: interpolate(sp, [0, 1], [1.9, 1]), opacity: Math.min(1, sp * 1.6), boxShadow: `0 ${u * 0.5}px ${u * 1.4}px #0003`, whiteSpace: 'nowrap', flexShrink: 0}}>{it.value}</div> : <div style={{height: fs * 1.05}} />}
						<div style={{fontFamily: F.hand, fontWeight: 700, fontSize: ls, lineHeight: 1, color: INK, maxWidth: wide ? cw * 0.42 : cw * 0.94, textAlign: wide ? 'left' : 'center', opacity: lp, rotate: '-2deg', textWrap: 'balance'}}>{it.label}</div>
					</Depth>
				);
			})}
		</View>
	);
};

/**
 * A few big words that slam onto the sheet one after another and fill it. Every word is as wide as the sheet
 * allows (short words are capped so they do not eat the whole height), and they take turns: highlighter,
 * stamp box, underline. A small handwritten line can sit under each.
 */
const WordsTile: React.FC<TP<'words'>> = ({tile, p}) => {
	const {W, H, u, land, accent, stamp} = useDesk();
	const {t, pop} = useClock();
	const top = H * (tile.heading ? (land ? 0.215 : 0.19) : land ? 0.1 : 0.105), bottom = H * (land ? 0.765 : 0.622);
	const x0 = W * (land ? 0.09 : 0.07), gw = W * (land ? 0.82 : 0.86), avail = bottom - top, gap = u * 1.6;
	const wordW = land ? gw * 0.6 : gw;
	const noteOf = (fs: number) => Math.min(u * 6.2, Math.max(u * 4.4, fs * 0.25));
	const boxed = (k: number) => k % 3 === 1;
	// pass 1: as wide as the sheet, capped; pass 2: shrink everything together until the stack fits the height
	// in a wide frame every word gets the same share of the height, so a short word cannot crowd out the others
	const cap = land ? (avail / tile.items.length - gap) * 0.9 : u * 32;
	const raw = tile.items.map((it, k) => Math.min(cap, (wordW * (boxed(k) ? 0.88 : 0.97)) / Math.max(1.2, emsOf(it.text.toUpperCase()))));
	// a short word leaves room beside it: its note goes there (in a tall frame) instead of underneath
	const beside = tile.items.map((it, k) => land || (Boolean(it.note) && emsOf(it.text.toUpperCase()) * raw[k] < gw * 0.6));
	const rowH = (fs: number, k: number) => fs * (boxed(k) ? 1.06 : 0.92) + (!beside[k] && tile.items[k].note ? noteOf(fs) * 1.2 : 0) + gap;
	const total = raw.reduce((sum, fs, k) => sum + rowH(fs, k), 0);
	const shrink = Math.min(1, avail / total);
	const sizes = raw.map((fs) => fs * shrink);
	const slack = (avail - sizes.reduce((sum, fs, k) => sum + rowH(fs, k), 0)) / Math.max(1, tile.items.length);
	let y = top;
	return (
		<View p={p}>
			{tile.heading ? (
				<Depth z={30} style={{left: x0, top: H * (land ? 0.095 : 0.112), width: gw}}>
					<Marked text={tile.heading} mark={tile.mark} at={tile.at - 1.1} accent={accent} size={land ? 6.2 : 6.6} align="left" />
				</Depth>
			) : null}
			{tile.items.map((it, k) => {
				const fs = sizes[k], h = rowH(fs, k) + slack, rowTop = y;
				y += h;
				const at = it.at ?? tile.at + DESK_AT.stat + k * 0.6;
				const sp = pop(at, 11, 200), np = pop(at + 0.22, 200, 150);
				if (sp <= 0.001) return null;
				const kind = k % 3, right = !land && k % 2 === 1;
				const sweep = interpolate(t, [at + 0.04, at + 0.4], [0, 1], ease);
				const side = beside[k];
				const note = it.note ? <div style={{fontFamily: F.hand, fontWeight: 700, fontSize: side ? u * (land ? 5.4 : 6) : noteOf(fs), lineHeight: 1.04, color: '#3d3a31', opacity: np, translate: `0 ${(1 - np) * u}px`, rotate: '-1.5deg', margin: `0 ${u * 1.2}px`, whiteSpace: side ? 'normal' : 'nowrap', textWrap: 'balance', maxWidth: land ? gw * 0.36 : gw}}>{it.note}</div> : null;
				return (
					<Depth key={k} z={40 + k * 8} style={{left: x0, top: rowTop, width: gw, height: h, display: 'flex', flexDirection: side ? (right ? 'row-reverse' : 'row') : 'column', justifyContent: side ? 'flex-start' : 'center', alignItems: side ? 'center' : right ? 'flex-end' : 'flex-start', gap: side ? u * (land ? 4 : 3) : u * 0.5}}>
						<div style={{position: 'relative', flexShrink: 0, fontFamily: F.display, fontSize: fs, lineHeight: 0.92, letterSpacing: '0.01em', whiteSpace: 'nowrap', textTransform: 'uppercase', color: kind === 1 ? stamp : INK,
							rotate: `${right ? 1.5 : -1.7}deg`, scale: interpolate(sp, [0, 1], [1.7, 1]), opacity: Math.min(1, sp * 1.8), transformOrigin: right ? 'right center' : 'left center',
							...(kind === 1 ? {border: `${Math.max(u * 0.6, fs * 0.045)}px solid ${stamp}`, borderRadius: fs * 0.08, padding: `${fs * 0.07}px ${fs * 0.13}px 0`, background: '#f6f1e4', boxShadow: `0 ${u * 0.5}px ${u * 1.4}px #0003`} : {})}}>
							{kind === 0 ? <div style={{position: 'absolute', left: '-2.5%', top: '13%', width: `${105 * sweep}%`, height: '68%', background: accent, rotate: '-0.8deg', borderRadius: fs * 0.04}} /> : null}
							<span style={{position: 'relative'}}>{it.text}</span>
							{kind === 2 ? <div style={{position: 'absolute', left: 0, bottom: -fs * 0.05, width: `${100 * sweep}%`, height: Math.max(u * 0.9, fs * 0.07), background: stamp, borderRadius: u, rotate: '-0.6deg'}} /> : null}
						</div>
						{note}
					</Depth>
				);
			})}
		</View>
	);
};

/**
 * A checklist that is ticked off row by row and then holds: made to be paused and screenshotted, so it may
 * use the whole sheet (bring the camera here when the voice is nearly done; captions would sit on its rows).
 */
const ListTile: React.FC<TP<'list'> & {readonly credit?: string}> = ({tile, p, credit}) => {
	const {W, H, u, land, accent, stamp} = useDesk();
	const {pop} = useClock();
	const n = tile.items.length, cols = land ? 2 : 1, per = Math.ceil(n / cols);
	const top = H * (land ? 0.215 : 0.158), bottom = H * (land ? 0.85 : tile.credit || tile.footer ? 0.842 : 0.868);
	const rowH = Math.min(u * 11, (bottom - top) / per);
	const x0 = W * 0.045, colW = (W * 0.91) / cols;
	const tagW = colW * (land ? 0.2 : 0.205), tick = rowH * 0.44, textW = colW - tagW - tick - u * 3;
	const start = tile.rowsAt ?? tile.at + 0.1;
	const nameFs = Math.min(u * 5, rowH * 0.48), noteFs = Math.min(u * 3.3, rowH * 0.33);
	// a thin line runs down beside every group, from its label to its last row
	const groups = tile.items.map((it, k) => ({k, has: Boolean(it.group) || k % per === 0})).filter((g) => g.has).map((g, i, all) => ({from: g.k, to: Math.min((all[i + 1]?.k ?? n) - 1, (Math.floor(g.k / per) + 1) * per - 1)}));
	const done = start + n * 0.15 + 0.3;
	return (
		<View p={p}>
			<Depth z={30} style={{left: x0, top: H * (land ? 0.075 : 0.068), width: W * 0.91, display: 'flex', alignItems: 'flex-end', gap: u * 3}}>
				<Marked text={tile.heading} mark={tile.mark} at={tile.at - 0.9} accent={accent} font={F.display} weight={400} lineHeight={0.98} size={Math.min(land ? 9 : 9.6, (W * 0.62) / (u * Math.max(3, emsOf(tile.heading))))} align="left" />
				{tile.sub ? <div style={{marginBottom: u * 1.2}}><Scrawl text={tile.sub} at={tile.at + 0.2} arrow="right-down" size={land ? 4.4 : 4.8} /></div> : null}
			</Depth>
			{groups.map((g) => {
				const gp = pop(start + g.from * 0.15, 200, 120);
				const col = Math.floor(g.from / per);
				return gp <= 0.001 ? null : <Depth key={`g${g.from}`} z={33} style={{left: x0 + col * colW + tagW - u * 0.2, top: top + (g.from % per) * rowH + rowH * 0.16, width: u * 0.34, height: ((g.to - g.from + 1) * rowH - rowH * 0.32) * gp, background: stamp, borderRadius: u, opacity: 0.85}} />;
			})}
			{tile.items.map((it, k) => {
				const at = start + k * 0.15;
				const rp = pop(at, 16, 190), cp = pop(at + 0.08, 200, 170);
				if (rp <= 0.001) return null;
				const col = Math.floor(k / per), r = k % per;
				return (
					<Depth key={k} z={40} style={{left: x0 + col * colW, top: top + r * rowH, width: colW, height: rowH, display: 'flex', alignItems: 'center', opacity: Math.min(1, rp * 1.6), translate: `${(1 - rp) * u * 2.5}px 0`}}>
						<div style={{width: tagW, flexShrink: 0, textAlign: 'right', paddingRight: u * 1.7, boxSizing: 'border-box', fontFamily: F.cond, fontWeight: 700, fontSize: Math.min(u * 2.7, rowH * 0.28), letterSpacing: '0.1em', textTransform: 'uppercase', color: stamp, whiteSpace: 'nowrap'}}>{it.group ?? ''}</div>
						<svg width={tick} height={tick} viewBox="0 0 40 40" style={{flexShrink: 0, margin: `0 ${u * 1.5}px 0 ${u * 1.3}px`, overflow: 'visible'}}>
							<rect x={4} y={4} width={32} height={32} rx={5} fill="#fbf8f0" stroke={INK} strokeWidth={3} />
							<path d="M10 21 L18 29 L34 8" fill="none" stroke={stamp} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={42} strokeDashoffset={42 * (1 - cp)} />
						</svg>
						<div style={{minWidth: 0}}>
							<div style={{fontFamily: F.cond, fontWeight: 700, fontSize: fitSize(it.name, textW, nameFs, 0.5), lineHeight: 1.08, color: INK, whiteSpace: 'nowrap'}}>{it.name}</div>
							{it.note ? <div style={{fontFamily: F.sans, fontWeight: 500, fontSize: fitSize(it.note, textW, noteFs, 0.53), lineHeight: 1.18, color: '#4a463b', whiteSpace: 'nowrap'}}>{it.note}</div> : null}
						</div>
					</Depth>
				);
			})}
			{tile.credit || tile.footer ? (
				<Depth z={36} style={{left: 0, top: bottom + u * 1.2, width: W, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: u * 0.8}}>
					{tile.footer ? <div style={{fontFamily: F.hand, fontWeight: 700, fontSize: u * 4.2, lineHeight: 1, color: '#3d3a31', rotate: '-1.2deg', opacity: pop(done - 0.2, 200, 150)}}>{tile.footer}</div> : null}
					{tile.credit ? <EditCredit text={credit} from={done} color={INK} inline style={{fontSize: u * (land ? 2.6 : 3.2)}} /> : null}
				</Depth>
			) : null}
		</View>
	);
};

const QuoteTile: React.FC<TP<'quote'>> = ({tile, p}) => {
	const {W, H, u, land, accent} = useDesk();
	const {pop} = useClock();
	const q = pop(tile.at - 0.45, 12, 160);
	const size = Math.min(land ? 8.6 : 9, Math.max(5.2, (land ? 300 : 250) / Math.sqrt(Math.max(20, tile.text.length)) / 4.2));
	return (
		<View p={p}>
			<Depth z={36} style={{left: W * (land ? 0.14 : 0.08), top: H * (land ? 0.1 : 0.13), width: W * (land ? 0.72 : 0.84), height: H * (land ? 0.64 : 0.47), display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: u * 2.6}}>
				<div style={{fontFamily: F.serif, fontWeight: 900, fontSize: u * 30, lineHeight: 0.6, height: u * 12, color: accent, scale: q, opacity: q}}>“</div>
				<Marked text={tile.text} mark={tile.mark} at={tile.at - 0.3} accent={accent} underline size={size} color={CREAM} italic lineHeight={1.16} />
				{tile.attribution ? (
					<div style={{display: 'flex', alignItems: 'center', gap: u * 2, marginTop: u * 1.6}}>
						<div style={{width: u * 7, height: u * 0.4, background: CREAM, opacity: 0.6}} />
						<Marked text={tile.attribution} at={tile.at + 0.5} accent={accent} size={3.3} color={CREAM} font={F.cond} weight={600} />
					</div>
				) : null}
			</Depth>
		</View>
	);
};

/** The DocStory map ride, running on a clock that starts when the camera sets off for this tile. */
const MapTile: React.FC<TP<'map'>> = ({tile, p}) => {
	const {W, H, accent, stamp, line} = useDesk();
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const start = tile.at - p.travel;
	const scene = {type: 'map' as const, start: 0, map: tile.map, mapWidth: tile.mapWidth, mapHeight: tile.mapHeight,
		stops: tile.stops.map((st) => ({...st, at: st.at === undefined ? undefined : Math.max(0, st.at - start)})),
		dashed: tile.dashed ?? false, curve: tile.curve ?? 0.22, zoom: tile.zoom ?? 2.2, tilt: tile.tilt ?? 26, overview: tile.overview ?? true, follow: tile.follow, places: tile.places, region: tile.region};
	return (
		<Depth z={6} style={{left: (p.w - W) / 2, top: (p.h - H) / 2, width: W, height: H, scale: String(p.w / W), overflow: 'hidden'}}>
			<Freeze frame={Math.max(0, frame - Math.round(start * fps))}>
				<MapScene s={scene} c={{accent, stampColor: stamp, lineColor: line, len: Math.max(2, p.leave - start)}} />
			</Freeze>
		</Depth>
	);
};

const EndTile: React.FC<TP<'end'> & {readonly credit?: string}> = ({tile, p, credit}) => {
	const {W, H, u, land, accent, stamp} = useDesk();
	const {t, pop} = useClock();
	const at = tile.at;
	const pic = tile.picture;
	const box = !pic ? null : land ? {x: W * 0.08, y: H * 0.15, w: W * 0.33, h: H * 0.56} : {x: W * 0.15, y: H * 0.095, w: W * 0.7, h: H * 0.22};
	const col = land ? {x: pic ? W * 0.47 : W * 0.12, w: pic ? W * 0.46 : W * 0.76, y: H * 0.1, h: H * 0.65} : {x: W * 0.07, w: W * 0.86, y: pic ? H * 0.335 : H * 0.14, h: pic ? H * 0.4 : H * 0.46};
	const hp = pop(at - 0.05, 14, 150);
	const lineAt = tile.lineAt ?? at + DESK_AT.line;
	const align = land ? 'left' : 'center';
	return (
		<View p={p}>
			{box ? (
				<Depth z={26} style={{left: box.x, top: box.y}}>
					<Cutout src={pic?.src ?? ''} w={box.w} h={box.h} rotate={3} at={at - 0.5} focus={pic?.focus} label="Picture" treatment={pic?.treatment} tint={stamp} />
				</Depth>
			) : null}
			<Depth z={40} style={{left: col.x, top: col.y, width: col.w, height: col.h, display: 'flex', flexDirection: 'column', justifyContent: pic && !land ? 'flex-start' : 'center', alignItems: land ? 'flex-start' : 'center'}}>
				<div style={{fontFamily: F.display, fontSize: fitSize(tile.heading, col.w, u * (land ? 17 : pic ? 18 : 26)), lineHeight: 1, color: INK, whiteSpace: 'nowrap', opacity: Math.min(1, hp * 1.5), scale: interpolate(hp, [0, 1], [1.2, 1]), transformOrigin: land ? 'left center' : 'center'}}>{tile.heading}</div>
				{tile.sub ? <div style={{marginTop: u * 0.9}}><Marked text={tile.sub} at={at + 0.35} accent={accent} size={land ? 4.4 : 5} italic weight={400} align={align} /></div> : null}
				{tile.line ? <div style={{marginTop: u * 2.8}}><Marked text={tile.line} mark={tile.mark} at={lineAt} accent={accent} size={land ? 5.6 : 6.4} align={align} /></div> : null}
				{(tile.links ?? []).length ? (
					<div style={{display: 'flex', flexDirection: 'column', gap: u * 1.1, marginTop: u * 2.8, alignItems: land ? 'flex-start' : 'center'}}>
						{(tile.links ?? []).map((link, i) => {
							const lp = pop(lineAt + 0.45 + i * 0.25, 200, 150);
							return <div key={link} style={{fontFamily: F.mono, fontWeight: 700, fontSize: Math.min(u * (land ? 3.6 : 4.3), col.w / (Math.max(18, link.length) * 0.62)), color: INK, whiteSpace: 'nowrap', borderBottom: `${u * 0.35}px solid ${accent}`, paddingBottom: u * 0.3, opacity: lp, translate: `0 ${(1 - lp) * u * 1.5}px`}}>{link}</div>;
						})}
					</div>
				) : null}
				<EditCredit text={credit} from={at + 1.1} color={INK} inline style={{marginTop: u * 2.6, fontSize: u * (land ? 2.6 : 3.2)}} />
				{tile.credits ? <div style={{marginTop: u * 1.3, maxWidth: col.w, fontFamily: F.mono, fontSize: u * (land ? 1.7 : 1.85), lineHeight: 1.25, color: '#5E5A4E', textAlign: align, textWrap: 'balance', opacity: interpolate(t, [at + 1.3, at + 1.9], [0, 0.9], clamp)}}>{tile.credits}</div> : null}
			</Depth>
			{tile.note ? (
				<Depth z={60} style={box ? {left: box.x - u * 2, top: box.y - u * 6.4} : {left: W * 0.1, top: H * (land ? 0.1 : 0.115)}}>
					<Scrawl text={tile.note} at={tile.noteAt ?? at + DESK_AT.note} />
				</Depth>
			) : null}
		</View>
	);
};

// ---------------------------------------------------------------------------------------------------
// the tile on the desk
// ---------------------------------------------------------------------------------------------------

const PAPER: Record<DeskTile['type'], Pattern> = {title: 'plain', photo: 'plain', wall: 'grid', cluster: 'dots', stats: 'ruled', words: 'grid', list: 'plain', chat: 'ruled', terminal: 'dots', kit: 'grid', clip: 'plain', quote: 'plain', map: 'plain', end: 'plain'};

/** A paperclip over the top edge of a sheet. */
const Clip: React.FC<{readonly x: number}> = ({x}) => {
	const {u} = useDesk();
	return (
		<svg width={u * 5} height={u * 11} viewBox="0 0 50 110" style={{position: 'absolute', left: x, top: -u * 3.6, rotate: '8deg', overflow: 'visible', filter: `drop-shadow(0 ${u * 0.3}px ${u * 0.5}px #0005)`}}>
			<path d="M14 34 V84 a11 11 0 0 0 22 0 V22 a16 16 0 0 0 -32 0 V88 a21 21 0 0 0 42 0 V40" fill="none" stroke="#7f858c" strokeWidth={5} strokeLinecap="round" />
		</svg>
	);
};

/**
 * Quiet things in the bottom strip of a tall sheet, below the captions, so that part of the paper is not
 * bare: a taped scrap of grid or ruled paper and two pen marks. Which ones depends on the tile's position.
 */
const SheetDecor: React.FC<{readonly p: Placed; readonly dark: boolean}> = ({p, dark}) => {
	const {W, H, u, land} = useDesk();
	if (land) return null;
	const v = p.i % 3, left = v !== 1;
	const ink = dark ? CREAM : INK, line = '#27496d33';
	return (
		<Depth z={3} style={{left: (p.w - W) / 2, top: (p.h - H) / 2 + H * 0.82, width: W, height: H * 0.18, pointerEvents: 'none'}}>
			{dark ? null : (
				<div style={{position: 'absolute', left: W * (left ? 0.05 : 0.5), top: H * 0.035, width: W * 0.45, height: H * 0.115, rotate: `${left ? -4 : 3.5}deg`, backgroundColor: '#F6F2E7', boxShadow: `0 ${u * 0.6}px ${u * 2}px #0003`,
					backgroundImage: v === 2 ? `linear-gradient(${line} ${u * 0.18}px, transparent ${u * 0.18}px)` : `linear-gradient(${line} ${u * 0.16}px, transparent ${u * 0.16}px), linear-gradient(90deg, ${line} ${u * 0.16}px, transparent ${u * 0.16}px)`,
					backgroundSize: v === 2 ? `100% ${u * 4.4}px` : `${u * 3.4}px ${u * 3.4}px`}}>
					<Tape w={9} rot={left ? -8 : 7} style={{left: left ? '62%' : '10%', top: -u * 1.6}} />
				</div>
			)}
			<svg width={W} height={H * 0.18} viewBox={`0 0 ${W} ${H * 0.18}`} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: dark ? 0.3 : 0.45, filter: 'url(#desk-rough)'}}>
				<g transform={`translate(${W * (left ? 0.27 : 0.72)} ${H * 0.095}) rotate(${left ? -4 : 3.5}) scale(${(u * 13) / 100})`}>{DOODLES[['asterisk', 'ticks', 'scribble'][v]](1, dark ? CREAM : INK)}</g>
				<g transform={`translate(${W * (left ? 0.74 : 0.26)} ${H * 0.085}) rotate(${v * 31 - 20}) scale(${(u * 15) / 100})`}>{DOODLES[['spiral', 'cross', 'asterisk'][v]](1, ink)}</g>
				{dark ? null : <g transform={`translate(${W * (left ? 0.87 : 0.1)} ${H * 0.13}) scale(${(u * 17) / 100})`}>{DOODLES.ring(1, ink)}</g>}
			</svg>
		</Depth>
	);
};

/**
 * One tile lying on the desk: its sheet of paper (or the photo print), its content, its stickers. The tile
 * sits 2 px above the desk so the two never fight over the same plane.
 */
export const DeskTileView: React.FC<{readonly p: Placed; readonly credit?: string}> = ({p, credit}) => {
	const {W, H, u} = useDesk();
	const tile = p.tile;
	const long = p.stops.length > 1;
	// top-left corner of the view at the tile's first stop, inside the tile: stickers are placed from here
	const ox = p.w / 2 + p.stops[0].x - W / 2, oy = p.h / 2 + p.stops[0].y - H / 2;
	return (
		<div style={{position: 'absolute', left: p.cx - p.w / 2, top: p.cy - p.h / 2, width: p.w, height: p.h, transform: `translateZ(2px) rotate(${p.rot}deg)`, ...P3D}}>
			{tile.type === 'photo' || tile.type === 'clip' || tile.type === 'map' ? null : <Sheet w={p.w} h={p.h} tone={tile.type === 'quote' ? 'dark' : 'light'} pattern={tile.paper ?? PAPER[tile.type]} />}
			{tile.type === 'map' ? <div style={{position: 'absolute', inset: 0, background: CARD, boxShadow: `0 ${u * 1.4}px ${u * 5}px #0007`}} /> : null}
			{tile.type === 'photo' || tile.type === 'clip' || tile.type === 'map' || long ? null : (
				<Depth z={5} style={{left: 0, top: 0, width: p.w, height: 0}}>
					{p.i % 2 === 0 ? <Clip x={p.w * 0.14} /> : <Tape w={13} rot={-38} style={{left: -u * 4.4, top: u * 1.2}} />}
				</Depth>
			)}
			{tile.type === 'title' || tile.type === 'stats' || tile.type === 'words' || tile.type === 'chat' || tile.type === 'terminal' || tile.type === 'kit' || tile.type === 'end' || tile.type === 'quote' ? <SheetDecor p={p} dark={tile.type === 'quote'} /> : null}
			{tile.type === 'title' ? <TitleTile tile={tile} p={p} />
				: tile.type === 'photo' ? <PhotoTile tile={tile} p={p} />
					: tile.type === 'wall' ? <WallTile tile={tile} p={p} />
						: tile.type === 'cluster' ? <ClusterTile tile={tile} p={p} />
							: tile.type === 'stats' ? <StatsTile tile={tile} p={p} />
								: tile.type === 'words' ? <WordsTile tile={tile} p={p} />
									: tile.type === 'list' ? <ListTile tile={tile} p={p} credit={credit} />
										: tile.type === 'chat' ? <ChatTile tile={tile} p={p} />
											: tile.type === 'terminal' ? <TerminalTile tile={tile} p={p} />
												: tile.type === 'kit' ? <KitTile tile={tile} p={p} credit={credit} />
													: tile.type === 'clip' ? <ClipTile tile={tile} p={p} credit={credit} />
								: tile.type === 'quote' ? <QuoteTile tile={tile} p={p} />
									: tile.type === 'map' ? <MapTile tile={tile} p={p} />
										: <EndTile tile={tile} p={p} credit={credit} />}
			{(tile.stickers ?? []).map((s, k) => <Sticker key={k} s={s} at={tile.at} ox={ox} oy={oy} />)}
		</div>
	);
};
