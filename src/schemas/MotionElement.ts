import {zColor} from '@remotion/zod-types';
import {z} from 'zod';

export const MOTION_ELEMENT_KINDS = [
	'arrow-draw-on', 'circle-draw-on', 'underline-draw-on', 'tap-indicator', 'swipe-up', 'heart-burst', 'follow-button-press',
	'checkmark-pop', 'confetti-burst', 'countdown-3-2-1', 'progress-bar-fill', 'rec-indicator', 'location-pin-drop', 'notification-pop',
] as const;
export type MotionElementKind = (typeof MOTION_ELEMENT_KINDS)[number];

/** A short generic animated overlay with transparency (ProRes 4444) for your editor. */
export const motionElementSchema = z.object({
	kind: z.enum(MOTION_ELEMENT_KINDS),
	color: zColor(),
	accent: zColor(),
	text: z.string().max(28).describe('Label where the element has one (button, notification, pin). Empty = default'),
	seconds: z.number().min(1).max(6),
});
