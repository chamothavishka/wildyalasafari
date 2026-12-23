/**
 * Website content. Edit copy, contact details and media paths here.
 */

export const BRAND = {
  name: 'Wild Yala Safari',
  tagline: 'Your Wildlife Companion.',
  coords: '6.37° N · 81.52° E',
};

// Contact details — replace the placeholders with your real details.
// Leave `phone` / `whatsapp` empty to hide them; WhatsApp links fall back to
// WhatsApp's "choose a chat" screen when no number is set.
export const CONTACT = {
  email: 'info@wildyalasafari.com',
  whatsapp: '40774131751', // international format without "+" or spaces
  phone: '+40 774 131 751', // display format
  location: 'Wild Yala Safari, Ellagala, Tissamaharama 82619, Sri Lanka',
  // Company location on Google Maps (short link + coordinates used for the embedded map)
  mapUrl: 'https://maps.app.goo.gl/ZcMr5eEC11MMNrmQ7?g_st=aw',
  mapLat: 6.333527,
  mapLng: 81.241203,
  // Social accounts — paste your real profile URLs here. Empty = not linked yet
  // (the icon stays visible in the menu but is not clickable). Never invent URLs.
  social: {
    facebook: 'https://www.facebook.com/share/19PaBJvuTr/',
    instagram: 'https://instagram.com/wildyalasafari?xtok=MWJza2JsNXd0d3UwYQ%3D%3D',
    tiktok: '', // e.g. 'https://www.tiktok.com/@yourhandle'
  },
};

export function whatsappLink(text = '') {
  const q = text ? `?text=${encodeURIComponent(text)}` : '';
  return CONTACT.whatsapp ? `https://wa.me/${CONTACT.whatsapp}${q}` : `https://wa.me/${q}`;
}

/** Social links in display order. WhatsApp always works (it uses the number above, or WhatsApp's chat picker). */
export function socialLinks() {
  return [
    { id: 'whatsapp', label: 'WhatsApp', href: whatsappLink('Hello Wild Yala Safari!') },
    { id: 'facebook', label: 'Facebook', href: CONTACT.social.facebook },
    { id: 'instagram', label: 'Instagram', href: CONTACT.social.instagram },
    { id: 'tiktok', label: 'TikTok', href: CONTACT.social.tiktok },
  ];
}

export function mailtoLink(subject = '', body = '') {
  const params = new URLSearchParams();
  if (subject) params.set('subject', subject);
  if (body) params.set('body', body);
  const q = params.toString().replace(/\+/g, '%20');
  return `mailto:${CONTACT.email}${q ? `?${q}` : ''}`;
}

export const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'signature', label: 'Signature Collection' },
  { id: 'packages', label: 'Safari Packages' },
  { id: 'explore-yala', label: 'Explore Yala' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'contact', label: 'Contact' },
];

