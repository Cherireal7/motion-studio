import {Composition, Folder, Still} from 'remotion';
import {Announcement, announcementSchema} from './compositions/Announcement';
import {AppFlowPromo, appFlowPromoSchema, calculateAppFlowMetadata} from './compositions/AppFlowPromo';
import {AppShowcase, appShowcaseSchema} from './compositions/AppShowcase';
import {BrandSizzle, brandSizzleSchema, calculateSizzleMetadata} from './compositions/BrandSizzle';
import {KineticText, kineticTextSchema} from './compositions/KineticText';
import {LogoReveal, logoRevealSchema} from './compositions/LogoReveal';
import {LowerThird, lowerThirdSchema} from './compositions/LowerThird';
import {ProductPromo, productPromoSchema} from './compositions/ProductPromo';
import {Graphic, graphicSchema} from './compositions/Graphic';
import {DeskStory, calculateDeskStoryMetadata, deskStorySchema} from './compositions/DeskStory';
import {DocStory, calculateDocStoryMetadata, docStorySchema} from './compositions/DocStory';
import {IntroReel, calculateIntroReelMetadata, introReelSchema} from './compositions/IntroReel';
import {GraphRide, ImageTour, PathStory, calculateGraphRideMetadata, calculateImageTourMetadata, calculatePathStoryMetadata, graphRideSchema, imageTourSchema, pathStorySchema} from './compositions/Journeys';
import {MapJourney, calculateMapJourneyMetadata, mapJourneySchema} from './compositions/MapJourney';
import {MinimalStory, calculateMinimalMetadata, minimalStorySchema} from './compositions/MinimalStory';
import {Timeline, calculateTimelineMetadata, timelineSchema} from './compositions/Timeline';
import {MotionElement, calculateMotionElementMetadata, motionElementSchema} from './compositions/MotionElement';
import {SmokeTest} from './compositions/SmokeTest';
import {Specimen} from './compositions/Specimen';
import {TextOverlay, calculateTextOverlayMetadata, textOverlaySchema} from './compositions/TextOverlay';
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
			<Folder name="MapJourney">
				<Composition
					id="MapJourney-9x16"
					component={MapJourney}
					schema={mapJourneySchema}
					calculateMetadata={calculateMapJourneyMetadata}
					durationInFrames={360}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{map: '', mapWidth: 1600, mapHeight: 2000, stops: [{x: 0.3, y: 0.78, label: 'Home'}, {x: 0.62, y: 0.6, label: 'Market'}, {x: 0.36, y: 0.38, label: 'Studio'}, {x: 0.7, y: 0.2, label: 'Airport'}], title: 'One day, four stops', duration: 12, lineColor: '#FF5A3C', labelColor: '#FFFFFF', dashed: false, curve: 0.22, tilt: 48, zoom: 2.4, overview: true, music: ''}}
				/>
			</Folder>
			<Folder name="PathStory">
				<Composition
					id="PathStory-9x16"
					component={PathStory}
					schema={pathStorySchema}
					calculateMetadata={calculatePathStoryMetadata}
					durationInFrames={420}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{title: 'How an order travels', duration: 14, lineColor: '#2F6BFF', tilt: 20, zoom: 1.35, overview: true, music: '', paper: 'light', items: [{tag: 'Step 1', label: 'You order', detail: 'Pick a shop, add to cart, pay.'}, {tag: 'Step 2', label: 'Shop confirms', detail: 'Usually within a minute.'}, {tag: 'Step 3', label: 'Rider picks up', detail: 'You can follow on the map.'}, {tag: 'Step 4', label: 'At your door', detail: 'ትዕዛዝዎ ደርሷል'}]}}
				/>
			</Folder>
			<Folder name="GraphRide">
				<Composition
					id="GraphRide-9x16"
					component={GraphRide}
					schema={graphRideSchema}
					calculateMetadata={calculateGraphRideMetadata}
					durationInFrames={300}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{title: 'Orders per week', duration: 10, lineColor: '#33CDB4', tilt: 22, zoom: 1.7, overview: true, music: '', values: [120, 180, 150, 260, 310, 290, 420, 560, 610, 820], labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10'], prefix: '', suffix: '', decimals: 0}}
				/>
			</Folder>
			<Folder name="ImageTour">
				<Composition
					id="ImageTour-9x16"
					component={ImageTour}
					schema={imageTourSchema}
					calculateMetadata={calculateImageTourMetadata}
					durationInFrames={300}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{title: 'Three things to notice', duration: 10, lineColor: '#FFB547', tilt: 30, zoom: 2.6, overview: true, music: '', image: '', imageWidth: 1600, imageHeight: 2000, labelColor: '#FFFFFF', spots: [{x: 0.3, y: 0.25, label: 'Start here'}, {x: 0.66, y: 0.5, label: 'Then this'}, {x: 0.38, y: 0.76, label: 'Finish'}]}}
				/>
			</Folder>
			<Folder name="IntroReel">
				<Composition
					id="IntroReel-9x16"
					component={IntroReel}
					schema={introReelSchema}
					calculateMetadata={calculateIntroReelMetadata}
					durationInFrames={900}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{music: 'audio/bright-pop-30s.wav', musicVolume: 0.7, duration: 30, bpm: 112, accent: '#FF7A3C', accent2: '#33CDB4', sfx: true, captions: [{text: 'Meet', start: 0.3, end: 0.7, cue: 0}, {text: 'the', start: 0.7, end: 0.9, cue: 0}, {text: 'studio', start: 0.9, end: 1.6, cue: 0}], scenes: [{type: 'hook', start: 0, lines: ['Small team.', 'Big ideas.'], sub: 'A two-line hook'}, {type: 'name', start: 3.2, kicker: 'Hello, we are', name: 'Northgate Studio', nick: 'est. 2020', role: 'Design and engineering for small businesses', mark: 'small businesses', chips: ['Riverside', 'Open for projects']}, {type: 'journey', start: 7.5, title: 'The road so far', paper: 'light', items: [{tag: '2020', label: 'Two friends', detail: 'One shared desk.'}, {tag: '2022', label: 'First product', detail: 'Launched to 100 users.'}, {tag: 'Now', label: 'A team of six', detail: 'Clients on two continents.'}]}, {type: 'stats', start: 15, title: 'In numbers', items: [{value: 24, suffix: '+', label: 'projects shipped'}, {value: 6, label: 'people'}, {value: 98, suffix: '%', label: 'on-time delivery'}]}, {type: 'tags', start: 19, title: 'What we make', paper: 'light', items: [{text: 'Websites'}, {text: 'Mobile apps'}, {text: 'Brand identity'}, {text: 'Dashboards'}, {text: 'Online shops'}]}, {type: 'photo', start: 21.2, image: '', imageAspect: 1.4, look: 'lofi', kicker: 'meanwhile…', caption: 'Quality control'}, {type: 'screens', start: 22, title: 'Recent work', images: ['', '', ''], caption: 'Three screens from a recent app'}, {type: 'map', start: 24.5, title: 'Near and far', map: '', mapWidth: 1600, mapHeight: 2000, stops: [{x: 0.3, y: 0.7, label: 'Studio'}, {x: 0.7, y: 0.3, label: 'Clients'}], zoom: 2.2, tilt: 44}, {type: 'end', start: 27, headline: 'Say hello', links: ['northgate.example', 'hello@northgate.example'], note: 'Open for projects'}]}}
				/>
				<Composition
					id="IntroReel-16x9"
					component={IntroReel}
					schema={introReelSchema}
					calculateMetadata={calculateIntroReelMetadata}
					durationInFrames={900}
					fps={30}
					width={1920}
					height={1080}
					defaultProps={{music: 'audio/bright-pop-30s.wav', musicVolume: 0.7, duration: 30, bpm: 112, accent: '#FF7A3C', accent2: '#33CDB4', sfx: true, captions: [{text: 'Meet', start: 0.3, end: 0.7, cue: 0}, {text: 'the', start: 0.7, end: 0.9, cue: 0}, {text: 'studio', start: 0.9, end: 1.6, cue: 0}], scenes: [{type: 'hook', start: 0, lines: ['Small team.', 'Big ideas.'], sub: 'A two-line hook'}, {type: 'name', start: 3.2, kicker: 'Hello, we are', name: 'Northgate Studio', nick: 'est. 2020', role: 'Design and engineering for small businesses', mark: 'small businesses', chips: ['Riverside', 'Open for projects']}, {type: 'journey', start: 7.5, title: 'The road so far', paper: 'light', items: [{tag: '2020', label: 'Two friends', detail: 'One shared desk.'}, {tag: '2022', label: 'First product', detail: 'Launched to 100 users.'}, {tag: 'Now', label: 'A team of six', detail: 'Clients on two continents.'}]}, {type: 'stats', start: 15, title: 'In numbers', items: [{value: 24, suffix: '+', label: 'projects shipped'}, {value: 6, label: 'people'}, {value: 98, suffix: '%', label: 'on-time delivery'}]}, {type: 'tags', start: 19, title: 'What we make', paper: 'light', items: [{text: 'Websites'}, {text: 'Mobile apps'}, {text: 'Brand identity'}, {text: 'Dashboards'}, {text: 'Online shops'}]}, {type: 'photo', start: 21.2, image: '', imageAspect: 1.4, look: 'lofi', kicker: 'meanwhile…', caption: 'Quality control'}, {type: 'screens', start: 22, title: 'Recent work', images: ['', '', ''], caption: 'Three screens from a recent app'}, {type: 'map', start: 24.5, title: 'Near and far', map: '', mapWidth: 1600, mapHeight: 2000, stops: [{x: 0.3, y: 0.7, label: 'Studio'}, {x: 0.7, y: 0.3, label: 'Clients'}], zoom: 2.2, tilt: 44}, {type: 'end', start: 27, headline: 'Say hello', links: ['northgate.example', 'hello@northgate.example'], note: 'Open for projects'}]}}
				/>
			</Folder>
			<Folder name="DocStory">
				<Composition
					id="DocStory-9x16"
					component={DocStory}
					schema={docStorySchema}
					calculateMetadata={calculateDocStoryMetadata}
					durationInFrames={960}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{narration: '', music: 'audio/ambient-76s.wav', musicVolume: 0.4, duration: 32, accent: '#F5D547', stampColor: '#B3261E', lineColor: '#B3261E', sfx: true, captions: [], scenes: [{type: 'title', start: 0, image: '', title: 'The Printer', subtitle: 'How one workshop changed a city', stamp: '1450 · Riverside'}, {type: 'map', start: 4, map: '', mapWidth: 1600, mapHeight: 1840, stops: [{x: 0.3, y: 0.7, label: 'Riverside', date: 'born 1420'}, {x: 0.55, y: 0.5, label: 'Hilltown', date: 'apprentice 1438'}, {x: 0.68, y: 0.3, label: 'Northgate', date: 'workshop 1450'}], dashed: false, curve: 0.22, zoom: 2.6, tilt: 42, overview: true}, {type: 'document', start: 11, image: '', imageAspect: 0.75, stamp: 'First edition', caption: 'Two hundred copies in a month', mark: 'Two hundred', marks: [{x: 0.1, y: 0.12, w: 0.6, h: 0.05}, {x: 0.1, y: 0.3, w: 0.45, h: 0.05}]}, {type: 'collage', start: 15, title: 'It printed things like this', mark: 'things like this', items: [{image: '', imageAspect: 1.4, label: 'Pamphlets', stamp: '1451'}, {label: 'Almanacs'}, {label: 'Song sheets'}, {image: '', imageAspect: 0.8, label: 'Maps'}]}, {type: 'stats', start: 18.5, title: 'By the first winter', items: [{value: '200', label: 'copies a month'}, {value: '6', label: 'apprentices'}]}, {type: 'photo', start: 21, image: '', imageAspect: 1.3, stamp: 'Northgate · 1451', caption: 'The workshop that never slept', mark: 'never slept', note: 'painted later'}, {type: 'quote', start: 25, text: 'Ink is cheaper than silence.', mark: 'cheaper', attribution: 'Workshop ledger, 1452', paper: 'dark'}, {type: 'end', start: 28, image: '', title: '1420 – 1468', subtitle: 'Riverside to Northgate', line: 'Still read, centuries later.', mark: 'Still read', credits: 'Images: your sources here'}]}}
				/>
				<Composition
					id="DocStory-16x9"
					component={DocStory}
					schema={docStorySchema}
					calculateMetadata={calculateDocStoryMetadata}
					durationInFrames={960}
					fps={30}
					width={1920}
					height={1080}
					defaultProps={{narration: '', music: 'audio/ambient-76s.wav', musicVolume: 0.4, duration: 32, accent: '#F5D547', stampColor: '#B3261E', lineColor: '#B3261E', sfx: true, captions: [], scenes: [{type: 'title', start: 0, image: '', title: 'The Printer', subtitle: 'How one workshop changed a city', stamp: '1450 · Riverside'}, {type: 'map', start: 4, map: '', mapWidth: 1600, mapHeight: 1840, stops: [{x: 0.3, y: 0.7, label: 'Riverside', date: 'born 1420'}, {x: 0.55, y: 0.5, label: 'Hilltown', date: 'apprentice 1438'}, {x: 0.68, y: 0.3, label: 'Northgate', date: 'workshop 1450'}], dashed: false, curve: 0.22, zoom: 2.6, tilt: 42, overview: true}, {type: 'document', start: 11, image: '', imageAspect: 0.75, stamp: 'First edition', caption: 'Two hundred copies in a month', mark: 'Two hundred', marks: [{x: 0.1, y: 0.12, w: 0.6, h: 0.05}, {x: 0.1, y: 0.3, w: 0.45, h: 0.05}]}, {type: 'collage', start: 15, title: 'It printed things like this', mark: 'things like this', items: [{image: '', imageAspect: 1.4, label: 'Pamphlets', stamp: '1451'}, {label: 'Almanacs'}, {label: 'Song sheets'}, {image: '', imageAspect: 0.8, label: 'Maps'}]}, {type: 'stats', start: 18.5, title: 'By the first winter', items: [{value: '200', label: 'copies a month'}, {value: '6', label: 'apprentices'}]}, {type: 'photo', start: 21, image: '', imageAspect: 1.3, stamp: 'Northgate · 1451', caption: 'The workshop that never slept', mark: 'never slept', note: 'painted later'}, {type: 'quote', start: 25, text: 'Ink is cheaper than silence.', mark: 'cheaper', attribution: 'Workshop ledger, 1452', paper: 'dark'}, {type: 'end', start: 28, image: '', title: '1420 – 1468', subtitle: 'Riverside to Northgate', line: 'Still read, centuries later.', mark: 'Still read', credits: 'Images: your sources here'}]}}
				/>
			</Folder>
			<Folder name="DeskStory">
				<Composition
					id="DeskStory-9x16"
					component={DeskStory}
					schema={deskStorySchema}
					calculateMetadata={calculateDeskStoryMetadata}
					durationInFrames={1500}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{narration: '', duration: 50, accent: '#F5D547', stampColor: '#B3261E', sfx: true, sfxVolume: 0.6, captions: [{text: 'Hello', start: 0.5, end: 0.8, cue: 0}, {text: 'from', start: 0.84, end: 1.14, cue: 0}, {text: 'the', start: 1.3, end: 1.6, cue: 1}, {text: 'Kite', start: 1.64, end: 1.94, cue: 1}, {text: 'Lab', start: 1.98, end: 2.28, cue: 1}, {text: 'Some', start: 4.4, end: 4.7, cue: 2}, {text: 'days', start: 4.74, end: 5.04, cue: 2}, {text: 'the', start: 5.08, end: 5.38, cue: 2}, {text: 'wind', start: 5.5, end: 5.8, cue: 3}, {text: 'drops', start: 5.84, end: 6.14, cue: 3}, {text: 'then', start: 8, end: 8.3, cue: 4}, {text: 'it', start: 8.34, end: 8.64, cue: 4}, {text: 'picks', start: 8.68, end: 8.98, cue: 4}, {text: 'up', start: 9.02, end: 9.32, cue: 4}, {text: 'Here', start: 11.4, end: 11.7, cue: 5}, {text: 'is', start: 11.74, end: 12.04, cue: 5}, {text: 'what', start: 12.08, end: 12.38, cue: 5}, {text: 'we', start: 12.5, end: 12.8, cue: 6}, {text: 'built', start: 12.84, end: 13.14, cue: 6}, {text: 'In', start: 18.4, end: 18.7, cue: 7}, {text: 'numbers', start: 18.74, end: 19.04, cue: 7}, {text: '140', start: 19.6, end: 19.9, cue: 8}, {text: 'kites', start: 19.94, end: 20.24, cue: 8}, {text: 'flown', start: 20.28, end: 20.58, cue: 8}, {text: 'After', start: 23, end: 23.3, cue: 9}, {text: 'hours', start: 23.34, end: 23.64, cue: 9}, {text: 'we', start: 23.68, end: 23.98, cue: 9}, {text: 'translate', start: 24.2, end: 24.5, cue: 10}, {text: 'old', start: 24.54, end: 24.84, cue: 10}, {text: 'manuals', start: 24.88, end: 25.18, cue: 10}, {text: 'A', start: 35.4, end: 35.7, cue: 11}, {text: 'kite', start: 35.74, end: 36.04, cue: 11}, {text: 'rises', start: 36.08, end: 36.38, cue: 11}, {text: 'against', start: 36.6, end: 36.9, cue: 12}, {text: 'the', start: 36.94, end: 37.24, cue: 12}, {text: 'wind', start: 37.28, end: 37.58, cue: 12}, {text: 'Come', start: 45.9, end: 46.2, cue: 13}, {text: 'fly', start: 46.24, end: 46.54, cue: 13}, {text: 'with', start: 46.58, end: 46.88, cue: 13}, {text: 'us', start: 46.92, end: 47.22, cue: 13}], tiles: [{type: 'title', at: 0, kicker: 'Hello from', heading: 'The Kite Lab', sub: 'Paper, string and a lot of wind', mark: 'a lot of wind', stamp: 'EST. 2019', note: 'that is us', picture: {src: '', treatment: 'grain'}, stickers: [{src: '', x: 0.84, y: 0.14, w: 0.2, rot: 10}]}, {type: 'photo', at: 4, picture: {src: '', treatment: 'grain'}, kicker: 'When the wind drops', note: 'still smiling', stamp: 'FIELD DAY', enter: 'punch'}, {type: 'photo', at: 7.6, picture: {src: ''}, kicker: 'Then it picks up again', kickerPosition: 'bottom', enter: 'calm'}, {type: 'wall', at: 11, heading: 'Things we built', mark: 'built', items: [{frame: 'browser', title: 'Kite Planner', sub: 'Plan a build in five minutes', at: 11}, {frame: 'phone', title: 'Wind Watch', sub: 'Gusts, live, for the whole field', at: 12.3}, {frame: 'card', title: 'Spool Kit', sub: 'Open hardware, printed at home', stamp: 'V2', at: 13.3}, {frame: 'print', title: 'Field Notes', sub: 'A zine, four issues so far', at: 14.4}, {frame: 'browser', title: 'Kite Club', sub: 'Sixty members and a waiting list', stamp: 'NEW', at: 15.6}]}, {type: 'stats', at: 18, heading: 'The lab in numbers', mark: 'numbers', items: [{value: '2019', label: 'first kite, first crash'}, {value: '140+', label: 'kites flown'}, {value: '12', label: 'workshops a year'}, {value: '3', label: 'lost to trees'}, {value: '8 KM', label: 'longest line'}, {value: '1', label: 'very patient dog'}]}, {type: 'cluster', at: 22.6, heading: 'After hours', mark: 'hours', items: [{vignette: 'translate', label: 'Translating old manuals', note: 'one page a night', at: 22.6, from: ['Der Drache steigt', 'gegen den Wind.'], to: ['The kite rises', 'against the wind.'], stamp: '1921 > 2026'}, {vignette: 'read', label: 'Reading', note: 'mostly about weather', at: 25.6}, {vignette: 'sketch', label: 'Designing', note: 'pencil first', at: 27.2, device: 'phone'}, {vignette: 'code', label: 'Coding', note: 'small tools for the club', at: 28.8, paw: true, lines: ['const wind = read(field);', 'if (wind > 12) fly();', '// else: tea']}, {vignette: 'think', label: 'Product thinking', note: 'who is it for?', at: 31, notes: ['Who flies?', 'What breaks?', 'Fix one thing']}, {vignette: 'none', label: 'And the dog', note: 'chief of quality', at: 33, picture: '', sticker: ''}]}, {type: 'quote', at: 35.4, text: 'A kite rises against the wind, not with it.', mark: 'against the wind', attribution: 'Written on the workshop wall'}, {type: 'map', at: 39.4, map: '', mapWidth: 1600, mapHeight: 1840, stops: [{x: 0.28, y: 0.72, label: 'The shed', date: '2019'}, {x: 0.52, y: 0.48, label: 'The field', date: 'every Saturday'}, {x: 0.72, y: 0.26, label: 'The coast', date: 'big-wind days'}], zoom: 2.2, tilt: 26}, {type: 'end', at: 45.6, heading: 'Come fly with us', sub: 'Saturdays at the field', line: 'Bring string. We have paper.', mark: 'We have paper', links: ['kitelab.example'], picture: {src: ''}, note: 'see you there', credits: 'Pictures: your sources here'}]}}
				/>
				<Composition
					id="DeskStory-16x9"
					component={DeskStory}
					schema={deskStorySchema}
					calculateMetadata={calculateDeskStoryMetadata}
					durationInFrames={1500}
					fps={30}
					width={1920}
					height={1080}
					defaultProps={{narration: '', duration: 50, accent: '#F5D547', stampColor: '#B3261E', sfx: true, sfxVolume: 0.6, captions: [{text: 'Hello', start: 0.5, end: 0.8, cue: 0}, {text: 'from', start: 0.84, end: 1.14, cue: 0}, {text: 'the', start: 1.3, end: 1.6, cue: 1}, {text: 'Kite', start: 1.64, end: 1.94, cue: 1}, {text: 'Lab', start: 1.98, end: 2.28, cue: 1}, {text: 'Some', start: 4.4, end: 4.7, cue: 2}, {text: 'days', start: 4.74, end: 5.04, cue: 2}, {text: 'the', start: 5.08, end: 5.38, cue: 2}, {text: 'wind', start: 5.5, end: 5.8, cue: 3}, {text: 'drops', start: 5.84, end: 6.14, cue: 3}, {text: 'then', start: 8, end: 8.3, cue: 4}, {text: 'it', start: 8.34, end: 8.64, cue: 4}, {text: 'picks', start: 8.68, end: 8.98, cue: 4}, {text: 'up', start: 9.02, end: 9.32, cue: 4}, {text: 'Here', start: 11.4, end: 11.7, cue: 5}, {text: 'is', start: 11.74, end: 12.04, cue: 5}, {text: 'what', start: 12.08, end: 12.38, cue: 5}, {text: 'we', start: 12.5, end: 12.8, cue: 6}, {text: 'built', start: 12.84, end: 13.14, cue: 6}, {text: 'In', start: 18.4, end: 18.7, cue: 7}, {text: 'numbers', start: 18.74, end: 19.04, cue: 7}, {text: '140', start: 19.6, end: 19.9, cue: 8}, {text: 'kites', start: 19.94, end: 20.24, cue: 8}, {text: 'flown', start: 20.28, end: 20.58, cue: 8}, {text: 'After', start: 23, end: 23.3, cue: 9}, {text: 'hours', start: 23.34, end: 23.64, cue: 9}, {text: 'we', start: 23.68, end: 23.98, cue: 9}, {text: 'translate', start: 24.2, end: 24.5, cue: 10}, {text: 'old', start: 24.54, end: 24.84, cue: 10}, {text: 'manuals', start: 24.88, end: 25.18, cue: 10}, {text: 'A', start: 35.4, end: 35.7, cue: 11}, {text: 'kite', start: 35.74, end: 36.04, cue: 11}, {text: 'rises', start: 36.08, end: 36.38, cue: 11}, {text: 'against', start: 36.6, end: 36.9, cue: 12}, {text: 'the', start: 36.94, end: 37.24, cue: 12}, {text: 'wind', start: 37.28, end: 37.58, cue: 12}, {text: 'Come', start: 45.9, end: 46.2, cue: 13}, {text: 'fly', start: 46.24, end: 46.54, cue: 13}, {text: 'with', start: 46.58, end: 46.88, cue: 13}, {text: 'us', start: 46.92, end: 47.22, cue: 13}], tiles: [{type: 'title', at: 0, kicker: 'Hello from', heading: 'The Kite Lab', sub: 'Paper, string and a lot of wind', mark: 'a lot of wind', stamp: 'EST. 2019', note: 'that is us', picture: {src: '', treatment: 'grain'}, stickers: [{src: '', x: 0.84, y: 0.14, w: 0.2, rot: 10}]}, {type: 'photo', at: 4, picture: {src: '', treatment: 'grain'}, kicker: 'When the wind drops', note: 'still smiling', stamp: 'FIELD DAY', enter: 'punch'}, {type: 'photo', at: 7.6, picture: {src: ''}, kicker: 'Then it picks up again', kickerPosition: 'bottom', enter: 'calm'}, {type: 'wall', at: 11, heading: 'Things we built', mark: 'built', items: [{frame: 'browser', title: 'Kite Planner', sub: 'Plan a build in five minutes', at: 11}, {frame: 'phone', title: 'Wind Watch', sub: 'Gusts, live, for the whole field', at: 12.3}, {frame: 'card', title: 'Spool Kit', sub: 'Open hardware, printed at home', stamp: 'V2', at: 13.3}, {frame: 'print', title: 'Field Notes', sub: 'A zine, four issues so far', at: 14.4}, {frame: 'browser', title: 'Kite Club', sub: 'Sixty members and a waiting list', stamp: 'NEW', at: 15.6}]}, {type: 'stats', at: 18, heading: 'The lab in numbers', mark: 'numbers', items: [{value: '2019', label: 'first kite, first crash'}, {value: '140+', label: 'kites flown'}, {value: '12', label: 'workshops a year'}, {value: '3', label: 'lost to trees'}, {value: '8 KM', label: 'longest line'}, {value: '1', label: 'very patient dog'}]}, {type: 'cluster', at: 22.6, heading: 'After hours', mark: 'hours', items: [{vignette: 'translate', label: 'Translating old manuals', note: 'one page a night', at: 22.6, from: ['Der Drache steigt', 'gegen den Wind.'], to: ['The kite rises', 'against the wind.'], stamp: '1921 > 2026'}, {vignette: 'read', label: 'Reading', note: 'mostly about weather', at: 25.6}, {vignette: 'sketch', label: 'Designing', note: 'pencil first', at: 27.2, device: 'phone'}, {vignette: 'code', label: 'Coding', note: 'small tools for the club', at: 28.8, paw: true, lines: ['const wind = read(field);', 'if (wind > 12) fly();', '// else: tea']}, {vignette: 'think', label: 'Product thinking', note: 'who is it for?', at: 31, notes: ['Who flies?', 'What breaks?', 'Fix one thing']}, {vignette: 'none', label: 'And the dog', note: 'chief of quality', at: 33, picture: '', sticker: ''}]}, {type: 'quote', at: 35.4, text: 'A kite rises against the wind, not with it.', mark: 'against the wind', attribution: 'Written on the workshop wall'}, {type: 'map', at: 39.4, map: '', mapWidth: 1600, mapHeight: 1840, stops: [{x: 0.28, y: 0.72, label: 'The shed', date: '2019'}, {x: 0.52, y: 0.48, label: 'The field', date: 'every Saturday'}, {x: 0.72, y: 0.26, label: 'The coast', date: 'big-wind days'}], zoom: 2.2, tilt: 26}, {type: 'end', at: 45.6, heading: 'Come fly with us', sub: 'Saturdays at the field', line: 'Bring string. We have paper.', mark: 'We have paper', links: ['kitelab.example'], picture: {src: ''}, note: 'see you there', credits: 'Pictures: your sources here'}]}}
				/>
			</Folder>
			<Folder name="Timeline">
				<Composition
					id="Timeline-9x16"
					component={Timeline}
					schema={timelineSchema}
					calculateMetadata={calculateTimelineMetadata}
					durationInFrames={240}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{version: 1, duration: 8, background: '#101014', tracks: [{id: 'text', name: 'Text', kind: 'text', clips: [{id: 't1', start: 0.4, length: 3, kind: 'text', text: 'A timeline you can edit', style: 'headline', motion: 'slam', size: 9, color: '#FFFFFF', accent: '#FB7A3C', x: 50, y: 30, align: 'center'}, {id: 't2', start: 4, length: 3.4, kind: 'text', text: 'ጥበብ · Tibeb', style: 'editorial', typeface: 'noto-serif-ethiopic', motion: 'rise', size: 10, color: '#FFFFFF', accent: '#33CDB4', x: 50, y: 62, align: 'center'}]}, {id: 'video', name: 'Video', kind: 'video', clips: [{id: 'v1', start: 0, length: 4, kind: 'image', src: 'textures/paper-rough-dark.png', in: 0, volume: 1, fit: 'cover', scale: 1, x: 0, y: 0, opacity: 1, zoom: 0.15}, {id: 'v2', start: 4, length: 4, kind: 'image', src: 'textures/canvas-paint.png', in: 0, volume: 1, fit: 'cover', scale: 1, x: 0, y: 0, opacity: 1, zoom: -0.1}]}, {id: 'music', name: 'Music', kind: 'audio', clips: [{id: 'm1', start: 0, length: 8, kind: 'audio', src: 'audio/calm-lofi-30s.wav', in: 0, volume: 0.6, fadeIn: 0.4, fadeOut: 1.2}]}, {id: 'sfx', name: 'SFX', kind: 'audio', clips: [{id: 's1', start: 0.4, length: 0.6, kind: 'audio', src: 'audio/sfx/impact-thud.wav', in: 0, volume: 0.3, fadeIn: 0, fadeOut: 0}]}]}}
				/>
				<Composition
					id="Timeline-16x9"
					component={Timeline}
					schema={timelineSchema}
					calculateMetadata={calculateTimelineMetadata}
					durationInFrames={240}
					fps={30}
					width={1920}
					height={1080}
					defaultProps={{version: 1, duration: 8, background: '#101014', tracks: [{id: 'text', name: 'Text', kind: 'text', clips: [{id: 't1', start: 0.4, length: 3, kind: 'text', text: 'A timeline you can edit', style: 'headline', motion: 'slam', size: 9, color: '#FFFFFF', accent: '#FB7A3C', x: 50, y: 30, align: 'center'}, {id: 't2', start: 4, length: 3.4, kind: 'text', text: 'ጥበብ · Tibeb', style: 'editorial', typeface: 'noto-serif-ethiopic', motion: 'rise', size: 10, color: '#FFFFFF', accent: '#33CDB4', x: 50, y: 62, align: 'center'}]}, {id: 'video', name: 'Video', kind: 'video', clips: [{id: 'v1', start: 0, length: 4, kind: 'image', src: 'textures/paper-rough-dark.png', in: 0, volume: 1, fit: 'cover', scale: 1, x: 0, y: 0, opacity: 1, zoom: 0.15}, {id: 'v2', start: 4, length: 4, kind: 'image', src: 'textures/canvas-paint.png', in: 0, volume: 1, fit: 'cover', scale: 1, x: 0, y: 0, opacity: 1, zoom: -0.1}]}, {id: 'music', name: 'Music', kind: 'audio', clips: [{id: 'm1', start: 0, length: 8, kind: 'audio', src: 'audio/calm-lofi-30s.wav', in: 0, volume: 0.6, fadeIn: 0.4, fadeOut: 1.2}]}, {id: 'sfx', name: 'SFX', kind: 'audio', clips: [{id: 's1', start: 0.4, length: 0.6, kind: 'audio', src: 'audio/sfx/impact-thud.wav', in: 0, volume: 0.3, fadeIn: 0, fadeOut: 0}]}]}}
				/>
			</Folder>
			<Folder name="MinimalStory">
				<Composition
					id="MinimalStory-9x16"
					component={MinimalStory}
					schema={minimalStorySchema}
					calculateMetadata={calculateMinimalMetadata}
					durationInFrames={1050}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{aroll: '', narration: '', music: 'audio/calm-lofi-30s.wav', musicVolume: 0.5, duration: 35, accent: '#2F6BFF', sfx: true, scenes: [{type: 'aroll', start: 0, captions: [{text: 'Most people learn', at: 0.2, emphasis: [2]}, {text: 'in four different ways', at: 1.6, emphasis: [1]}]}, {type: 'graph', start: 3, mode: 'steps', steps: 5, lines: [{text: 'Some climb step by step', emphasis: [1]}]}, {type: 'aroll', start: 6.2, captions: [{text: 'Others simply wander', at: 6.4, emphasis: [2]}, {text: 'ሌሎች ይንከራተታሉ', at: 7.4}]}, {type: 'painting', start: 8.4, image: '', lines: [{text: 'A summer by the sea'}, {text: 'then a new city', emphasis: [3]}]}, {type: 'line-text', start: 11.4, paper: 'dark', items: [{text: 'It starts as curiosity'}, {text: 'becomes daily practice', emphasis: [2]}, {text: 'and turns into skill'}]}, {type: 'broll', start: 15.6, media: '', lines: [{text: 'Start again from zero', emphasis: [3]}]}, {type: 'line-illustration', start: 18, paper: 'light', variant: 'zigzag', items: [{label: 'Plant the seed', illustration: 'sprout'}, {label: 'Climb slowly', illustration: 'stairs'}, {label: 'Reach the summit', illustration: 'mountain'}]}, {type: 'center-illustration', start: 22, paper: 'light', illustration: 'spiral', lines: [{text: 'Every seven years', emphasis: [1]}], cycle: ['teacher', 'builder', 'writer', 'farmer']}, {type: 'side-illustration', start: 24.4, paper: 'blue', illustration: 'half-circle', side: 'left', lines: [{text: 'Half is rest'}, {text: 'half is work', emphasis: [2]}], arcText: 'rest · work · rest · work · rest · work'}, {type: 'object-callout', start: 26.8, paper: 'light', illustration: 'key', lines: [{text: 'The only key'}, {text: 'is patience', emphasis: [1]}], labels: ['small steps', 'every day']}, {type: 'line-illustration', start: 29.2, paper: 'dark', variant: 'horizontal', items: [{label: 'One idea', illustration: 'bulb'}, {label: 'One hour', illustration: 'clock'}]}, {type: 'quote', start: 32.6, paper: 'blue', lines: [{text: 'Learn like a craft', emphasis: [3]}, {text: 'ትዕግስት ያሸንፋል'}]}]}}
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
				<Composition
					id="TextOverlay-9x16"
					component={TextOverlay}
					schema={textOverlaySchema}
					calculateMetadata={calculateTextOverlayMetadata}
					durationInFrames={120}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{kind: 'title', text: 'Bishoftu, delivered.', secondary: 'ፈጣን አቅርቦት · Fast delivery', items: ['Food', 'Groceries', 'Pharmacy'], value: 200, prefix: '', suffix: '+', style: 'headline', typeface: 'auto', motion: 'rise', position: 'center', align: 'center', color: '#FFFFFF', accent: '#FFB547', panel: '#14141A', size: 1, seconds: 4}}
				/>
				<Composition
					id="MotionElement-9x16"
					component={MotionElement}
					schema={motionElementSchema}
					calculateMetadata={calculateMotionElementMetadata}
					durationInFrames={75}
					fps={30}
					width={1080}
					height={1920}
					defaultProps={{kind: 'checkmark-pop', color: '#FFFFFF', accent: '#34C759', text: '', seconds: 2.5}}
				/>
				<Still
					id="Graphic-9x16"
					component={Graphic}
					schema={graphicSchema}
					width={1080}
					height={1920}
					defaultProps={{kind: 'arrow-curved-right', color: '#FFFFFF', accent: '#FFD400', text: '', strokeWidth: 22, value: 0.5}}
				/>
			</Folder>
			<Still id="Specimen" component={Specimen} width={2600} height={3250} />
		</>
	);
};
