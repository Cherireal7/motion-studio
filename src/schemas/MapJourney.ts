import {zColor} from '@remotion/zod-types';
import {z} from 'zod';

/** A map image (or a drawn placeholder) with a curved route that draws while a tilted camera follows it. */
export const mapJourneySchema = z.object({
	map: z.string().max(200).describe('Image in public/, e.g. maps/ethiopia.png. Empty = drawn placeholder map'),
	mapWidth: z.number().min(100).max(20000).describe('Pixel width of the image (for its aspect ratio)'),
	mapHeight: z.number().min(100).max(20000),
	stops: z.array(z.object({
		x: z.number().min(0).max(1).describe('0 = left edge of the map, 1 = right edge'),
		y: z.number().min(0).max(1).describe('0 = top, 1 = bottom'),
		label: z.string().max(40),
		at: z.number().min(0).max(600).optional().describe('Second the route arrives here (default: evenly spread)'),
	})).min(2).max(10),
	title: z.string().max(60),
	duration: z.number().min(3).max(120),
	lineColor: zColor(),
	labelColor: zColor(),
	dashed: z.boolean(),
	curve: z.number().min(0).max(0.5).describe('How much each leg bends: 0 = straight, 0.25 = flight-path arc'),
	tilt: z.number().min(0).max(65).describe('3D tilt of the map in degrees (0 = flat)'),
	zoom: z.number().min(1).max(6).describe('How far the camera is pushed in while following the route'),
	overview: z.boolean().describe('End by pulling back to show the whole route'),
	music: z.string().max(200),
	showLine: z.boolean().optional().describe('false = no route line, the camera just glides between the stops'),
	marker: z.enum(['pin', 'ring']).optional(),
	credit: z.string().max(40).optional().describe('Editor credit at the end. Default "Edit by Cheri"; empty string hides it'),
});

export type MapJourneyProps = z.infer<typeof mapJourneySchema>;