/** 11 original wildlife photography hero slides (matched 1:1 with Pictures/Hero section/h1–h11). */
export const HERO_SLIDES = [
  {
    id: 'wild-yala-safari',
    isBrandIntro: true,
    image: './media/hero/slide-01.jpg',
    wildlife: 'Yala National Park · Sri Lanka',
    kicker: 'Into the Wild Heart of Yala',
    title: 'Wild Yala Safari',
    description:
      'Private 4x4 jeep safaris through Sri Lanka’s most celebrated wilderness, guided by experienced local trackers who know every trail, waterhole and leopard territory.',
    ctaLabel: 'Explore Safari Packages',
    ctaTarget: 'packages',
    secondaryCtaLabel: 'Discover Yala',
    secondaryCtaTarget: 'about',
    align: 'center',
    pos: '50% 34%',
    mobilePos: '48% 32%',
  },
  {
    id: 'shy-wanderer',
    image: './media/hero/slide-02.jpg',
    wildlife: 'Sri Lankan Sloth Bear',
    title: 'The Shy Wanderer',
    description: "A rare meeting with Yala's gentle mystery.",
    ctaLabel: 'Discover More',
    ctaTarget: 'packages',
    align: 'right',
    pos: '38% 45%',
    mobilePos: '38% 42%',
  },
  {
    id: 'true-king',
    image: './media/hero/slide-03.jpg',
    wildlife: 'Sri Lankan Tusker',
    title: 'The True King of Yala',
    description: 'The mighty tusker leads his herd through the golden forest.',
    ctaLabel: 'Meet the King',
    ctaTarget: 'packages',
    align: 'left',
    pos: '50% 38%',
    mobilePos: '50% 38%',
  },
  {
    id: 'partners-of-sky',
    image: './media/hero/slide-04.jpg',
    wildlife: 'Malabar Pied Hornbills',
    title: 'Partners of the Sky',
    description: 'Watch hornbills share moments high in the treetops.',
    ctaLabel: 'View Birdlife',
    ctaTarget: 'packages',
    align: 'right',
    pos: '46% 48%',
    mobilePos: '44% 46%',
  },
  {
    id: 'family-in-wild',
    image: './media/hero/slide-05.jpg',
    wildlife: 'Three Sri Lankan Leopards',
    title: 'A Family in the Wild',
    description: 'Witness a rare gathering few ever see.',
    ctaLabel: 'Book Your Safari',
    ctaTarget: 'packages',
    align: 'left',
    pos: '46% 44%',
    mobilePos: '44% 42%',
  },
  {
    id: 'where-giants-gather',
    image: './media/hero/slide-06.jpg',
    wildlife: 'Asian Elephant Herd',
    title: 'Where Giants Gather',
    description: "Family herds cooling in Yala's shimmering waters.",
    ctaLabel: 'Explore Tours',
    ctaTarget: 'packages',
    align: 'left',
    pos: '56% 48%',
    mobilePos: '58% 48%',
  },
  {
    id: 'eyes-in-shadows',
    image: './media/hero/slide-07.jpg',
    wildlife: 'Leopard at Dusk',
    title: 'Eyes in the Shadows',
    description: 'As the light fades, the hunter awakens.',
    ctaLabel: 'Start Your Adventure',
    ctaTarget: 'packages',
    align: 'left',
    pos: '48% 46%',
    mobilePos: '50% 44%',
  },
  {
    id: 'piece-of-paradise',
    image: './media/hero/slide-08.jpg',
    wildlife: 'Indian Paradise Flycatcher',
    title: 'A Little Piece of Paradise',
    description: 'The paradise flycatcher, guarding its tiny home.',
    ctaLabel: 'See the Wonders',
    ctaTarget: 'packages',
    align: 'left',
    pos: '48% 44%',
    mobilePos: '48% 44%',
  },
  {
    id: 'calm-yet-untamed',
    image: './media/hero/slide-09.jpg',
    wildlife: 'Sri Lankan Leopard',
    title: 'Calm, Yet Untamed',
    description: 'One glance you will never forget.',
    ctaLabel: 'Plan Your Visit',
    ctaTarget: 'packages',
    align: 'left',
    pos: '48% 54%',
    mobilePos: '48% 52%',
  },
  {
    id: 'hidden-in-green',
    image: './media/hero/slide-10.jpg',
    wildlife: 'Forest Birdlife',
    title: 'Hidden in the Green',
    description: 'Every branch holds a secret waiting to be found.',
    ctaLabel: 'Explore Nature',
    ctaTarget: 'packages',
    align: 'left',
    pos: '46% 52%',
    mobilePos: '45% 50%',
  },
  {
    id: 'moment-by-water',
    image: './media/hero/slide-11.jpg',
    wildlife: 'Leopard at the Waterhole',
    title: 'A Moment by the Water',
    description: 'Quiet, rare and beautifully wild.',
    ctaLabel: 'Reserve Your Seat',
    ctaTarget: 'packages',
    align: 'left',
    pos: '50% 40%',
    mobilePos: '52% 40%',
  },
];

export const ABOUT = {
  lead: 'Wild Yala Safari offers private 4x4 jeep safaris through Yala National Park — Sri Lanka’s most celebrated wilderness and home of the elusive Sri Lankan leopard.',
  paragraphs: [
    'Every safari is led by experienced local guides who know the rhythms of the park — where elephants gather at the waterholes, where sloth bears forage at dusk and where a leopard may rest in the shade of a rocky outcrop.',
    'We keep groups small and private, so you can travel at your own pace, stop for every sighting and enjoy the wilderness in comfort. From early-morning departures to golden-hour drives, our focus is simple: a safe, respectful and unforgettable connection with Sri Lanka’s wildlife.',
  ],
  pillars: [
    { icon: 'shield', title: 'Safety First', text: 'Well-maintained 4x4 jeeps, careful driving and park-approved practices on every drive.' },
    { icon: 'compass', title: 'Expert Local Guides', text: 'Guides who grew up around Yala and track wildlife by sound, sign and season.' },
    { icon: 'seat', title: 'Private & Comfortable', text: 'Your own jeep and your own pace, with hotel pick-up and drop-off included.' },
    { icon: 'leaf', title: 'Respect for Nature', text: 'Quiet, responsible wildlife viewing that keeps the animals and their habitat first.' },
  ],
};

