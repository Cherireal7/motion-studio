import {z} from 'zod';
import {brandSchema} from '../theme/brand';

export const appShowcaseSchema = z.object({
	brand: brandSchema,
	headline: z.string().min(1).max(60),
	screens: z.array(z.object({image: z.string().max(200), caption: z.string().min(1).max(50)})).min(1).max(5),
	cta: z.string().max(24),
	ctaDetail: z.string().max(48),
	music: z.string().max(200),
});
