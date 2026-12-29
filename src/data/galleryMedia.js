/**
 * Structured media catalog for the cinematic "Moments from the Wild" photography
 * experience and the separate "Wild in Motion" wildlife documentary showcase.
 *
 * Every photograph and video is an authentic asset supplied in this project
 * (Videos/gallery and public/media). Original files are never altered or replaced.
 */

export const GALLERY_INTRO = {
  eyebrow: 'Moments from the Wild',
  headingLead: 'Moments from the',
  headingAccent: 'Wild',
  quote: '“Beyond the trails, beyond the wilderness, every encounter tells a story.”',
};

export const MOTION_INTRO = {
  eyebrow: 'Documentary Reels',
  headingLead: 'Wild in',
  headingAccent: 'Motion',
  subtitle: 'Experience the wilderness beyond the photograph.',
};

/**
 * Curated Wildlife & Safari Photography Collection (Photos only — never mixed with videos).
 * Ordered so visitors immediately open on iconic Sri Lankan wildlife photography.
 */
export const GALLERY_PHOTOS = [
  {
    id: 'twin-leopards-trail',
    src: './media/moment-approach.webp',
    thumb: './media/moment-approach-sm.webp',
    width: 1600,
    height: 1067,
    alt: 'Two wild Sri Lankan leopards walking together across a dirt safari track in Yala National Park',
    title: 'Two Shadows on the Trail',
    description:
      'A rare stillness falls over the sunlit dirt road as two wild Sri Lankan leopards emerge together from the forest edge.',
    category: 'Wildlife Sighting',
    location: 'Yala National Park',
    pos: '50% 54%',
    mobilePos: '50% 52%',
    spread: 'hero',
  },
  {
    id: 'silent-hunter-stream',
    src: './media/gallery/yala-leopard-stream.jpg',
    thumb: './media/gallery/thumbs/yala-leopard-stream.jpg',
    width: 1200,
    height: 1600,
    alt: 'Wild Sri Lankan leopard resting along a green forest stream embankment in Yala National Park',
    title: 'The Silent Hunter',
    description:
      'Pausing silently along a lush green embankment above a calm forest stream, watchful and unhurried in its native domain.',
    category: 'Sri Lankan Leopard',
    location: 'Yala National Park',
    pos: '50% 42%',
    mobilePos: '50% 44%',
    spread: 'portrait',
  },
  {
    id: 'emerald-riverbank',
    src: './media/gallery/yala-leopard-bank.jpg',
    thumb: './media/gallery/thumbs/yala-leopard-bank.jpg',
    width: 1200,
    height: 1600,
    alt: 'Sri Lankan leopard walking across lush foliage beside a calm Yala watercourse',
    title: 'Along the Emerald Bank',
    description:
      'Golden rosettes glide effortlessly across verdant foliage as afternoon light catches the quiet bend of a Yala watercourse.',
    category: 'Sri Lankan Leopard',
    location: 'Yala National Park',
    pos: '48% 47%',
    mobilePos: '48% 48%',
    spread: 'portrait',
  },
  {
    id: 'private-safari-drive',
    src: './media/moment-chase.webp',
    thumb: './media/moment-chase-sm.webp',
    width: 1600,
    height: 1067,
    alt: 'Private 4x4 Toyota Land Cruiser safari jeep driving along wilderness trails in Yala National Park, Sri Lanka',
    title: 'Deep into the Wilderness',
    description:
      'Open-air elevated viewing aboard our private 4x4 Land Cruiser as the red dirt tracks wind deeper into the dry-zone forest.',
    category: 'Safari Journey',
    location: 'Yala National Park',
    pos: '48% 48%',
    mobilePos: '50% 48%',
    spread: 'wide',
  },
  {
    id: 'memories-with-guide',
    src: './media/gallery/yala-happy-guests-guide.jpg',
    thumb: './media/gallery/thumbs/yala-happy-guests-guide.jpg',
    width: 720,
    height: 540,
    alt: 'Safari guests smiling beside a private Yala safari jeep with their local wildlife guide',
    title: 'Stories Beside the Jeep',
    description:
      'Unforgettable memories gathered beside our safari vehicle with the guides who know every turn of the wilderness.',
    category: 'Happy Guests',
    location: 'Yala National Park',
    pos: '50% 24%',
    mobilePos: '50% 24%',
    spread: 'standard',
  },
  {
    id: 'wilderness-keepsake',
    src: './media/gallery/yala-guests-hilux-feather.jpg',
    thumb: './media/gallery/thumbs/yala-guests-hilux-feather.jpg',
    width: 1536,
    height: 2048,
    alt: 'International travellers smiling beside Wild Yala Safari Toyota Hilux 4x4 with a wild peacock feather',
    title: 'Keepsakes of the Trail',
    description:
      'A wild peacock feather discovered along the safari road — shared smiles beside our Toyota Hilux after an unforgettable morning drive.',
    category: 'Guest Moments',
    location: 'Yala National Park',
    pos: '50% 47%',
    mobilePos: '50% 45%',
    spread: 'portrait',
  },
  {
    id: 'smiles-on-the-track',
    src: './media/moment-golden.webp',
    thumb: './media/moment-golden-sm.webp',
    width: 1200,
    height: 1600,
    alt: 'Guests enjoying front-row wildlife viewing from an open-air Yala safari jeep with a local tracker',
    title: 'Front-Row to the Wild',
    description:
      'Quiet anticipation and genuine joy from the safari deck as our local tracker reads fresh signs along the morning trail.',
    category: 'Guest Moments',
    location: 'Yala National Park',
    pos: '50% 28%',
    mobilePos: '50% 24%',
    spread: 'portrait',
  },
  {
    id: 'after-sunset-drive',
    src: './media/moment-roar.webp',
    thumb: './media/moment-roar-sm.webp',
    width: 1600,
    height: 1067,
    alt: 'Travellers sharing safari stories under warm lantern light after a sunset drive in Yala, Sri Lanka',
    title: 'After the Sunset Drive',
    description:
      'Lantern light, laughter and wildlife stories exchanged long after the golden hour fades over Yala’s canopy.',
    category: 'Camp Evenings',
    location: 'Yala, Sri Lanka',
    pos: '50% 22%',
    mobilePos: '50% 22%',
    spread: 'hero',
  },
];