/** Headline numbers shown (and counted up) in the About section. Replace with your real figures. */
export const STATS = [
  { value: 5999, suffix: '+', label: 'Safaris Done' },
  { value: 98, suffix: '%', label: 'Happy Guests' },
  { value: 30, suffix: '+', label: 'Years Experience' },
];

export const WILDLIFE = [
  { name: 'Sri Lankan Leopard', type: 'Mammal', text: 'The island’s apex predator and the star of Yala’s rocky plains.', image: './media/wildlife/sri-lankan-leopard.jpg', focus: '50% 50%' },
  { name: 'Asian Elephant', type: 'Mammal', text: 'Family herds gather at the lagoons and waterholes.', image: './media/wildlife/asian-elephant.jpeg', focus: '55% 50%' },
  { name: 'Sloth Bear', type: 'Mammal', text: 'Shy foragers often seen near termite mounds and fruiting trees.', image: './media/wildlife/sloth-bear.jpeg', focus: '50% 50%' },
  { name: 'Spotted Deer', type: 'Mammal', text: 'Graceful herds grazing across the open grasslands.', image: './media/wildlife/spotted-deer.jpeg', focus: '50% 50%' },
  { name: 'Sambar Deer', type: 'Mammal', text: 'Sri Lanka’s largest deer, at home along the forest edges.', image: './media/wildlife/sambar-deer.avif', focus: '50% 100%' },
  { name: 'Wild Water Buffalo', type: 'Mammal', text: 'Wallowing in the lagoons through the heat of the day.', image: './media/wildlife/wild-water-buffalo.jpeg', focus: '50% 50%' },
  { name: 'Wild Boar', type: 'Mammal', text: 'Bold foragers rooting along the forest trails.', image: './media/wildlife/wild-boar.webp', focus: '50% 70%' },
  { name: 'Golden Jackal', type: 'Mammal', text: 'Resourceful hunters and scavengers of the open plains.', image: './media/wildlife/golden-jackal.jpeg', focus: '50% 25%' },
  { name: 'Grey Langur', type: 'Mammal', text: 'Leaf-eating monkeys watching quietly from the canopy.', image: './media/wildlife/grey-langur.jpeg', focus: '50% 40%' },
  { name: 'Toque Macaque', type: 'Mammal', text: 'Lively troops found only in Sri Lanka.', image: './media/wildlife/toque-macaque.webp', focus: '50% 30%' },
  { name: 'Mugger Crocodile', type: 'Reptile', text: 'Ancient hunters basking on the banks of Yala’s lagoons.', image: './media/wildlife/mugger-crocodile.jpeg', focus: '60% 50%' },
  { name: 'Water Monitor', type: 'Reptile', text: 'Large lizards patrolling the water’s edge.', image: './media/wildlife/water-monitor.jpg', focus: '50% 10%' },
  { name: 'Indian Peafowl', type: 'Bird', text: 'Brilliant peacocks displaying across the scrubland.', image: './media/wildlife/indian-peafowl.webp', focus: '50% 50%' },
  { name: 'Crested Serpent Eagle', type: 'Bird', text: 'A patient raptor perched high above the forest.', image: './media/wildlife/crested-serpent-eagle.jpeg', focus: '50% 15%' },
  { name: 'Grey-headed Fish Eagle', type: 'Bird', text: 'A skilled hunter of the park’s lakes and reservoirs.', image: './media/wildlife/grey-headed-fish-eagle.jpeg', focus: '50% 20%' },
  { name: 'White-bellied Sea Eagle', type: 'Bird', text: 'A majestic coastal raptor soaring over Yala’s shoreline.', image: './media/wildlife/white-bellied-sea-eagle.jpeg', focus: '50% 50%' },
];

