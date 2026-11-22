import {AbsoluteFill, Audio, type CalculateMetadataFunction, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {AnimatedText} from '../components/AnimatedText';
import {DynamicCaptions} from '../components/DynamicCaptions';
import {EditCredit} from '../components/EditCredit';
import {BoxedText, Cutout, Paper} from '../components/vox';
import {timelineSchema, type TimelineClip, type TimelineProps} from '../schemas/Timeline';
import {duckGain} from '../utils/duck';
import {gradeTables, isGraded} from '../utils/grade';
import {keyValue} from '../utils/keys';
import {useUnit} from '../utils/layout';

export const calculateTimelineMetadata: CalculateMetadataFunction<TimelineProps> = ({props}) => ({
	fps: 30,
	durationInFrames: Math.max(1, Math.round(props.duration * 30)),
});

/** Full URLs (the app's preview) are used as they are; anything else is a file in public/. */
const url = (src: string) => (/^[a-z][a-z0-9+.-]*:/i.test(src) ? src : staticFile(src));
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const Media: React.FC<{readonly c: Extract<TimelineClip, {kind: 'video' | 'image'}>; readonly muted: boolean}> = ({c, muted}) => {
	const frame = useCurrentFrame();
	const {durationInFrames, fps} = useVideoConfig();
	const at = frame / fps;
	const k = c.keys ?? {};
	const scale = keyValue(k.scale, at, c.scale) * (1 + c.zoom * (frame / Math.max(1, durationInFrames)));
	const graded = isGraded(c);
	const fid = `grade-${c.id.replace(/[^A-Za-z0-9_-]/g, '')}`;
	const tables = graded ? gradeTables(c) : null;
	const style = {width: '100%', height: '100%', objectFit: c.fit, opacity: keyValue(k.opacity, at, c.opacity), transform: `translate(${keyValue(k.x, at, c.x)}%, ${keyValue(k.y, at, c.y)}%) scale(${scale})`, filter: graded ? `url(#${fid})` : undefined} as const;
	const framed = c.frame && c.frame !== 'none';
	const picture = c.kind === 'image' ? <Img src={url(c.src)} style={framed ? {width: '100%', height: '100%', objectFit: 'cover', filter: style.filter} : style} />
		: <OffthreadVideo src={url(c.src)} transparent={/\.(webm|mov)$/i.test(c.src)} startFrom={Math.round(c.in * fps)} volume={muted ? 0 : c.volume} muted={muted || c.volume === 0} style={framed ? {width: '100%', height: '100%', objectFit: 'cover', filter: style.filter} : style} />;
	return (
		<AbsoluteFill>
			{tables ? (
				<svg width={0} height={0} style={{position: 'absolute'}} aria-hidden>
					<filter id={fid} colorInterpolationFilters="sRGB" x="0" y="0" width="1" height="1">
						<feComponentTransfer>
							<feFuncR type="table" tableValues={tables.r.join(' ')} />
							<feFuncG type="table" tableValues={tables.g.join(' ')} />
							<feFuncB type="table" tableValues={tables.b.join(' ')} />
						</feComponentTransfer>
						<feColorMatrix type="saturate" values={String(tables.saturate)} />
					</filter>
				</svg>
			) : null}
			{framed ? (
				<Cutout frame={c.frame as 'tape' | 'polaroid'} width={(c.frameWidth ?? 70) * keyValue(k.scale, at, c.scale)} aspect={c.frameAspect ?? 0.8} rotate={c.rotate ?? -3}
					x={keyValue(k.x, at, c.x)} y={keyValue(k.y, at, c.y)} treatment={c.treatment} opacity={keyValue(k.opacity, at, c.opacity)}>{picture}</Cutout>
			) : picture}
		</AbsoluteFill>
	);
};

const Text: React.FC<{readonly c: Extract<TimelineClip, {kind: 'text'}>}> = ({c}) => {
	const frame = useCurrentFrame();
	const {durationInFrames, fps, width} = useVideoConfig();
	const u = useUnit();
	const out = interpolate(frame, [durationInFrames - 0.25 * fps, durationInFrames], [1, 0], clamp);
	const box = width * 0.86;
	const at = frame / fps;
	const k = c.keys ?? {};
	return (
		<div style={{position: 'absolute', left: `${keyValue(k.x, at, c.x)}%`, top: `${keyValue(k.y, at, c.y)}%`, width: box, transform: 'translate(-50%, -50%)', opacity: out * keyValue(k.opacity, at, 1)}}>
			{c.box && c.box !== 'none' ? (
				<div style={{textAlign: c.align}}><BoxedText kind={c.box} text={c.text} size={keyValue(k.size, at, c.size)} color={c.color} rotate={c.rotate} /></div>
			) : <AnimatedText text={c.text} fontSize={u * keyValue(k.size, at, c.size)} color={c.color} accent={c.accent} motion={c.motion} textStyle={c.style} typeface={c.typeface} align={c.align} />}
		</div>
	);
};

const Sound: React.FC<{readonly c: Extract<TimelineClip, {kind: 'audio'}>; readonly duck?: {amount: number; ranges: [number, number][]}}> = ({c, duck}) => {
	const {durationInFrames, fps} = useVideoConfig();
	return (
		<Audio src={url(c.src)} startFrom={Math.round(c.in * fps)}
			volume={(f) => keyValue(c.keys?.volume, f / fps, c.volume) * (duck ? duckGain(c.start + f / fps, duck.ranges, duck.amount) : 1)
				* (c.fadeIn > 0 ? interpolate(f, [0, c.fadeIn * fps], [0, 1], clamp) : 1)
				* (c.fadeOut > 0 ? interpolate(f, [durationInFrames - c.fadeOut * fps, durationInFrames], [1, 0], clamp) : 1)} />
	);
};

/**
 * Plays an edit document: every clip is a Sequence at its start time. The same component drives the
 * preview inside the Tibeb app and the final render, so what is previewed is what is exported.
 */
export const Timeline: React.FC<TimelineProps> = ({duration, background, paper, credit, tracks}) => {
	const {fps} = useVideoConfig();
	const ducks = new Map(tracks.filter((t) => t.duck).map((t) => {
		const other = tracks.find((x) => x.id === t.duck!.under);
		const ranges = (t.duck!.ranges ?? (other && !other.muted ? other.clips.map((c) => [c.start, c.start + c.length] as [number, number]) : [])) as [number, number][];
		return [t.id, {amount: t.duck!.amount, ranges}] as const;
	}));
	return (
		<AbsoluteFill style={{backgroundColor: background}}>
			{paper && paper !== 'none' ? <Paper tone={paper} /> : null}
			{[...tracks].reverse().map((track) => track.clips.map((c) => {
				const from = Math.round(c.start * fps);
				const len = Math.max(1, Math.round(Math.min(c.length, duration - c.start) * fps));
				if (c.start >= duration) return null;
				return (
					<Sequence key={`${track.id}-${c.id}`} from={from} durationInFrames={len} name={`${track.name}: ${c.id}`} layout={c.kind === 'audio' ? 'none' : 'absolute-fill'}>
						{c.kind === 'audio' ? (track.muted ? null : <Sound c={c} duck={ducks.get(track.id)} />) : c.kind === 'text' ? <Text c={c} />
							: c.kind === 'captions' ? <DynamicCaptions words={c.words} accent={c.accent} tone={() => c.tone} /> : <Media c={c} muted={Boolean(track.muted)} />}
					</Sequence>
				);
			}))}
			<Sequence from={Math.max(0, Math.round((duration - 2.2) * fps))} layout="none"><EditCredit text={credit} color={paper === 'light' ? '#16150F' : '#ffffff'} /></Sequence>
		</AbsoluteFill>
	);
};

export {timelineSchema};
