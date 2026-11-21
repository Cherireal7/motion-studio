import {zColor} from '@remotion/zod-types';
import {z} from 'zod';

const ride = {
	title: z.string().max(60),
	duration: z.number().min(3).max(120),
	lineColor: zColor(),
	tilt: z.number().min(0).max(65),
	zoom: z.number().min(1).max(6),
	overview: z.boolean().describe('End by pulling back to show everything'),
	music: z.string().max(200),
	credit: z.string().max(40).optional().describe('Editor credit at the end. Default "Edit by Cheri"; empty string hides it'),
};

/** PathStory: a line travels through steps or milestones; the camera rides along. */
export const pathStorySchema = z.object({
	...ride,
	paper: z.enum(['light', 'dark']),
	items: z.array(z.object({
		tag: z.string().max(16).describe('Small label above the title: a year, "Step 1", a price'),
		label: z.string().min(1).max(40),
		detail: z.string().max(90),
		x: z.number().min(0).max(1).optional().describe('Own position (0..1). Leave out x and y for an automatic zigzag'),
		y: z.number().min(0).max(1).optional(),
		at: z.number().min(0).max(600).optional(),
	})).min(2).max(10),
});

/** GraphRide: a chart line draws while the camera rides its tip. */
export const graphRideSchema = z.object({
	...ride,
	values: z.array(z.number()).min(3).max(36),
	labels: z.array(z.string().max(12)).max(36).describe('Optional x-axis labels, one per value'),
	prefix: z.string().max(6),
	suffix: z.string().max(8),
	decimals: z.number().int().min(0).max(3),
});

/** ImageTour: glide between hotspots on any image (screenshot, infographic, photo, map). */
export const imageTourSchema = z.object({
	...ride,
	image: z.string().max(200).describe('Image in public/. Empty = placeholder'),
	imageWidth: z.number().min(100).max(20000),
	imageHeight: z.number().min(100).max(20000),
	labelColor: zColor(),
	spots: z.array(z.object({
		x: z.number().min(0).max(1), y: z.number().min(0).max(1), label: z.string().max(40),
		at: z.number().min(0).max(600).optional(),
	})).min(2).max(10),
});

export type PathStoryProps = z.infer<typeof pathStorySchema>;
export type GraphRideProps = z.infer<typeof graphRideSchema>;
export type ImageTourProps = z.infer<typeof imageTourSchema>;