export const PACKAGES = [
  {
    id: 'morning',
    name: 'Morning Safari',
    icon: 'sunrise',
    time: '5:30 AM – 10:30 AM',
    headline: 'Start Your Day in the Wild',
    description:
      'Begin your Yala adventure at sunrise, when the park is at its most peaceful and wildlife is at its most active. Our morning safari is the perfect opportunity to search for leopards, elephants, deer, birds and more in the golden light of early morning.',
    itinerary: [
      { time: '5:00 AM', title: 'Hotel Pick-up', text: 'Our friendly guide and safari jeep arrive at your hotel or meeting point.' },
      { time: '5:30 AM', title: 'Journey to Yala National Park', text: 'Travel comfortably towards the park entrance as the day begins.' },
      { time: '6:00 AM', title: 'Enter Yala National Park', text: 'Your wildlife journey begins. Explore Yala’s trails, grasslands, forests and waterholes with an experienced local guide.' },
      { time: '8:30 AM', title: 'Refreshment Break', text: 'Enjoy a short break in a scenic area, with time to relax and take in the surroundings.' },
      { time: '10:30 AM', title: 'Exit & Return Transfer', text: 'End your morning safari and return comfortably to your hotel or preferred location.' },
    ],
    note: 'Timings may vary slightly depending on your hotel location, park conditions, weather and wildlife activity.',
    inclusions: ['4x4 Jeep', 'Water bottles', 'Face masks', 'Binoculars'],
    media: './media/pkg-morning.webp',
  },
  {
    id: 'evening',
    name: 'Evening Safari',
    icon: 'sunset',
    time: '1:00 PM – 6:00 PM',
    headline: 'Chase the Golden Hour in Yala',
    description:
      'As the afternoon softens, Yala comes alive once again. Our evening safari takes you deep into the park during one of the most beautiful times of day — perfect for wildlife sightings, photography and unforgettable sunset landscapes.',
    itinerary: [
      { time: '1:00 PM', title: 'Hotel Pick-up', text: 'Our guide and safari jeep collect you from your hotel or agreed meeting point.' },
      { time: '1:30 PM', title: 'Journey to Yala National Park', text: 'Travel comfortably to the park entrance and prepare for your afternoon adventure.' },
      { time: '2:00 PM', title: 'Enter Yala National Park', text: 'Begin your safari through Yala’s forests, open grasslands, lagoons and waterholes.' },
      { time: '4:45 PM', title: 'Golden-Hour Wildlife Viewing', text: 'Enjoy the final part of your safari in the soft evening light — an ideal time for scenic views and wildlife photography.' },
      { time: '6:00 PM', title: 'Exit & Return Transfer', text: 'Leave the park with lasting memories and return safely to your hotel or preferred location.' },
    ],
    note: 'Timings may vary slightly depending on your hotel location, park entry times, weather conditions and wildlife activity.',
    inclusions: ['4x4 Jeep', 'Water bottles', 'Face masks', 'Binoculars'],
    media: './media/pkg-evening.webp',
  },
  {
    id: 'fullday',
    name: 'Full-Day Safari',
    icon: 'sun',
    time: '5:30 AM – 5:30 PM',
    headline: 'A Complete Day in the Wild',
    description:
      'Experience Yala at its fullest with a full-day private safari. From the first light of morning to the golden glow of evening, you will have more time to explore different areas of the park and increase your chances of remarkable wildlife sightings.',
    itinerary: [
      { time: '5:00 AM', title: 'Hotel Pick-up', text: 'Your private safari jeep and experienced local guide collect you from your hotel or agreed meeting point.' },
      { time: '5:30 AM', title: 'Morning Safari Begins', text: 'Head to Yala National Park and explore its forests, grasslands, lagoons and waterholes during the most active hours.' },
      { time: 'Around 8:30 AM', title: 'Morning Break', text: 'Pause in a scenic area of the park while staying close to the wild.' },
      { time: '6:00 – 11:00 AM', title: 'Morning Wildlife Experience', text: 'Search for leopards, elephants, sloth bears, deer, crocodiles, peacocks and a rich variety of birdlife.' },
      { time: '12:00 – 2:30 PM', title: 'Midday Rest Break', text: 'Take time to rest, refresh and prepare for the afternoon safari.' },
      { time: '2:30 – 5:30 PM', title: 'Evening Wildlife Experience & Return', text: 'Explore new areas of the park in golden-hour light before returning safely to your hotel.' },
    ],
    note: 'Timings may vary based on hotel location, park entry times, weather, road conditions and wildlife activity.',
    inclusions: ['4x4 Jeep', 'Water bottles', 'Face masks', 'Binoculars', 'Lunch'],
    media: './media/pkg-fullday.webp',
  },
];

