import {z} from 'zod';
import {brandSchema} from '../theme/brand';

export const announcementSchema = z.object({
	brand: brandSchema,
	label: z.string().min(1).max(20).describe('Small badge, e.g. NEW, OFFER, -30%'),
	headline: z.string().min(1).max(70),
	details: z.string().max(120),
	date: z.string().max(40),
	cta: z.string().max(24),
	music: z.string().max(200),
});
