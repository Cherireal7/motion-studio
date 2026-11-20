import {z} from 'zod';
import {brandSchema} from '../theme/brand';

export const logoRevealSchema = z.object({
	brand: brandSchema,
	tagline: z.string().max(60),
	music: z.string().max(200),
});