export const PACKAGE_MAP = Object.fromEntries(PACKAGES.map((p) => [p.id, p]));

export const GALLERY_FEATURE = {
  video: {
    type: 'video',
    orientation: 'landscape',
    src: './media/gallery/yala-entrance-safari.mp4',
    thumb: './media/gallery/yala-entrance-safari.mp4#t=5',
    title: 'Through the Gates of Yala',
    accent: 'Yala',
    titlePrefix: 'Through the Gates of ',
    kicker: 'Featured Safari Film',
    badge: 'Live Film · Yala Gate',
    caption: 'Our private Land Cruiser 79 crossing the iconic stone entrance of Yala National Park with guests waving from the open safari deck.',
    details: [
      { icon: 'jeep', label: 'Land Cruiser 79 · 4x4' },
      { icon: 'pin', label: 'Yala Park Entrance' },
      { icon: 'users', label: 'Private Open Deck' },
    ],
  },
};

export const GALLERY = [
  {
    src: './media/moment-approach.webp',
    thumb: './media/moment-approach-sm.webp',
    title: 'Twin Leopards on the Trail',
    tag: 'Wildlife Sighting',
    caption: 'A rare moment of two Sri Lankan leopards crossing a quiet dirt track inside Yala.',
    slot: 'hero',
    pos: '50% 56%',
  },
  {
    src: './media/moment-golden.webp',
    thumb: './media/moment-golden-sm.webp',
    title: 'Smiles on the Safari Track',
    tag: 'Guest Moments',
    caption: 'Front-row wilderness views and unforgettable smiles with your local tracker at the wheel.',
    slot: 'portrait-a',
    pos: '50% 24%',
  },
  {
    src: './media/moment-eye.webp',
    thumb: './media/moment-eye-sm.webp',
    title: 'Guided by Locals',
    tag: 'Expert Trackers',
    caption: 'Warm Sri Lankan hospitality paired with decades of tracking Yala’s wildlife.',
    slot: 'portrait-b',
    pos: '50% 28%',
  },
  {
    src: './media/moment-chase.webp',
    thumb: './media/moment-chase-sm.webp',
    title: 'Private 4x4 Safari Drive',
    tag: 'Open-Air Comfort',
    caption: 'Elevated open-air seating aboard our black Land Cruiser 79 along Yala’s wilderness roads.',
    slot: 'wide',
    pos: '48% 46%',
  },
  {
    src: './media/gallery/yala-happy-guests-guide.jpg',
    thumb: './media/gallery/yala-happy-guests-guide.jpg',
    title: 'Memories with Your Guide',
    tag: 'Happy Guests',
    caption: 'Joyful moments beside the safari jeep with our veteran Yala guide.',
    slot: 'card-a',
    pos: '50% 24%',
  },
  {
    src: './media/moment-roar.webp',
    thumb: './media/moment-roar-sm.webp',
    title: 'After the Sunset Drive',
    tag: 'Camp Evenings',
    caption: 'Sharing wildlife stories and smiles under lantern light after an unforgettable day in Yala.',
    slot: 'card-b',
    pos: '50% 20%',
  },
];

/**
 * Guest reviews. Add genuine reviews here and they replace the placeholder
 * slots automatically, e.g.
 * { name: 'Jane D.', role: 'Wildlife Photographer', country: 'United Kingdom', rating: 5, safari: 'Morning Safari', date: 'March 2026', text: '…', photo: './media/reviews/jane.webp' }
 * `role` and `photo` are optional (no photo shows the first letter of the name). Only use a photo the guest
 * sent you and agreed to have shown; put the file in public/media/reviews/.
 */
export const REVIEWS = [];

export const CONTACT_COPY = {
  interests: ['Morning Safari', 'Evening Safari', 'Full Day Safari', 'Not sure yet'],
};

/**
 * Section videos (MP4 / H.264, silent). Put files in public/media/.
 * - guideVideo: your Ayubowan greeting clip. Until the file exists, the poster is shown.
 * - elephantVideo: a wild Sri Lankan tusker walking past safari jeeps in Yala (A World of Wild Encounters).
 */
