import {Audio} from '@remotion/media';
import {useMemo} from 'react';
import type {CSSProperties} from 'react';
import {AbsoluteFill, type CalculateMetadataFunction, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {DynamicCaptions} from '../components/DynamicCaptions';
import {DeskSurface} from '../components/desk/dressing';
import {CARD, DeskFilters, DeskProvider, F, INK, P3D, type Desk} from '../components/desk/kit';
import {DeskTileView} from '../components/desk/tiles';
import {has} from '../components/minimal/textures';
import {deskStorySchema, type DeskBubble, type DeskPeek, type DeskStoryProps} from '../schemas/DeskStory';
import {sfxPicker} from '../theme/sfx';
import type {CaptionOverride} from '../utils/captionPlan';
import {cameraAt, captionBackdrop, deskCues, deskDressing, isVisible, layoutDesk, type Doodle, type Placed} from '../utils/desk';
import {FxRaw} from './DocStory';

export const calculateDeskStoryMetadata: CalculateMetadataFunction<DeskStoryProps> = ({props}) => ({fps: 30, durationInFrames: Math.round(props.duration * 30)});

const KRAFT = '#CDBFA2';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/**
 * The desk seen through the camera. The world is drawn in frame pixels; the camera is one transform on it:
 * lean (rotateX / rotateY under a perspective), zoom, roll, then the move to the camera position. Only the
 * tiles that can be in view are mounted, plus the next one a little early so its pictures are ready.
 */
const World: React.FC<{readonly placed: readonly Placed[]; readonly doodles: readonly Doodle[]; readonly desk: string; readonly credit?: string; readonly P: number; readonly blur: number}> = ({placed, doodles, desk, credit, P, blur}) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const t = frame / fps;
	const f = {w: width, h: height};
	const cam = cameraAt(placed, t, f);
	const next = placed[cam.cur + 1];
	const shown = placed.filter((p) => p.i === cam.cur || isVisible(p, cam, f) || (next !== undefined && p.i === next.i && t > next.at - next.travel - 1.2));
	// Motion blur for the moves between tiles: one blur along x and y, as long as a fraction of the distance
	// the picture travels in this frame. Anything slower than about 30 px a frame (holding, a wall ride, a
	// hop between panels) is left pixel-sharp.
	const along = (v: number) => Math.max(0, Math.abs(v) / fps - 30) * 0.12 * blur;
	const sx = along(cam.vx), sy = along(cam.vy);
	const smear = sx + sy > 0.5;
	return (
		<AbsoluteFill style={{filter: smear ? 'url(#desk-smear)' : undefined}}>
			{smear ? (
				<svg width="0" height="0" style={{position: 'absolute'}} aria-hidden>
					<filter id="desk-smear" x="-6%" y="-6%" width="112%" height="112%"><feGaussianBlur in="SourceGraphic" stdDeviation={`${sx.toFixed(2)} ${sy.toFixed(2)}`} /></filter>
				</svg>
			) : null}
			<AbsoluteFill style={{perspective: P, perspectiveOrigin: '50% 50%'}}>
				<div style={{position: 'absolute', left: width / 2, top: height / 2, width: 0, height: 0, ...P3D,
					transform: `rotateX(${cam.tiltX.toFixed(4)}deg) rotateY(${cam.tiltY.toFixed(4)}deg) scale(${cam.zoom.toFixed(5)}) rotate(${(-cam.roll).toFixed(4)}deg) translate(${(-cam.x).toFixed(2)}px, ${(-cam.y).toFixed(2)}px)`}}>
					<DeskSurface cam={cam} placed={placed} doodles={doodles} color={desk} t={t} />
					{shown.map((p) => <DeskTileView key={p.i} p={p} credit={credit} />)}
				</div>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

/** What sits between the world and the spoken-word captions: a dark scrim over photos, a paper band where things pass under the captions. */
const CaptionBackdrop: React.FC<{readonly placed: readonly Placed[]}> = ({placed}) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const b = captionBackdrop(placed, frame / fps);
	const land = width > height;
	return (
		<>
			{b.dark > 0.001 ? <AbsoluteFill style={{opacity: b.dark, background: land ? 'linear-gradient(180deg, transparent 64%, #00000094 82%, #000000a8 100%)' : 'linear-gradient(180deg, transparent 54%, #00000085 65%, #00000085 82%, #00000060 100%)'}} /> : null}
			{b.paper > 0.001 ? <AbsoluteFill style={{opacity: b.paper, background: land ? 'linear-gradient(180deg, transparent 71%, #EFEAE0cc 80%, #EFEAE0cc 100%)' : 'linear-gradient(180deg, transparent 58%, #EFEAE0c7 64.5%, #EFEAE0c7 80%, transparent 87%)'}} /> : null}
		</>
	);
};

/**
 * Cut-outs that lean in from an edge of the screen for a moment and duck out again. They live outside the
 * desk (screen space, under the captions), so they read as someone watching the film with you: a running gag.
 */
const Peeks: React.FC<{readonly peeks: readonly DeskPeek[]}> = ({peeks}) => {
	const frame = useCurrentFrame();
	const {fps, width: W, height: H} = useVideoConfig();
	const t = frame / fps, u = Math.min(W, H) / 100;
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			{peeks.map((pk, k) => {
				if (!has(pk.src) || t < pk.at - 0.05 || t > pk.until + 0.7) return null;
				const comeIn = spring({frame: frame - Math.round(pk.at * fps), fps, config: {damping: 11, stiffness: 150}});
				const goOut = spring({frame: frame - Math.round(pk.until * fps), fps, config: {damping: 200, stiffness: 170}});
				const show = comeIn * (1 - goOut);
				if (show <= 0.001) return null;
				const side = pk.side ?? 'bottom-right', w = (pk.w ?? 0.4) * W, sink = (pk.sink ?? 0.2) * 100;
				const wiggle = Math.sin(t * 2.1 + k * 1.7) * 2.2, e = u * 0.4;
				const edge = pk.outline === false ? '' : `drop-shadow(${e}px 0 0 #fff) drop-shadow(${-e}px 0 0 #fff) drop-shadow(0 ${e}px 0 #fff) drop-shadow(0 ${-e}px 0 #fff) `;
				// hidden = pushed right past its edge; in = all of it inside the frame except the part that stays sunk
				const away = (1 - show) * (104 - sink) + sink;
				const place: CSSProperties = side === 'left' ? {left: 0, top: (pk.y ?? 0.5) * H, translate: `${-away}% -50%`, transformOrigin: '0% 50%'}
					: side === 'right' ? {right: 0, top: (pk.y ?? 0.5) * H, translate: `${away}% -50%`, transformOrigin: '100% 50%'}
						: {bottom: 0, ...(side === 'bottom-left' ? {left: W * 0.03} : {right: W * 0.03}), translate: `0 ${away}%`, transformOrigin: '50% 100%'};
				return <Img key={k} src={staticFile(pk.src)} style={{position: 'absolute', width: w, ...place, rotate: `${(pk.rot ?? 0) + wiggle}deg`, filter: `${edge}drop-shadow(0 ${u * 0.9}px ${u * 1.6}px #0007)`}} />;
			})}
		</AbsoluteFill>
	);
};

