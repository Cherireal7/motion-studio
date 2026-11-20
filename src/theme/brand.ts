import {zColor} from '@remotion/zod-types';
import {z} from 'zod';

// Branding is separate from content and animation: every template takes a `brand`.
export const brandSchema = z.object({
	name: z.string().min(1).max(40),
	primary: zColor(),
	secondary: zColor(),
	accent: zColor(),
	background: zColor(),
	text: zColor(),
	logo: z.string().max(200).describe('Path in public/, e.g. brands/acme/logo.png. Empty = text logo'),
});

export type Brand = z.infer<typeof brandSchema>;

export const BRANDS: Record<string, Brand> = {
	studio: {name: 'Motion Studio', primary: '#7C5CFF', secondary: '#1E1B2E', accent: '#FFB547', background: '#0E0C16', text: '#FFFFFF', logo: ''},
	beauty: {name: 'Nail Art Studio', primary: '#E86A92', secondary: '#3B1F2B', accent: '#F7C59F', background: '#1A0F14', text: '#FFF7F2', logo: ''},
	fresh: {name: 'Fresh Market', primary: '#16A34A', secondary: '#0F2E1D', accent: '#FACC15', background: '#06140C', text: '#F7FFF9', logo: ''},
};
