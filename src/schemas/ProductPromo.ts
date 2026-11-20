import {z} from 'zod';
import {brandSchema} from '../theme/brand';

export const productPromoSchema = z.object({
	brand: brandSchema,
	hook: z.string().min(1).max(60),
	productName: z.string().min(1).max(40),
	productImage: z.string().max(200).describe('Path in public/, e.g. images/product.png'),
	price: z.string().max(20),
	features: z.array(z.string().min(1).max(48)).min(1).max(4),
	cta: z.string().min(1).max(24),
	ctaDetail: z.string().max(48),
	music: z.string().max(200).describe('Path in public/audio, empty = none'),
});
