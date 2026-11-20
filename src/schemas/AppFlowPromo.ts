import {z} from 'zod';
import {brandSchema} from '../theme/brand';

export const appFlowPromoSchema = z.object({
	brand: brandSchema,
	hook: z.string().min(1).max(40),
	hookSub: z.string().max(60),
	opener: z.string().max(200).describe('Optional video in public/ (e.g. an AI clip). Empty = animated logo opener'),
	openerSeconds: z.number().min(1).max(4).describe('Opener length; ~1.5 for a logo, 2–3 for a video clip'),
	screens: z
		.array(
			z.object({
				image: z.string().max(200),
				caption: z.string().min(1).max(40),
				tap: z.object({x: z.number().min(0).max(1), y: z.number().min(0).max(1)}).nullable(),
			}),
		)
		.min(2)
		.max(8),
	endTitle: z.string().min(1).max(30),
	endSubtitle: z.string().max(60),
	cta: z.string().max(24),
	music: z.string().max(200),
	sfx: z.boolean(),
});

export type AppFlowPromoProps = z.infer<typeof appFlowPromoSchema>;

/** Timing in seconds (shared by the composition and calculateMetadata). */
export const FLOW_TIMING = {perScreen: 1.2, end: 1.7, transition: 8 / 30};
