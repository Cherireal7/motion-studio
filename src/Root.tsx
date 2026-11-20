import {Composition, Folder} from 'remotion';
import {Announcement, announcementSchema} from './compositions/Announcement';
import {AppFlowPromo, appFlowPromoSchema, calculateAppFlowMetadata} from './compositions/AppFlowPromo';
import {AppShowcase, appShowcaseSchema} from './compositions/AppShowcase';
import {BrandSizzle, brandSizzleSchema, calculateSizzleMetadata} from './compositions/BrandSizzle';
import {KineticText, kineticTextSchema} from './compositions/KineticText';
import {LogoReveal, logoRevealSchema} from './compositions/LogoReveal';
import {LowerThird, lowerThirdSchema} from './compositions/LowerThird';
import {ProductPromo, productPromoSchema} from './compositions/ProductPromo';
import {SmokeTest} from './compositions/SmokeTest';
import {VoxStory, calculateVoxMetadata, voxStorySchema} from './compositions/VoxStory';
import './theme/fonts';

export const RemotionRoot: React.FC = () => {
	return (
		<>
			<Composition id="SmokeTest" component={SmokeTest} durationInFrames={150} fps={30} width={1080} height={1920} />

			<Folder name="ProductPromo">
				<Composition
					id="ProductPromo-9x16"
					component={ProductPromo}
					schema={productPromoSchema}
					durationInFrames={450}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{
						brand: {name: 'Nail Art Studio', primary: '#E86A92', secondary: '#3B1F2B', accent: '#F7C59F', background: '#1A0F14', text: '#FFF7F2', logo: ''},
						hook: 'Your nails deserve a glow up',
						productName: 'Gel Art Set · ጄል ጥበብ',
						productImage: 'images/product.png',
						price: '1,200 ETB',
						features: ['Lasts up to 3 weeks', 'Salon finish at home', 'ከ20 በላይ ቀለሞች'],
						cta: 'Book now',
						ctaDetail: 'DM us on Instagram',
						music: 'audio/calm-lofi-30s.wav',
					}}
				/>
				<Composition
					id="ProductPromo-1x1"
					component={ProductPromo}
					schema={productPromoSchema}
					durationInFrames={450}
					fps={30}
					width={1080}
					height={1080}
					defaultProps={{
						brand: {name: 'Nail Art Studio', primary: '#E86A92', secondary: '#3B1F2B', accent: '#F7C59F', background: '#1A0F14', text: '#FFF7F2', logo: ''},
						hook: 'Your nails deserve a glow up',
						productName: 'Gel Art Set · ጄል ጥበብ',
						productImage: 'images/product.png',
						price: '1,200 ETB',
						features: ['Lasts up to 3 weeks', 'Salon finish at home', 'ከ20 በላይ ቀለሞች'],
						cta: 'Book now',
						ctaDetail: 'DM us on Instagram',
						music: 'audio/calm-lofi-30s.wav',
					}}
				/>
				<Composition
					id="ProductPromo-16x9"
					component={ProductPromo}
					schema={productPromoSchema}
					durationInFrames={450}
					fps={30}
					width={1920}
					height={1080}
					defaultProps={{
						brand: {name: 'Nail Art Studio', primary: '#E86A92', secondary: '#3B1F2B', accent: '#F7C59F', background: '#1A0F14', text: '#FFF7F2', logo: ''},
						hook: 'Your nails deserve a glow up',
						productName: 'Gel Art Set · ጄል ጥበብ',
						productImage: 'images/product.png',
						price: '1,200 ETB',
						features: ['Lasts up to 3 weeks', 'Salon finish at home', 'ከ20 በላይ ቀለሞች'],
						cta: 'Book now',
						ctaDetail: 'DM us on Instagram',
						music: 'audio/calm-lofi-30s.wav',
					}}
				/>
			</Folder>
			<Folder name="LogoReveal">
				<Composition
					id="LogoReveal-9x16"
					component={LogoReveal}
					schema={logoRevealSchema}
					durationInFrames={150}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{brand: {name: 'Nail Art Studio', primary: '#E86A92', secondary: '#3B1F2B', accent: '#F7C59F', background: '#1A0F14', text: '#FFF7F2', logo: ''}, tagline: 'Beauty at your fingertips', music: ''}}
				/>
				<Composition
					id="LogoReveal-16x9"
					component={LogoReveal}
					schema={logoRevealSchema}
					durationInFrames={150}
					fps={30}
					width={1920}
					height={1080}
					defaultProps={{brand: {name: 'Nail Art Studio', primary: '#E86A92', secondary: '#3B1F2B', accent: '#F7C59F', background: '#1A0F14', text: '#FFF7F2', logo: ''}, tagline: 'Beauty at your fingertips', music: ''}}
				/>
			</Folder>
			<Folder name="Announcement">
				<Composition
					id="Announcement-9x16"
					component={Announcement}
					schema={announcementSchema}
					durationInFrames={300}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{brand: {name: 'Nail Art Studio', primary: '#E86A92', secondary: '#3B1F2B', accent: '#F7C59F', background: '#1A0F14', text: '#FFF7F2', logo: ''}, label: 'OFFER', headline: 'Holiday nail art 30% off · የበዓል ቅናሽ', details: 'All gel sets and nail art designs this week only.', date: 'Until 30 November', cta: 'Book your slot', music: 'audio/calm-lofi-30s.wav'}}
				/>
				<Composition
					id="Announcement-1x1"
					component={Announcement}
					schema={announcementSchema}
					durationInFrames={300}
					fps={30}
					width={1080}
					height={1080}
					defaultProps={{brand: {name: 'Nail Art Studio', primary: '#E86A92', secondary: '#3B1F2B', accent: '#F7C59F', background: '#1A0F14', text: '#FFF7F2', logo: ''}, label: 'OFFER', headline: 'Holiday nail art 30% off · የበዓል ቅናሽ', details: 'All gel sets and nail art designs this week only.', date: 'Until 30 November', cta: 'Book your slot', music: 'audio/calm-lofi-30s.wav'}}
				/>
			</Folder>
			<Folder name="KineticText">
				<Composition
					id="KineticText-9x16"
					component={KineticText}
					schema={kineticTextSchema}
					durationInFrames={300}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{brand: {name: 'Nail Art Studio', primary: '#E86A92', secondary: '#3B1F2B', accent: '#F7C59F', background: '#1A0F14', text: '#FFF7F2', logo: ''}, lines: ['Tired of chipped nails?', 'Meet gel art', 'Lasts three weeks', 'ቆንጆ ጥፍሮች', 'Book today'], secondsPerLine: 2, music: 'audio/calm-lofi-30s.wav'}}
				/>
				<Composition
					id="KineticText-1x1"
					component={KineticText}
					schema={kineticTextSchema}
					durationInFrames={300}
					fps={30}
					width={1080}
					height={1080}
					defaultProps={{brand: {name: 'Nail Art Studio', primary: '#E86A92', secondary: '#3B1F2B', accent: '#F7C59F', background: '#1A0F14', text: '#FFF7F2', logo: ''}, lines: ['Tired of chipped nails?', 'Meet gel art', 'Lasts three weeks', 'ቆንጆ ጥፍሮች', 'Book today'], secondsPerLine: 2, music: 'audio/calm-lofi-30s.wav'}}
				/>
			</Folder>
			<Folder name="AppShowcase">
				<Composition
					id="AppShowcase-9x16"
					component={AppShowcase}
					schema={appShowcaseSchema}
					durationInFrames={540}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{brand: {name: 'Nail Art Studio', primary: '#E86A92', secondary: '#3B1F2B', accent: '#F7C59F', background: '#1A0F14', text: '#FFF7F2', logo: ''}, headline: 'Book your nails in 30 seconds', screens: [{image: 'images/screen-1.png', caption: 'Pick a design'}, {image: 'images/screen-2.png', caption: 'Choose a time'}, {image: 'images/screen-3.png', caption: 'Pay & relax'}], cta: 'Download the app', ctaDetail: 'Free on iOS & Android', music: 'audio/calm-lofi-30s.wav'}}
				/>
				<Composition
					id="AppShowcase-16x9"
					component={AppShowcase}
					schema={appShowcaseSchema}
					durationInFrames={540}
					fps={30}
					width={1920}
					height={1080}
					defaultProps={{brand: {name: 'Nail Art Studio', primary: '#E86A92', secondary: '#3B1F2B', accent: '#F7C59F', background: '#1A0F14', text: '#FFF7F2', logo: ''}, headline: 'Book your nails in 30 seconds', screens: [{image: 'images/screen-1.png', caption: 'Pick a design'}, {image: 'images/screen-2.png', caption: 'Choose a time'}, {image: 'images/screen-3.png', caption: 'Pay & relax'}], cta: 'Download the app', ctaDetail: 'Free on iOS & Android', music: 'audio/calm-lofi-30s.wav'}}
				/>
			</Folder>
			<Folder name="AppFlowPromo">
				<Composition
					id="AppFlowPromo-9x16"
					component={AppFlowPromo}
					schema={appFlowPromoSchema}
					calculateMetadata={calculateAppFlowMetadata}
					durationInFrames={279}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{brand: {name: 'Fida Delivery', primary: '#E31E24', secondary: '#8E0D12', accent: '#FF7A59', background: '#E31E24', text: '#FFFFFF', logo: 'brands/fida/logo-white.png'}, hook: 'Bishoftu, delivered.', hookSub: 'Ordering just got faster in the new Fida app', opener: '', openerSeconds: 1.5, hookDelay: 0, endVideo: '', endVideoStart: 0, endSeconds: 1.7, screens: [{image: 'brands/fida/screens/1-store.png', caption: 'Every menu, one tap away', tap: {x: 0.845, y: 0.49}}, {image: 'brands/fida/screens/2-cart.png', caption: 'Every fee upfront', tap: {x: 0.5, y: 0.945}}, {image: 'brands/fida/screens/3-dropoff.png', caption: 'Drop-off in one step', tap: {x: 0.5, y: 0.946}}, {image: 'brands/fida/screens/4-pay.png', caption: 'Pay with telebirr or M-Pesa', tap: {x: 0.66, y: 0.946}}, {image: 'brands/fida/screens/5-tracking.png', caption: 'Track it to your door', tap: null}], endTitle: 'Fida Delivery', endSubtitle: 'Food, groceries & pharmacy', cta: 'Get the app', music: 'audio/bright-pop-30s.wav', sfx: true}}
				/>
			</Folder>
			<Folder name="BrandSizzle">
				<Composition
					id="BrandSizzle-9x16"
					component={BrandSizzle}
					schema={brandSizzleSchema}
					calculateMetadata={calculateSizzleMetadata}
					durationInFrames={276}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{brand: {name: 'Fida Delivery', primary: '#E31E24', secondary: '#8E0D12', accent: '#FF7A59', background: '#E31E24', text: '#FFFFFF', logo: 'brands/fida/logo-white.png'}, words: ['Food.', 'Groceries.', 'Pharmacy.'], statement: 'One app for all of it', cards: [{image: 'brands/fida/screens/1-store.png', imageAspect: 0.45, focus: {x: 0, y: 0.267, w: 1, h: 0.5}, label: 'Real menus, real prices'}, {image: 'brands/fida/screens/4-pay.png', imageAspect: 0.45, focus: {x: 0, y: 0.217, w: 1, h: 0.292}, label: 'telebirr · M-Pesa · CBE Birr'}, {image: 'brands/fida/screens/5-tracking.png', imageAspect: 0.45, focus: {x: 0, y: 0.067, w: 1, h: 0.3}, label: 'Confirmed in seconds'}], route: {from: 'Restaurant', to: 'Your door', caption: 'Track it to your door'}, endTitle: 'Fida Delivery', endSubtitle: 'Bishoftu, delivered.', cta: 'Get the app', music: 'audio/house-groove-30s.wav', bpm: 124, sfx: true}}
				/>
			</Folder>
			<Folder name="VoxStory">
				<Composition
					id="VoxStory-9x16"
					component={VoxStory}
					schema={voxStorySchema}
					calculateMetadata={calculateVoxMetadata}
					durationInFrames={2250}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{brand: {name: 'Fida Delivery', primary: '#E31E24', secondary: '#8E0D12', accent: '#FF7A59', background: '#F1EBDD', text: '#141414', logo: 'brands/fida/logo-white.png'}, narration: 'audio/fida-origin-narration.mp3', music: 'audio/ambient-76s.wav', musicVolume: 0.22, duration: 75, scenes: [{type: 'map', start: 0, from: 'Addis Ababa', to: 'Bishoftu', distance: '47 km', distanceAt: 2.38, region: 'ETHIOPIA · OROMIA', note: 'Oromia\'s fastest-growing city', noteAt: 6.33}, {type: 'problem', start: 8.72, wants: [{text: 'Food', at: 8.98}, {text: 'Groceries', at: 9.53}, {text: 'Medicine', at: 11.1}], items: [{label: 'A phone call', icon: 'phone', at: 14.56}, {label: 'An informal courier', icon: 'courier', at: 16.33}], verdict: 'Too often, they let you down.', verdictAt: 17.4}, {type: 'notebook', start: 21.04, title: 'Before a single line of code…', lines: [{text: 'a local team went into the field', at: 23.92}, {text: 'for months', at: 25.07}]}, {type: 'counter', start: 27.05, value: 200, suffix: '+', countAt: 28.27, label: 'Bishoftu residents surveyed', tags: [{text: 'Neighbourhoods', at: 30.48}, {text: 'Income levels', at: 31.8}, {text: 'Ages', at: 32.86}]}, {type: 'findings', start: 34.32, title: 'The answers were clear.', items: [{text: 'Most had no reliable delivery', at: 35.83}, {text: 'Groceries & pharmacy, not just food', at: 40.0}, {text: 'Pay with telebirr & CBE Birr', at: 43.52}, {text: 'See the order, live', at: 48.48}]}, {type: 'gap', start: 52.4, existing: 'Phone calls & informal couriers', needed: 'Reliable · many services · digital pay · live tracking', title: 'THE GAP'}, {type: 'stamp', start: 57.45, title: 'Fida', sub: 'EST. 2026'}, {type: 'services', start: 58.75, title: 'One app for', items: [{text: 'Food', at: 59.31}, {text: 'Groceries', at: 59.92}, {text: 'Pharmacy', at: 61.32}, {text: 'Parcels', at: 62.04}]}, {type: 'screens', start: 63.3, items: [{image: 'brands/fida/screens/4-pay.png', label: 'Pay your way', at: 63.44}, {image: 'brands/fida/screens/5-tracking.png', label: 'Track your rider', at: 63.83}]}, {type: 'photo', start: 67.3, image: 'brands/fida/story/handover.png', caption: 'Built in Bishoftu, for Bishoftu.', captionAt: 69.84}], sfx: true, captions: []}}
				/>
			</Folder>
			<Folder name="Overlays">
				<Composition
					id="LowerThird-16x9"
					component={LowerThird}
					schema={lowerThirdSchema}
					durationInFrames={180}
					fps={30}
					width={1920}
					height={1080}
					defaultProps={{title: 'Your Name', subtitle: 'Nail artist · የጥፍር ጥበብ ባለሙያ', accent: '#F7C59F', panel: '#1A0F14', text: '#FFF7F2'}}
				/>
				<Composition
					id="LowerThird-9x16"
					component={LowerThird}
					schema={lowerThirdSchema}
					durationInFrames={180}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{title: 'Your Name', subtitle: 'Nail artist · የጥፍር ጥበብ ባለሙያ', accent: '#F7C59F', panel: '#1A0F14', text: '#FFF7F2'}}
				/>
			</Folder>
		</>
	);
};
