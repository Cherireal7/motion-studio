import {AbsoluteFill, Img, type CalculateMetadataFunction, getStaticFiles, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {EditCredit} from '../components/EditCredit';
import {FollowCamera, RouteLine, boundsOf, spreadTimes, useRide} from '../components/FollowCamera';
import {Music} from '../components/Music';
import {mapJourneySchema, type MapJourneyProps} from '../schemas/MapJourney';
import {FONT_FAMILY} from '../theme/fonts';
import {useSafeArea, useUnit} from '../utils/layout';
import {SAMPLES, lerpPt, routePoints} from '../utils/route';

export const calculateMapJourneyMetadata: CalculateMetadataFunction<MapJourneyProps> = ({props}) => ({
	fps: 30,
	durationInFrames: Math.round(props.duration * 30),
});

const Placeholder: React.FC<{readonly w: number; readonly h: number}> = ({w, h}) => (
	<svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{display: 'block'}}>
		<rect width={w} height={h} fill="#e9e3d2" />
		{Array.from({length: 7}, (_, i) => (
			<ellipse key={i} cx={w * (0.2 + 0.11 * i)} cy={h * (0.3 + 0.35 * Math.abs(Math.sin(i * 1.7)))} rx={w * (0.34 - i * 0.03)} ry={h * (0.2 - i * 0.015)}
				fill={i % 2 ? '#dcd5c0' : '#cfd8c4'} opacity={0.55} transform={`rotate(${i * 23} ${w / 2} ${h / 2})`} />
		))}
		{Array.from({length: 13}, (_, i) => <line key={`v${i}`} x1={(w / 12) * i} y1={0} x2={(w / 12) * i} y2={h} stroke="#b9b29c" strokeWidth={w / 900} opacity={0.5} />)}
		{Array.from({length: 13}, (_, i) => <line key={`h${i}`} x1={0} y1={(h / 12) * i} x2={w} y2={(h / 12) * i} stroke="#b9b29c" strokeWidth={w / 900} opacity={0.5} />)}
		<path d={`M0 ${h * 0.62} C ${w * 0.25} ${h * 0.5}, ${w * 0.45} ${h * 0.78}, ${w * 0.7} ${h * 0.6} S ${w} ${h * 0.45}, ${w} ${h * 0.5}`} fill="none" stroke="#9fb9cf" strokeWidth={w / 110} opacity={0.8} />
	</svg>
);

/**
 * Map journey: a route curves from stop to stop on a tilted map while the camera glides along with it.
 * `showLine: false` + `marker: 'ring'` turns it into a tour of hotspots on any image (see ImageTour).
 */
export const MapJourney: React.FC<MapJourneyProps> = ({map, mapWidth, mapHeight, stops, title, duration, lineColor, labelColor, dashed, curve, tilt, zoom, overview, music, showLine = true, marker = 'pin', credit}) => {
	const frame = useCurrentFrame();
	const {fps, width} = useVideoConfig();
	const u = useUnit();
	const W = width * 1.5, H = (W * mapHeight) / mapWidth;
	const {pts, stopIndex} = routePoints(stops.map((s) => ({x: s.x * W, y: s.y * H})), curve);
	const times = spreadTimes(stops.length, duration, overview, stops.map((s) => s.at));
	const {t, headF, out} = useRide(times, stopIndex, duration, overview);
	const head = lerpPt(pts, headF);
	const look = lerpPt(pts, headF + SAMPLES * 0.18); // the camera looks a little ahead of the line
	const hasMap = map !== '' && getStaticFiles().some((f) => f.name === map);
	const lw = (u * 0.9) / zoom + u * 0.25;
	return (
		<AbsoluteFill>
			<FollowCamera worldW={W} worldH={H} target={{x: head.x * 0.55 + look.x * 0.45, y: head.y * 0.55 + look.y * 0.45}} bounds={boundsOf(pts)}
				zoom={zoom} tilt={tilt} out={out} background="#14161a">
				{(cam) => (
					<>
						<div style={{boxShadow: `0 ${u * 2}px ${u * 8}px #000a`}}>
							{hasMap ? <Img src={staticFile(map)} style={{width: W, height: H, display: 'block'}} /> : <Placeholder w={W} h={H} />}
						</div>
						{showLine ? <RouteLine pts={pts} headF={headF} head={head} color={lineColor} lw={lw} dashed={dashed} w={W} h={H} headOpacity={1 - out} /> : null}
						{stops.map((s, i) => {
							const p = spring({frame: frame - Math.round((times[i] - 0.12) * fps), fps, config: {damping: 13, stiffness: 160}});
							if (p <= 0.001) return null;
							const pin = (u * 4.6) / cam.z;
							const pulse = 1 + 0.12 * Math.sin((t - times[i]) * 4);
							return (
								<div key={`${i}-${s.label}`} style={{position: 'absolute', left: s.x * W, top: s.y * H, width: 0, height: 0, transformStyle: 'preserve-3d'}}>
									{marker === 'ring' ? (
										<div style={{position: 'absolute', left: -pin * 1.3, top: -pin * 1.3, width: pin * 2.6, height: pin * 2.6, borderRadius: '50%', border: `${pin * 0.22}px solid ${lineColor}`,
											boxShadow: `0 0 ${pin}px ${lineColor}`, boxSizing: 'border-box', scale: p * pulse, opacity: p}} />
									) : null}
									<div style={{position: 'absolute', left: 0, top: 0, width: 0, height: 0, transformStyle: 'preserve-3d', transform: cam.stand, transformOrigin: '0 0'}}>
										{marker === 'pin' ? (
											<div style={{position: 'absolute', left: -pin / 2, top: -pin * 2.1 * p, width: pin, height: pin, borderRadius: `50% 50% 50% 0`, rotate: '-45deg', background: lineColor, border: `${pin * 0.16}px solid #fff`, boxSizing: 'border-box', scale: p}} />
										) : null}
										{s.label ? (
											<div style={{position: 'absolute', ...(s.x > 0.58 ? {right: pin * (marker === 'ring' ? 1.6 : 0.9)} : {left: pin * (marker === 'ring' ? 1.6 : 0.9)}), top: -pin * 2.6, whiteSpace: 'nowrap', fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: (u * 4.4) / cam.z, color: labelColor,
												background: '#101216e6', padding: `${(u * 0.7) / cam.z}px ${(u * 1.5) / cam.z}px`, borderRadius: (u * 0.9) / cam.z, opacity: p, translate: `${(1 - p) * -pin}px 0`}}>{s.label}</div>
										) : null}
									</div>
								</div>
							);
						})}
					</>
				)}
			</FollowCamera>
			<RideTitle title={title} />
			<EditCredit text={credit} from={duration - 2.4} />
			<Music src={music} volume={0.6} />
		</AbsoluteFill>
	);
};

/** Headline shared by the camera-follow presets. */
export const RideTitle: React.FC<{readonly title: string; readonly color?: string; readonly until?: number}> = ({title, color = '#fff', until}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const u = useUnit();
	const safe = useSafeArea();
	const t = frame / fps;
	if (!title) return null;
	return (
		<div style={{position: 'absolute', left: safe.left, right: safe.right, top: safe.top, fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: u * 6.2, lineHeight: 1.08, color, textShadow: color === '#fff' ? '0 2px 18px #000c' : undefined,
			opacity: interpolate(t, [0.2, 0.9], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) * (until === undefined ? 1 : interpolate(t, [until, until + 0.5], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})), translate: `0 ${interpolate(t, [0.2, 0.9], [u * 2, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px`}}>{title}</div>
	);
};

export {mapJourneySchema};