/**
 * Message bubbles that slide in from the side of the screen and leave again: someone reacting to the film
 * while it plays. Screen space, like the peeks, so they do not move with the camera.
 */
const Bubbles: React.FC<{readonly bubbles: readonly DeskBubble[]}> = ({bubbles}) => {
	const frame = useCurrentFrame();
	const {fps, width: W, height: H} = useVideoConfig();
	const t = frame / fps, u = Math.min(W, H) / 100;
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			{bubbles.map((b, k) => {
				if (t < b.at - 0.05 || t > b.until + 0.7) return null;
				const comeIn = spring({frame: frame - Math.round(b.at * fps), fps, config: {damping: 12, stiffness: 170}});
				const goOut = spring({frame: frame - Math.round(b.until * fps), fps, config: {damping: 200, stiffness: 170}});
				const show = comeIn * (1 - goOut);
				if (show <= 0.001) return null;
				const right = (b.side ?? 'right') === 'right', av = u * 9.5;
				return (
					<div key={k} style={{position: 'absolute', top: (b.y ?? 0.5) * H, ...(right ? {right: W * 0.035} : {left: W * 0.035}), translate: `${(right ? 1 : -1) * (1 - show) * 125}% -50%`, display: 'flex', flexDirection: right ? 'row-reverse' : 'row',
						alignItems: 'flex-end', gap: u * 1.3, rotate: `${(right ? -1.5 : 1.5) + Math.sin(t * 2 + k) * 0.8}deg`, filter: `drop-shadow(0 ${u * 0.8}px ${u * 1.6}px #0006)`}}>
						{has(b.avatar) ? (
							<div style={{position: 'relative', width: av, height: av, flexShrink: 0, borderRadius: '50%', overflow: 'hidden', border: `${u * 0.45}px solid ${INK}`, boxSizing: 'border-box', background: '#d9d2c2'}}>
								<Img src={staticFile(b.avatar as string)} style={{position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 35%'}} />
							</div>
						) : null}
						<div style={{display: 'flex', flexDirection: 'column', alignItems: right ? 'flex-end' : 'flex-start', gap: u * 0.3}}>
							{b.name ? <div style={{fontFamily: F.hand, fontWeight: 700, fontSize: u * 3.4, lineHeight: 1, color: '#FFF9EC', textShadow: '0 0 8px #000, 0 0 3px #000', margin: `0 ${u * 1.2}px`}}>{b.name}</div> : null}
							<div style={{background: CARD, border: `${u * 0.4}px solid ${INK}`, boxShadow: `${u * 0.7}px ${u * 0.7}px 0 ${INK}`, borderRadius: right ? `${u * 2.4}px ${u * 2.4}px ${u * 0.5}px ${u * 2.4}px` : `${u * 2.4}px ${u * 2.4}px ${u * 2.4}px ${u * 0.5}px`,
								padding: `${u * 1.1}px ${u * 2.1}px ${u * 1.3}px`, fontFamily: F.sans, fontWeight: 700, fontSize: u * 4.4, lineHeight: 1.1, color: INK, whiteSpace: 'nowrap'}}>{b.text}</div>
						</div>
					</div>
				);
			})}
		</AbsoluteFill>
	);
};

const Sound: React.FC<{readonly placed: readonly Placed[]; readonly peeks: readonly DeskPeek[]; readonly bubbles: readonly DeskBubble[]; readonly gain: number}> = ({placed, peeks, bubbles, gain}) => {
	const pick = sfxPicker();
	const cues = [...deskCues(placed), ...peeks.map((pk) => ({at: pk.at, role: 'pin' as const, volume: 0.14})), ...bubbles.map((b) => ({at: b.at, role: 'text' as const, volume: 0.15}))].sort((a, b) => a.at - b.at);
	return <>{cues.map((c, k) => <FxRaw key={k} at={c.at} name={pick(c.role)} volume={c.volume * gain} />)}</>;
};

/**
 * One continuous take over a paper desk. Every scene is a tile lying on the desk; the camera glides from
 * tile to tile (eased, with a zoom dip and a 3D lean into the move), holds with a slow push, and never cuts.
 * Captions, their backdrop and the sound sit in screen space on top.
 */
export const DeskStory: React.FC<DeskStoryProps> = (p) => {
	const {fps, width, height} = useVideoConfig();
	const f = useMemo(() => ({w: width, h: height}), [width, height]);
	const placed = useMemo(() => layoutDesk(p.tiles, f, p.duration), [p.tiles, f, p.duration]);
	const doodles = useMemo(() => deskDressing(placed, f), [placed, f]);
	const u = Math.min(width, height) / 100;
	const desk: Desk = useMemo(() => ({W: width, H: height, u, land: width > height, P: Math.min(width, height) * 2.4, accent: p.accent, stamp: p.stampColor, line: p.lineColor ?? p.stampColor, face: p.creditPicture}),
		[width, height, u, p.accent, p.stampColor, p.lineColor, p.creditPicture]);
	// A line of more than four words is set in the compact look: the voice may be fast, and a big stacked
	// line of five or six words cannot be read before the next one arrives.
	const overrides = useMemo(() => {
		const count = new Map<number, number>();
		for (const w of p.captions) count.set(w.cue, (count.get(w.cue) ?? 0) + 1);
		const auto: Record<string, CaptionOverride> = {};
		[...count.values()].forEach((n, i) => {
			if (n > 4) auto[String(i)] = {look: 'inline'};
		});
		return {...auto, ...p.captionOverrides};
	}, [p.captions, p.captionOverrides]);
	const musicVolume = p.musicVolume ?? 0.4;
	return (
		<AbsoluteFill style={{backgroundColor: p.desk ?? KRAFT, overflow: 'hidden'}}>
			<DeskFilters tint={p.stampColor} />
			<DeskProvider value={desk}>
				<World placed={placed} doodles={doodles} desk={p.desk ?? KRAFT} credit={p.credit} P={desk.P} blur={p.motionBlur ?? 0.3} />
			</DeskProvider>
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, transparent 58%, #00000026 100%)', pointerEvents: 'none'}} />
			{p.captions.length > 0 ? <CaptionBackdrop placed={placed} /> : null}
			{p.peeks?.length ? <Peeks peeks={p.peeks} /> : null}
			{p.bubbles?.length ? <Bubbles bubbles={p.bubbles} /> : null}
			<DynamicCaptions words={p.captions} accent={p.accent} overrides={overrides} tone={(t) => captionBackdrop(placed, t).tone} />
			{has(p.narration) ? <Audio src={staticFile(p.narration)} /> : null}
			{has(p.music) ? <Audio src={staticFile(p.music as string)} volume={(fr) => musicVolume * interpolate(fr, [0, fps, (p.duration - 2) * fps, p.duration * fps], [0, 1, 1, 0], clamp)} /> : null}
			{p.sfx ? <Sound placed={placed} peeks={p.peeks ?? []} bubbles={p.bubbles ?? []} gain={p.sfxVolume ?? 1} /> : null}
		</AbsoluteFill>
	);
};

export {deskStorySchema};
