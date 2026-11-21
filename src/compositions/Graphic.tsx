import {AbsoluteFill} from 'remotion';
import {z} from 'zod';
import {GraphicShape} from '../components/graphics';
import {graphicSchema} from '../schemas/Graphic';

/** TRANSPARENT still (PNG): one arrow, highlight, callout, badge, frame or icon for your editor. */
export const Graphic: React.FC<z.infer<typeof graphicSchema>> = ({kind, color, accent, text, strokeWidth, value}) => (
	<AbsoluteFill>
		<GraphicShape kind={kind} color={color} accent={accent} text={text} strokeWidth={strokeWidth} value={value} />
	</AbsoluteFill>
);

export {graphicSchema};
