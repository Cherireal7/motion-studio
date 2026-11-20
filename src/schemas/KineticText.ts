import {z} from 'zod';
import {brandSchema} from '../theme/brand';

export const kineticTextSchema = z.object({
	brand: brandSchema,
	lines: z.array(z.string().min(1).max(60)).min(2).max(8),
	secondsPerLine: z.number().min(0.8).max(4),
	music: z.string().max(200),
});