export const SIGNATURE_COLLECTION = {
  label: 'Signature Collection',
  headingLead: 'Discover Your',
  headingAccent: 'Extraordinary',
  headingEnd: 'Safari Experience',
  subtitle: 'Unforgettable Wildlife Encounters Begin Here.',
  tours: [
    {
      id: 'leopard-quest',
      num: '01',
      shortTitle: 'Leopard Quest',
      title: 'The Spotted Shadow',
      subtitle: 'A Journey into the Kingdom of the Elusive Leopard.',
      image: './media/signature/s1.jpg',
      thumb: './media/signature/s1-thumb.jpg',
      thumbPos: '48% 58%',
      heroPos: '50% 44%',
      experience: 'Full-day leopard-focused adventure',
      duration: 'Approximately 8–10 hours',
      price: 'USD 150',
      priceUnit: 'Per Person',
      description:
        'Spend an unforgettable day exploring the wild heart of Yala in search of the magnificent Sri Lankan leopard. Discover the beauty of the wilderness, encounter fascinating wildlife and enjoy a carefully arranged refreshment experience throughout your journey. Every moment brings a new opportunity to witness nature at its finest.',
      included: [
        '4x4 safari jeep',
        'Fresh breakfast box',
        'Delicious lunch',
        'Afternoon snacks',
        'Fresh fruit juice',
        'Bottled drinking water',
        'Full-day wildlife exploration experience',
      ],
      notIncluded: ['Yala National Park entrance tickets'],
      ctaLabel: 'Discover the Leopard',
    },
    {
      id: 'wings-of-yala',
      num: '02',
      shortTitle: 'Wings of Yala',
      title: 'The Symphony of Wings',
      subtitle: "Discover the Colours, Calls and Wonders of Yala's Birdlife.",
      image: './media/signature/s2.jpg',
      thumb: './media/signature/s2-thumb.jpg',
      thumbPos: '28% 54%',
      heroPos: '34% 48%',
      experience: 'Specialised birdwatching',
      duration: '3–4 hours',
      price: 'USD 60',
      priceUnit: 'Per Person',
      description:
        "Experience the beautiful world of Yala's birdlife on a memorable birdwatching adventure. Discover colourful species, listen to the melodies of the wilderness and capture beautiful moments among nature's feathered wonders. Enjoy a refreshing breakfast while embracing the peaceful beauty of the wild.",
      included: [
        '4x4 safari jeep',
        'Experienced safari driver',
        'Fresh breakfast',
        'Delicious light snacks',
        'Bottled drinking water',
        'Dedicated birdwatching experience',
        'Opportunities for wildlife photography',
      ],
      notIncluded: ['Yala National Park entrance tickets'],
      ctaLabel: 'Discover the World of Birds',
    },
    {
      id: 'wild-luxury',
      num: '03',
      shortTitle: 'Wild Luxury',
      title: 'The Wilderness Breakfast',
      subtitle: 'A Luxurious Morning Where the Jungle Meets the Ocean.',
      image: './media/signature/s3.jpg',
      thumb: './media/signature/s3-thumb.jpg',
      thumbPos: '26% 58%',
      heroPos: '46% 62%',
      experience: 'Luxury wildlife and breakfast experience',
      duration: '4–5 hours',
      price: 'USD 100',
      priceUnit: 'Per Person',
      description:
        "Experience the magic of Yala's wilderness with an exclusive morning adventure in Block 1. Discover fascinating wildlife as the golden morning light illuminates the forest, followed by a beautifully arranged luxury breakfast near the beach. A perfect blend of wildlife, coastal beauty and unforgettable moments.",
      included: [
        'Luxury beachside breakfast experience',
        'Freshly prepared breakfast selection',
        'Fresh fruit juice',
        'Bottled drinking water',
        'Safari experience in Yala Block 1',
        'Experienced safari driver',
        'Scenic photography opportunities',
      ],
      notIncluded: ['Yala National Park entrance tickets'],
      ctaLabel: '',
    },
    {
      id: 'giants-of-yala',
      num: '04',
      shortTitle: 'Giants of Yala',
      title: 'The Kingdom of Giants',
      subtitle: "Witness the Majestic World of Yala's Elephants",
      image: './media/signature/s4.jpg',
      thumb: './media/signature/s4-thumb.jpg',
      thumbPos: '48% 42%',
      heroPos: '50% 34%',
      experience: 'Special elephant-focused wildlife experience',
      duration: 'Approximately 3–4 Hours',
      price: 'USD 60',
      priceUnit: 'Per Person',
      description:
        "As the afternoon light transforms the wilderness into golden landscapes, discover the fascinating world of Yala's magnificent elephants. Witness family herds, powerful tuskers and the beautiful interactions that make every wildlife encounter extraordinary.",
      included: [
        'Private 4x4 safari jeep',
        'Experienced wildlife safari driver',
        'Elephant-focused wildlife exploration',
        'Opportunities to observe natural elephant behaviour',
        'Complimentary drinking water',
        'Photography and observation stops',
      ],
      notIncluded: ['Yala National Park entrance tickets'],
      ctaLabel: 'Encounter the Giants',
    },
    {
      id: 'into-the-wild',
      num: '05',
      shortTitle: 'Into the Wild',
      title: 'The Wild Heart Retreat',
      subtitle: 'Two Nights. Endless Discoveries. One Extraordinary Wilderness.',
      image: './media/signature/s5.jpg',
      thumb: './media/signature/s5-thumb.jpg',
      thumbPos: '48% 44%',
      heroPos: '50% 36%',
      experience: 'Exclusive Wilderness Retreat',
      duration: '3 Days / 2 Nights',
      price: 'USD 600',
      priceUnit: 'Per Person',
      description:
        'Escape into the heart of Yala for an unforgettable three-day wilderness experience. Spend two nights surrounded by nature, discovering fascinating wildlife, colourful birdlife and the incredible biodiversity of Sri Lanka. Enjoy carefully arranged meals and an immersive nature experience throughout your stay.',
      included: [
        'Two-night accommodation',
        'Breakfast for all three days',
        'Lunch for all three days',
        'Dinner for both nights',
        'Morning and afternoon refreshments',
        'Scheduled wildlife exploration experiences',
        'Safari transportation for scheduled excursions',
        'Experienced safari driver',
        'Birdwatching and wildlife observation opportunities',
        'Complimentary drinking water',
      ],
      notIncluded: [
        'Yala National Park entrance tickets',
        'Personal expenses',
        'Additional services not mentioned in the package',
      ],
      extraDetails: [
        { label: 'Meals', value: 'Full meal package' },
        { label: 'Advance Booking', value: 'Minimum 2 months' },
        { label: 'Availability', value: 'Subject to accommodation and permit availability' },
      ],
      bookingNotice:
        'This exclusive experience requires advance reservations at least two months before the intended arrival date. Accommodation and park arrangements are subject to availability and official approval.',
      tagline: 'Stay closer to nature. Discover the extraordinary.',
      ctaLabel: 'Begin Your Wilderness Escape',
    },
    {
      id: 'river-encounters',
      num: '06',
      shortTitle: 'River Encounters',
      title: 'The Menik River Experience',
      subtitle: 'Find Peace, Wildlife and Playful Encounters Along the River.',
      image: './media/signature/s6.jpg',
      thumb: './media/signature/s6-thumb.jpg',
      thumbPos: '52% 52%',
      heroPos: '50% 48%',
      experience: 'Riverside wildlife and nature',
      duration: '3–4 Hours',
      price: 'USD 50',
      priceUnit: 'Per Person',
      description:
        "Discover the peaceful beauty of the Menik River on a refreshing nature adventure. Explore lush riverside surroundings, encounter playful monkeys and observe fascinating wildlife in its natural habitat. Enjoy the soothing sounds of flowing water and the unforgettable charm of Yala's wilderness. A perfect escape for nature lovers seeking something beyond the ordinary.",
      included: [
        'Guided Menik River nature experience',
        'Bottled drinking water',
        'Opportunities to observe monkeys and other native wildlife',
        'Birdwatching opportunities',
        'Scenic photography stops',
        'Experienced local nature guide',
      ],
      notIncluded: ['Yala National Park entrance tickets'],
      tagline: 'Where the river flows, nature comes alive.',
      ctaLabel: 'Experience the Wild Connection',
    },
  ],
};

export const MEDIA = {
  // Each video can list several formats; the browser plays the first it supports.
  guideVideo: [
    { src: './media/ayubowan-guide.mp4', type: 'video/mp4' },
    { src: './media/ayubowan-guide.webm', type: 'video/webm' },
  ],
  guidePoster: './media/golden.webp',
  guidePosition: '50% 30%', // keep the face and greeting gesture in frame when cropped
  elephantVideo: [
    { src: './media/elephant-wild.mp4', type: 'video/mp4; codecs="avc1.640028"' },
    { src: './media/elephant-wild.webm', type: 'video/webm; codecs="vp9"' },
  ],
  elephantPoster: './media/elephant-wild-poster.webp',
  elephantPosition: '62% 50%',
};