/**
 * Separate Documentary Video Experience ("Wild in Motion").
 * Videos load strictly on demand (poster thumbnail shown upfront; stream loads only on play).
 */
export const GALLERY_VIDEOS = [
  {
    id: 'waterhole-prowler',
    src: './media/gallery/yala-leopard-waterhole.mp4',
    poster: './media/gallery/posters/yala-leopard-waterhole.jpg',
    title: 'The Waterhole Prowler',
    description:
      'A wild Sri Lankan leopard strides calmly along a sunlit waterhole shoreline, its golden silhouette mirrored in the quiet water.',
    category: 'Sri Lankan Leopard',
    location: 'Yala Waterhole',
    orientation: 'portrait',
    duration: '0:37',
  },
  {
    id: 'descent-from-canopy',
    src: './media/gallery/yala-leopard-tree-leap.mp4',
    poster: './media/gallery/posters/yala-leopard-tree-leap.jpg',
    title: 'Descent from the Canopy',
    description:
      'Perched high in a towering dry-zone tree, a magnificent leopard leaps cleanly to the red earth and strolls unhurriedly past watching safari jeeps.',
    category: 'Sri Lankan Leopard',
    location: 'Yala National Park',
    orientation: 'portrait',
    duration: '0:36',
  },
  {
    id: 'tusker-passage',
    src: './media/gallery/yala-tusker-trail.mp4',
    poster: './media/gallery/posters/yala-tusker-trail.jpg',
    title: 'The Tusker’s Passage',
    description:
      'A wild Sri Lankan tusker ambles straight down the red dirt track, passing within arm’s reach of our quiet, stationary safari jeep.',
    category: 'Asian Elephant',
    location: 'Yala Forest Trail',
    orientation: 'portrait',
    duration: '0:22',
  },
  {
    id: 'gentle-giants-family',
    src: './media/gallery/yala-elephant-family-calf.mp4',
    poster: './media/gallery/posters/yala-elephant-family-calf.jpg',
    title: 'Gentle Giants at the Edge',
    description:
      'A wild elephant family pauses in dappled woodland shade beside the trail, carefully sheltering a young calf right between them.',
    category: 'Elephant Family',
    location: 'Yala National Park',
    orientation: 'portrait',
    duration: '0:17',
  },
  {
    id: 'shy-wanderer-bear',
    src: './media/gallery/yala-sloth-bear-forage.mp4',
    poster: './media/gallery/posters/yala-sloth-bear-forage.jpg',
    title: 'The Shy Wanderer',
    description:
      'A rare close encounter with Yala’s elusive Sri Lankan sloth bear, foraging quietly among fallen timber and lush green scrub.',
    category: 'Sloth Bear',
    location: 'Yala Scrubland',
    orientation: 'portrait',
    duration: '0:42',
  },
  {
    id: 'emerald-glade-leopard',
    src: './media/gallery/yala-leopard-meadow.mp4',
    poster: './media/gallery/posters/yala-leopard-meadow.jpg',
    title: 'Across the Emerald Glade',
    description:
      'Resting regally in an open green clearing before rising with effortless grace to patrol across the sunlit meadow.',
    category: 'Sri Lankan Leopard',
    location: 'Yala Grasslands',
    orientation: 'portrait',
    duration: '0:31',
  },
  {
    id: 'leap-over-stream',
    src: './media/gallery/yala-leopard-stream-leap.mp4',
    poster: './media/gallery/posters/yala-leopard-stream-leap.jpg',
    title: 'Leap Over the Stream',
    description:
      'Emerging from the quiet bank, a wild leopard springs smoothly across a woodland stream and disappears into the shaded thicket.',
    category: 'Sri Lankan Leopard',
    location: 'Yala Stream Crossing',
    orientation: 'portrait',
    duration: '0:14',
  },
  {
    id: 'down-from-boughs',
    src: './media/gallery/yala-leopard-tree-descent.mp4',
    poster: './media/gallery/posters/yala-leopard-tree-descent.jpg',
    title: 'Down from the Boughs',
    description:
      'Effortless agility in the shaded forest as a leopard climbs down a dark gnarled trunk into the dense woodland undergrowth.',
    category: 'Sri Lankan Leopard',
    location: 'Yala Forest Interior',
    orientation: 'portrait',
    duration: '0:23',
  },
  {
    id: 'beneath-green-canopy',
    src: './media/gallery/yala-leopard-canopy-shade.mp4',
    poster: './media/gallery/posters/yala-leopard-canopy-shade.jpg',
    title: 'Beneath the Green Canopy',
    description:
      'Following the shaded riverbank beneath overhanging boughs, a wild leopard moves in complete silence along its territory.',
    category: 'Sri Lankan Leopard',
    location: 'Yala National Park',
    orientation: 'portrait',
    duration: '0:14',
  },
  {
    id: 'through-gates-of-yala',
    src: './media/gallery/yala-entrance-safari.mp4',
    poster: './media/gallery/posters/yala-entrance-safari.jpg',
    title: 'Through the Gates of Yala',
    description:
      'Our private Toyota Land Cruiser 79 rolls through the iconic stone entrance of Yala National Park as another safari adventure begins.',
    category: 'Safari Experience',
    location: 'Yala Park Entrance',
    orientation: 'landscape',
    duration: '0:16',
  },
];
