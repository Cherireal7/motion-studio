import {z} from 'zod';
import {brandSchema} from '../theme/brand';

const region = z.object({
	x: z.number().min(0).max(1), y: z.number().min(0).max(1), w: z.number().min(0.05).max(1), h: z.number().min(0.05).max(1),
});

export const brandSizzleSchema = z.object({
	brand: brandSchema,
	words: z.array(z.string().min(1).max(14)).min(2).max(5).describe('Slammed in one per beat'),
	statement: z.string().min(1).max(40),
	cards: z
		.array(z.object({image: z.string().max(200), imageAspect: z.number().min(0.2).max(3), focus: region, label: z.string().min(1).max(40)}))
		.min(1)
		.max(4),
	route: z.object({from: z.string().max(20), to: z.string().max(20), caption: z.string().min(1).max(40)}),
	endTitle: z.string().min(1).max(30),
	endSubtitle: z.string().max(60),
	cta: z.string().max(24),
	music: z.string().max(200),
	bpm: z.number().min(60).max(180),
	sfx: z.boolean(),
	credit: z.string().max(40).optional().describe('Editor credit at the end. Default "Edit by Cheri"; empty string hides it'),
});

export type BrandSizzleProps = z.infer<typeof brandSizzleSchema>;

/** Scene lengths in beats. */
export const SIZZLE_BEATS = {word: 1, statement: 2, card: 2, route: 4, end: 4};

export const sizzleBeats = (p: Pick<BrandSizzleProps, 'words' | 'cards'>) =>
	p.words.length * SIZZLE_BEATS.word + SIZZLE_BEATS.statement + p.cards.length * SIZZLE_BEATS.card + SIZZLE_BEATS.route + SIZZLE_BEATS.end;
