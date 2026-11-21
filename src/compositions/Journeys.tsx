import {AbsoluteFill, type CalculateMetadataFunction, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {EditCredit} from '../components/EditCredit';
import {FollowCamera, RouteLine, boundsOf, spreadTimes, useRide} from '../components/FollowCamera';
import {Music} from '../components/Music';
import {graphRideSchema, imageTourSchema, pathStorySchema, type GraphRideProps, type ImageTourProps, type PathStoryProps} from '../schemas/Journeys';
import {FONT_FAMILY} from '../theme/fonts';
import {useUnit} from '../utils/layout';
import {SAMPLES, lerpPt, routePoints} from '../utils/route';
import {MapJourney, RideTitle} from './MapJourney';

const meta = <T extends {duration: number}>(): CalculateMetadataFunction<T> => ({props}) => ({fps: 30, durationInFrames: Math.round(props.duration * 30)});
export const calculatePathStoryMetadata = meta<PathStoryProps>();
export const calculateGraphRideMetadata = meta<GraphRideProps>();
export const calculateImageTourMetadata = meta<ImageTourProps>();

/** Steps or milestones along a curving line. Without x/y the stops zigzag downward on their own. */
export const PathStory: React.FC<PathStoryProps> = ({title, duration, lineColor, tilt, zoom, overview, music, paper, items, credit}) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const u = useUnit();
	const dark = paper === 'dark';
	const W = width * 1.7;
	const gap = height * 0.4;
	const auto = items.some((it) => it.x === undefined || it.y === undefined);
	const H = auto ? gap * (items.length + 0.6) : W * 1.3;
	const stops = items.map((it, i) => auto ? {x: W * (i % 2 ? 0.66 : 0.34), y: gap * (i + 0.6)} : {x: (it.x ?? 0.5) * W, y: (it.y ?? 0.5) * H});
	const {pts, stopIndex} = routePoints(stops, 0.2);
	const times = spreadTimes(items.length, duration, overview, items.map((it) => it.at));
	const {headF, out} = useRide(times, stopIndex, duration, overview);
	const head = lerpPt(pts, headF);
	const look = lerpPt(pts, headF + SAMPLES * 0.15);
	const ink = dark ? '#f2efe6' : '#16171a';
	const bg = dark ? '#15171b' : '#ece7da';
	return (
		<AbsoluteFill>
			<FollowCamera worldW={W} worldH={H} target={{x: head.x * 0.6 + look.x * 0.4, y: head.y * 0.6 + look.y * 0.4}} bounds={boundsOf(pts)} zoom={zoom} tilt={tilt} out={out} background={bg} vignette={dark} anchorY={0.62} haze={0.35}>
				{(cam) => (
					<>
						<div style={{position: 'absolute', left: -W, top: -H, width: W * 3, height: H * 3,
							backgroundImage: `radial-gradient(${dark ? '#ffffff22' : '#00000022'} ${u * 0.22}px, transparent ${u * 0.26}px)`, backgroundSize: `${u * 6}px ${u * 6}px`}} />
						<RouteLine pts={pts} headF={headF} head={head} color={lineColor} lw={u * 0.55} w={W} h={H} headOpacity={1 - out} />
						{items.map((it, i) => {
							const p = spring({frame: frame - Math.round((times[i] - 0.15) * fps), fps, config: {damping: 14, stiffness: 150}});
							if (p <= 0.001) return null;
							const s = stops[i];
							const k = 1 / zoom; // world-sized: cards shrink with the map in the pull-back instead of piling up
							const right = s.x < W / 2; // the card sits on the roomy side of the stop
							return (
								<div key={`${i}-${it.label}`} style={{position: 'absolute', left: s.x, top: s.y, width: 0, height: 0, transformStyle: 'preserve-3d'}}>
									<div style={{position: 'absolute', left: -u * 1.3 * k, top: -u * 1.3 * k, width: u * 2.6 * k, height: u * 2.6 * k, borderRadius: '50%', background: bg, border: `${u * 0.6 * k}px solid ${lineColor}`, boxSizing: 'border-box', scale: p}} />
									<div style={{position: 'absolute', left: 0, top: 0, width: 0, height: 0, transform: cam.stand, transformStyle: 'preserve-3d'}}>
										<div style={{position: 'absolute', ...(right ? {left: u * 3.4 * k} : {right: u * 3.4 * k}), top: -u * 6.5 * k, width: u * 54 * k, textAlign: right ? 'left' : 'right',
											fontFamily: FONT_FAMILY, color: ink, opacity: p, translate: `0 ${(1 - p) * u * 3 * k}px`}}>
											{it.tag ? <div style={{fontSize: u * 3.6 * k, fontWeight: 600, color: lineColor, letterSpacing: '0.06em', textTransform: 'uppercase'}}>{it.tag}</div> : null}
											<div style={{fontSize: u * 8.4 * k, fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.02em'}}>{it.label}</div>
											{it.detail ? <div style={{fontSize: u * 4 * k, fontWeight: 400, lineHeight: 1.3, marginTop: u * 0.8 * k, opacity: 0.75}}>{it.detail}</div> : null}
										</div>
									</div>
								</div>
							);
						})}
					</>
				)}
			</FollowCamera>
			<RideTitle title={title} color={dark ? '#fff' : '#16171a'} until={Math.max(1.6, times[1] - 0.9)} />
			<EditCredit text={credit} from={duration - 2.4} color={dark ? '#ffffff' : '#16171a'} />
			<Music src={music} volume={0.6} />
		</AbsoluteFill>
	);
};

/** A chart line that draws itself while the camera rides its tip; the current value travels with it. */
export const GraphRide: React.FC<GraphRideProps> = ({title, duration, lineColor, tilt, zoom, overview, music, values, labels, prefix, suffix, decimals, credit}) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const u = useUnit();
	const W = Math.max(width * 1.6, width * 0.32 * values.length), H = height * 0.55;
	const pad = u * 8;
	const lo = Math.min(...values), hi = Math.max(...values);
	const yOf = (v: number) => H - pad - ((v - lo) / Math.max(1e-9, hi - lo)) * (H - pad * 2);
	const stops = values.map((v, i) => ({x: pad + (i * (W - pad * 2)) / (values.length - 1), y: yOf(v)}));
	const {pts, stopIndex} = routePoints(stops, 0);
	const end = duration - (overview ? 2.6 : 1.2);
	const {headF, out} = useRide([0.7, end], [0, pts.length - 1], duration, overview, false);
	const head = lerpPt(pts, headF);
	const look = lerpPt(pts, headF + SAMPLES * 0.3);
	const value = lo + ((H - pad - head.y) / (H - pad * 2)) * (hi - lo);
	const fmt = (v: number) => `${prefix}${v.toLocaleString('en-US', {minimumFractionDigits: decimals, maximumFractionDigits: decimals})}${suffix}`;
	const lw = u * 0.6;
	return (
		<AbsoluteFill>
			<FollowCamera worldW={W} worldH={H} target={{x: head.x * 0.5 + look.x * 0.5, y: head.y * 0.7 + look.y * 0.3}} bounds={boundsOf(pts)} zoom={zoom} tilt={tilt} out={out} background="#0f1116" anchorY={0.52}>
				{(cam) => (
					<>
						<svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
							{Array.from({length: 6}, (_, i) => <line key={`h${i}`} x1={-W} x2={W * 2} y1={pad + ((H - pad * 2) * i) / 5} y2={pad + ((H - pad * 2) * i) / 5} stroke="#ffffff" strokeOpacity={0.09} strokeWidth={u * 0.12} />)}
							{stops.map((s, i) => <line key={`v${i}`} x1={s.x} x2={s.x} y1={-H * 0.5} y2={H - pad} stroke="#ffffff" strokeOpacity={0.06} strokeWidth={u * 0.12} />)}
						</svg>
						<RouteLine pts={pts} headF={headF} head={head} color={lineColor} lw={lw} w={W} h={H} fill={{baseline: H - pad, id: 'graph-ride-fill'}} />
						{stops.map((s, i) => {
							const reached = headF >= stopIndex[i] - 0.5;
							const label = labels[i];
							return (
								<div key={i} style={{position: 'absolute', left: s.x, top: 0, width: 0, height: 0}}>
									{reached ? <div style={{position: 'absolute', left: -lw * 1.1, top: s.y - lw * 1.1, width: lw * 2.2, height: lw * 2.2, borderRadius: '50%', background: '#0f1116', border: `${lw * 0.5}px solid ${lineColor}`, boxSizing: 'border-box'}} /> : null}
									{label ? <div style={{position: 'absolute', left: -u * 10, width: u * 20, top: H - pad + u * 1.5, textAlign: 'center', fontFamily: FONT_FAMILY, fontSize: u * 2.6, fontWeight: 600, color: '#ffffff', opacity: reached ? 0.8 : 0.3}}>{label}</div> : null}
								</div>
							);
						})}
						<div style={{position: 'absolute', left: head.x, top: head.y, width: 0, height: 0, transform: cam.stand, transformStyle: 'preserve-3d', opacity: interpolate(frame / fps, [0.5, 0.9], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
							<div style={{position: 'absolute', left: 0, bottom: (u * 2.4) / cam.z, translate: `${-50 - 50 * cam.out}% 0`, whiteSpace: 'nowrap', fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: (u * 6.5) / cam.z, color: '#fff',
								fontVariantNumeric: 'tabular-nums', textShadow: '0 2px 14px #000'}}>{fmt(value)}</div>
						</div>
					</>
				)}
			</FollowCamera>
			<RideTitle title={title} />
			<EditCredit text={credit} from={duration - 2.4} />
			<Music src={music} volume={0.6} />
		</AbsoluteFill>
	);
};

/** Glide between hotspots on any image: no line, a glowing ring and a label at each stop. */
export const ImageTour: React.FC<ImageTourProps> = ({image, imageWidth, imageHeight, spots, labelColor, ...rest}) => (
	<MapJourney {...rest} map={image} mapWidth={imageWidth} mapHeight={imageHeight} stops={spots} labelColor={labelColor} dashed={false} curve={0.12} showLine={false} marker="ring" />
);

export {graphRideSchema, imageTourSchema, pathStorySchema};
