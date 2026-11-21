import {Audio} from '@remotion/media';
import {useMemo} from 'react';
import {AbsoluteFill, type CalculateMetadataFunction, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {DynamicCaptions} from '../components/DynamicCaptions';
import {DeskSurface} from '../components/desk/dressing';
import {DeskFilters, DeskProvider, P3D, type Desk} from '../components/desk/kit';
import {DeskTileView} from '../components/desk/tiles';
import {has} from '../components/minimal/textures';
import {deskStorySchema, type DeskStoryProps} from '../schemas/DeskStory';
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

const Sound: React.FC<{readonly placed: readonly Placed[]; readonly gain: number}> = ({placed, gain}) => {
	const pick = sfxPicker();
	return <>{deskCues(placed).map((c, k) => <FxRaw key={k} at={c.at} name={pick(c.role)} volume={c.volume * gain} />)}</>;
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
	const desk: Desk = useMemo(() => ({W: width, H: height, u, land: width > height, P: Math.min(width, height) * 2.4, accent: p.accent, stamp: p.stampColor, line: p.lineColor ?? p.stampColor}),
		[width, height, u, p.accent, p.stampColor, p.lineColor]);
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
			<DynamicCaptions words={p.captions} accent={p.accent} overrides={overrides} tone={(t) => captionBackdrop(placed, t).tone} />
			{has(p.narration) ? <Audio src={staticFile(p.narration)} /> : null}
			{has(p.music) ? <Audio src={staticFile(p.music as string)} volume={(fr) => musicVolume * interpolate(fr, [0, fps, (p.duration - 2) * fps, p.duration * fps], [0, 1, 1, 0], clamp)} /> : null}
			{p.sfx ? <Sound placed={placed} gain={p.sfxVolume ?? 1} /> : null}
		</AbsoluteFill>
	);
};

export {deskStorySchema};
