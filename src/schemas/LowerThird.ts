import {zColor} from '@remotion/zod-types';
import {z} from 'zod';

export const lowerThirdSchema = z.object({
	title: z.string().min(1).max(40),
	subtitle: z.string().max(60),
	accent: zColor(),
	panel: zColor(),
	text: zColor(),
});
