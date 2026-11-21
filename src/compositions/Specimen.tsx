import {AbsoluteFill} from 'remotion';
import {StyledText} from '../components/StyledText';
import {TEXT_MOTIONS, TEXT_STYLE_IDS, TEXT_STYLE_LABELS} from '../theme/textStyles';
import {TYPEFACES, TYPEFACE_IDS, fontStack} from '../theme/typefaces';

const LATIN = 'Bishoftu, delivered. 0123';
const AMHARIC = 'ቆንጆ ጥፍሮች · አዲስ ቅናሽ';
const small = {fontFamily: fontStack('inter'), color: '#9A9AA8', fontSize: 24, fontWeight: 400} as const;

/** Type specimen: every typeface x weight (Latin + Amharic) and every text style. Render as a still. */
export const Specimen: React.FC = () => (
	<AbsoluteFill style={{background: '#14141A', padding: 60, flexDirection: 'row', gap: 60, color: '#FFFFFF'}}>
		<div style={{flex: 1.2, minWidth: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: 22}}>
			<div style={{fontFamily: fontStack('inter'), fontWeight: 800, fontSize: 54}}>Typefaces</div>
			{TYPEFACE_IDS.map((id) => {
				const t = TYPEFACES[id];
				return (
					<div key={id} style={{borderTop: '2px solid #2A2A36', paddingTop: 14}}>
						<div style={small}><b style={{color: '#FFB547'}}>{id}</b> · {t.label} · {t.role}{t.ethiopic ? '' : ' · Amharic via fallback'}</div>
						{t.weights.map((w) => (
							<div key={w} style={{fontFamily: t.stack, fontWeight: w, fontSize: 40, lineHeight: 1.3, whiteSpace: 'nowrap'}}>
								<span style={{...small, display: 'inline-block', width: 70}}>{w}</span>{LATIN} — {AMHARIC}
							</div>
						))}
						{t.italic ? (
							<div style={{fontFamily: t.stack, fontWeight: 700, fontStyle: 'italic', fontSize: 40, lineHeight: 1.3, whiteSpace: 'nowrap'}}>
								<span style={{...small, display: 'inline-block', width: 70, fontStyle: 'normal'}}>700i</span>{LATIN} — {AMHARIC}
							</div>
						) : null}
					</div>
				);
			})}
			<div style={{...small, marginTop: 10, lineHeight: 1.5}}>Text motions: {TEXT_MOTIONS.join(' · ')}</div>
			<div style={small}>All fonts: SIL Open Font License 1.1 (public/fonts/LICENSE-*).</div>
		</div>
		<div style={{flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10}}>
			<div style={{fontFamily: fontStack('inter'), fontWeight: 800, fontSize: 54}}>Text styles</div>
			{TEXT_STYLE_IDS.map((id) => (
				<div key={id} style={{borderTop: '2px solid #2A2A36', padding: '12px 0 14px', display: 'flex', flexDirection: 'column', gap: 10}}>
					<div style={small}><b style={{color: '#FFB547'}}>{id}</b> · {TEXT_STYLE_LABELS[id]}</div>
					<div style={{display: 'flex', gap: 40, alignItems: 'center', minHeight: 96}}>
						<StyledText textStyle={id} fontSize={74} color="#FFFFFF" accent="#FF5A7A">Big Sale 50%</StyledText>
						<StyledText textStyle={id} fontSize={66} color="#FFFFFF" accent="#FF5A7A">ትልቅ ቅናሽ</StyledText>
					</div>
				</div>
			))}
		</div>
	</AbsoluteFill>
);
