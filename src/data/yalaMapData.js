/**
 * Geographically projected cartographic dataset for the Interactive Yala Safari Map.
 *
 * All towns, park entrances, rivers, reservoirs, coastline, and generalized park zones
 * are projected directly from real-world WGS-84 coordinates (Southeastern Sri Lanka:
 * 6.12° N – 6.82° N, 81.08° E – 81.84° E).
 *
 * Note on photographs:
 * When photographs are placed in Pictures/Yala Map and copied into public/media/yala-map/,
 * set each destination's `image` path here. Missing images cleanly render a luxury
 * cartographic placeholder without broken image links or stock substitutes.
 */

export const MAP_VIEWBOX = { width: 860, height: 740 };

export const MAP_BOUNDS = {
  minLng: 81.08,
  maxLng: 81.84,
  minLat: 6.12,
  maxLat: 6.82,
};

/** Project WGS-84 [lat, lng] to SVG [x, y] coordinates (cos-balanced near 6.45° N). */
export function project(lat, lng) {
  const x = ((lng - MAP_BOUNDS.minLng) / (MAP_BOUNDS.maxLng - MAP_BOUNDS.minLng)) * MAP_VIEWBOX.width;
  const y = ((MAP_BOUNDS.maxLat - lat) / (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat)) * MAP_VIEWBOX.height;
  return [+x.toFixed(1), +y.toFixed(1)];
}

/** Convert an array of [lat, lng] pairs into a closed smooth SVG path string. */
export function toPolygonPath(coords) {
  if (!coords.length) return '';
  const pts = coords.map(([lat, lng]) => project(lat, lng));
  return `M ${pts.map(([x, y]) => `${x},${y}`).join(' L ')} Z`;
}

/** Convert an array of [lat, lng] pairs into an open SVG polyline path string. */
export function toLinePath(coords) {
  if (!coords.length) return '';
  const pts = coords.map(([lat, lng]) => project(lat, lng));
  return `M ${pts.map(([x, y]) => `${x},${y}`).join(' L ')}`;
}

export const YALA_MAP_INTRO = {
  label: 'Explore Yala',
  heading: 'Discover the Wild Heart of Yala',
  subtitle:
    "Explore the remarkable landscapes, diverse wildlife habitats and unforgettable safari destinations of Sri Lanka's southern wilderness.",
  kicker: 'Eight Remarkable Destinations. Endless Wild Discoveries.',
};

/**
 * Landmass polygon covering southeastern Sri Lanka inside the map frame,
 * tracing the real coastline from Bundala → Kirinda → Palatupana → Patanangala →
 * Menik Ganga mouth → Block 2 → Kumbukkan Oya mouth → Kumana → Okanda → north coast.
 */
export const LANDMASS_COORDS = [
  [6.82, 81.08],
  [6.82, 81.81],
  [6.74, 81.80],
  [6.66, 81.775],
  [6.60, 81.755],
  [6.54, 81.725],
  [6.50, 81.695],
  [6.46, 81.662],
  [6.41, 81.615],
  [6.37, 81.572],
  [6.33, 81.522],
  [6.295, 81.472],
  [6.268, 81.425],
  [6.238, 81.368],
  [6.224, 81.334],
  [6.205, 81.285],
  [6.185, 81.235],
  [6.165, 81.185],
  [6.148, 81.132],
  [6.135, 81.08],
];

/** Subtle coastal bathymetry contour lines in the Indian Ocean. */
export const OCEAN_CONTOURS = [
  [
    [6.82, 81.835],
    [6.66, 81.805],
    [6.50, 81.725],
    [6.37, 81.605],
    [6.26, 81.455],
    [6.19, 81.31],
    [6.13, 81.15],
  ],
  [
    [6.78, 81.84],
    [6.62, 81.825],
    [6.46, 81.74],
    [6.33, 81.62],
    [6.22, 81.46],
    [6.15, 81.30],
    [6.12, 81.20],
  ],
];

/** Major rivers shaping the Yala ecosystem and natural park boundaries. */
export const RIVERS = [
  {
    id: 'menik-ganga',
    name: 'Menik Ganga',
    labelAt: [6.435, 81.415],
    rotate: 22,
    coords: [
      [6.74, 81.26],
      [6.64, 81.255],
      [6.54, 81.262],
      [6.47, 81.298],
      [6.418, 81.334],
      [6.405, 81.402],
      [6.395, 81.478],
      [6.382, 81.535],
      [6.368, 81.572],
    ],
  },
  {
    id: 'kumbukkan-oya',
    name: 'Kumbukkan Oya',
    labelAt: [6.605, 81.585],
    rotate: 42,
    coords: [
      [6.81, 81.465],
      [6.73, 81.515],
      [6.65, 81.568],
      [6.57, 81.625],
      [6.52, 81.668],
      [6.498, 81.696],
    ],
  },
  {
    id: 'kirindi-oya',
    name: 'Kirindi Oya',
    labelAt: [6.332, 81.242],
    rotate: 58,
    coords: [
      [6.60, 81.188],
      [6.48, 81.195],
      [6.39, 81.205],
      [6.32, 81.248],
      [6.278, 81.286],
      [6.245, 81.318],
      [6.224, 81.334],
    ],
  },
];

/** Notable reservoirs & coastal wetland water bodies. */
export const WATER_BODIES = [
  {
    id: 'lunugamvehera-reservoir',
    name: 'Lunugamvehera Reservoir',
    labelAt: [6.392, 81.162],
    coords: [
      [6.435, 81.188],
      [6.445, 81.212],
      [6.422, 81.226],
      [6.382, 81.218],
      [6.368, 81.195],
      [6.388, 81.178],
      [6.418, 81.180],
    ],
  },
  {
    id: 'weheragala-reservoir',
    name: 'Weheragala Tank',
    labelAt: [6.548, 81.230],
    coords: [
      [6.552, 81.246],
      [6.556, 81.266],
      [6.536, 81.270],
      [6.526, 81.254],
      [6.535, 81.244],
    ],
  },
  {
    id: 'bundala-lagoons',
    name: 'Bundala Lagoons',
    labelAt: [6.178, 81.195],
    coords: [
      [6.192, 81.168],
      [6.198, 81.206],
      [6.185, 81.222],
      [6.174, 81.194],
      [6.178, 81.166],
    ],
  },
  {
    id: 'kumana-villu',
    name: 'Kumana Villu',
    labelAt: [6.522, 81.702],
    coords: [
      [6.536, 81.688],
      [6.542, 81.708],
      [6.524, 81.716],
      [6.512, 81.698],
    ],
  },
];

/** Regional access roads connecting key gateway towns & entrances. */
export const ROADS = [
  {
    id: 'b35-buttala-kataragama',
    label: 'B35 Road',
    coords: [
      [6.759, 81.249],
      [6.65, 81.27],
      [6.535, 81.285],
      [6.417, 81.333],
      [6.345, 81.312],
      [6.279, 81.288],
    ],
  },
  {
    id: 'tissa-weerawila',
    coords: [
      [6.19, 81.15],
      [6.242, 81.229],
      [6.285, 81.275],
      [6.279, 81.288],
      [6.235, 81.334],
      [6.273, 81.415],
    ],
  },
  {
    id: 'kataragama-katagamuwa',
    coords: [
      [6.417, 81.333],
      [6.392, 81.396],
    ],
  },
];

/**
 * Yala Strict Natural Reserve (non-public protected core between Block 2, Block 3 & Block 4).
 * Rendered transparently for geographical accuracy with clear non-public styling.
 */
export const STRICT_NATURE_RESERVE = {
  id: 'snr',
  name: 'Strict Natural Reserve',
  sublabel: 'No Public Entry',
  labelAt: [6.515, 81.535],
  coords: [
    [6.585, 81.498],
    [6.605, 81.578],
    [6.538, 81.622],
    [6.482, 81.575],
    [6.445, 81.525],
    [6.462, 81.472],
    [6.528, 81.472],
  ],
};

/**
 * The 8 Selectable Destinations:
 * - 5 Yala National Park Blocks (Blocks 1–5)
 * - Block 06 – Lunugamvehera National Park (clearly distinguished as a separate national park)
 * - Kumana National Park (separate national park)
 * - Bundala National Park (separate national park)
 */
export const MAP_DESTINATIONS = [
  {
    id: 'block-1',
    code: '01',
    shortLabel: 'Block 1',
    mapLabel: 'BLOCK 1',
    name: 'Yala – Block 1',
    category: 'Yala National Park',
    kind: 'yala-block',
    fill: '#2b5e43',
    fillHover: '#397c58',
    coordinates: '6.33° N · 81.47° E',
    gateway: 'Palatupana & Katagamuwa Gates',
    landscape: 'Coastal scrub jungle, grasslands, rocky outcrops & lagoons',
    image: null,
    expectedPhotoHint: 'Pictures/Yala Map (Block 1)',
    description:
      'Yala’s iconic southern coastal sector stretches from Palatupana to the Menik Ganga estuary. A rich mosaic of dry monsoon forest, open plains, sandy lagoons and granite outcrops makes it the park’s most celebrated area for classic wildlife drives.',
    highlights: ['Coastal lagoons & plains', 'Granite rock outcrops', 'Menik Ganga riverbanks', 'Palatupana & Katagamuwa access'],
    labelAt: [6.338, 81.466],
    coords: [
      [6.410, 81.395],
      [6.405, 81.465],
      [6.392, 81.530],
      [6.368, 81.572],
      [6.330, 81.522],
      [6.295, 81.472],
      [6.268, 81.425],
      [6.292, 81.396],
      [6.352, 81.385],
    ],
  },
  {
    id: 'block-2',
    code: '02',
    shortLabel: 'Block 2',
    mapLabel: 'BLOCK 2',
    name: 'Yala – Block 2',
    category: 'Yala National Park',
    kind: 'yala-block',
    fill: '#376f50',
    fillHover: '#478f67',
    coordinates: '6.43° N · 81.60° E',
    gateway: 'Across Menik Ganga (Restricted Access)',
    landscape: 'Remote coastal scrub, river estuaries & sand dunes',
    image: null,
    expectedPhotoHint: 'Pictures/Yala Map (Block 2)',
    description:
      'Positioned directly northeast of Block 1 across the Menik Ganga, Block 2 extends along an unspoiled stretch of Indian Ocean shoreline toward the Kumbukkan Oya. Quiet and lightly visited, it preserves wild riverine corridors and remote coastal scrublands.',
    highlights: ['Between Menik Ganga & Kumbukkan Oya', 'Remote coastal dunes', 'Quiet wilderness tracks', 'Riverine forest habitats'],
    labelAt: [6.436, 81.594],
    coords: [
      [6.445, 81.525],
      [6.482, 81.575],
      [6.528, 81.638],
      [6.500, 81.695],
      [6.460, 81.662],
      [6.410, 81.615],
      [6.368, 81.572],
      [6.392, 81.530],
    ],
  },
  {
    id: 'block-3',
    code: '03',
    shortLabel: 'Block 3',
    mapLabel: 'BLOCK 3',
    name: 'Yala – Block 3',
    category: 'Yala National Park',
    kind: 'yala-block',
    fill: '#24523a',
    fillHover: '#316e4e',
    coordinates: '6.48° N · 81.41° E',
    gateway: 'Galge Entrance (Kataragama–Buttala Road)',
    landscape: 'Inland dry-mixed evergreen forest & quiet waterholes',
    image: null,
    expectedPhotoHint: 'Pictures/Yala Map (Block 3)',
    description:
      'Extending inland north of Block 1 and east of Kataragama, Block 3 reveals Yala’s deeper dry-zone forest interior. With far fewer vehicles than the coastal zone, its shaded woodland tracks and seasonal waterholes offer a tranquil wilderness atmosphere.',
    highlights: ['Deep dry-monsoon forest', 'Lower vehicle traffic', 'Seasonal forest waterholes', 'Accessed from Galge'],
    labelAt: [6.484, 81.412],
    coords: [
      [6.555, 81.335],
      [6.568, 81.425],
      [6.548, 81.472],
      [6.462, 81.472],
      [6.405, 81.465],
      [6.410, 81.395],
      [6.432, 81.352],
      [6.495, 81.322],
    ],
  },
  {
    id: 'block-4',
    code: '04',
    shortLabel: 'Block 4',
    mapLabel: 'BLOCK 4',
    name: 'Yala – Block 4',
    category: 'Yala National Park',
    kind: 'yala-block',
    fill: '#416c46',
    fillHover: '#538a59',
    coordinates: '6.64° N · 81.42° E',
    gateway: 'Northern Corridor (Galge / Buttala Side)',
    landscape: 'Rugged northern jungle, rocky hills & Kumbukkan Oya catchment',
    image: null,
    expectedPhotoHint: 'Pictures/Yala Map (Block 4)',
    description:
      'Situated in Yala’s northern interior east of the Buttala–Kataragama road, Block 4 is an expansive landscape of dense evergreen woodland, rocky hillocks, and secluded catchment streams stretching northeast toward the Kumbukkan Oya.',
    highlights: ['Northern woodland wilderness', 'Kumbukkan Oya watershed', 'Rugged dry-zone terrain', 'Secluded wildlife corridors'],
    labelAt: [6.638, 81.422],
    coords: [
      [6.735, 81.335],
      [6.745, 81.445],
      [6.715, 81.515],
      [6.648, 81.560],
      [6.605, 81.578],
      [6.585, 81.498],
      [6.548, 81.472],
      [6.568, 81.425],
      [6.555, 81.335],
      [6.625, 81.305],
    ],
  },
  {
    id: 'block-5',
    code: '05',
    shortLabel: 'Block 5',
    mapLabel: 'BLOCK 5',
    name: 'Yala – Block 5',
    category: 'Yala National Park',
    kind: 'yala-block',
    fill: '#557b47',
    fillHover: '#6a9858',
    coordinates: '6.53° N · 81.29° E',
    gateway: 'Galge Entrance (B35 Road)',
    landscape: 'Riverine forests, grasslands & Weheragala Reservoir',
    image: null,
    expectedPhotoHint: 'Pictures/Yala Map (Block 5)',
    description:
      'Lying along the western flank near the Weheragala Reservoir and accessed via the Galge gate, Block 5 blends open grassy clearings, Menik Ganga riverine trees, and quiet forest trails—offering a peaceful safari experience with space to explore unhurriedly.',
    highlights: ['Weheragala Reservoir margins', 'Menik Ganga riverine forest', 'Galge Gate access', 'Quieter safari trails'],
    labelAt: [6.578, 81.288],
    coords: [
      [6.615, 81.258],
      [6.625, 81.305],
      [6.555, 81.335],
      [6.495, 81.322],
      [6.452, 81.318],
      [6.458, 81.262],
      [6.512, 81.246],
      [6.572, 81.245],
    ],
  },
  {
    id: 'block-6-lunugamvehera',
    code: '06',
    shortLabel: 'Block 6 · Lunugamvehera',
    mapLabel: 'BLOCK 06',
    mapSubLabel: 'LUNUGAMVEHARA NP',
    name: 'Block 06 – Lunugamvehera National Park',
    category: 'Separate National Park · Adjoining Yala',
    kind: 'separate-park',
    fill: '#668254',
    fillHover: '#7ea167',
    coordinates: '6.42° N · 81.20° E',
    gateway: 'Lunugamvehera Entrance (North of Tissamaharama)',
    landscape: 'Expansive reservoir basin, grasslands & elephant corridor',
    image: null,
    expectedPhotoHint: 'Pictures/Yala Map (Lunugamvehera)',
    description:
      'Officially designated as its own separate national park west of Yala Block 5, Lunugamvehera National Park encompasses the vast Lunugamvehera Reservoir and surrounding dry-zone scrublands. It forms a vital wildlife corridor linking Yala with Udawalawe, known for scenic water views, elephants, and rich waterbird habitats.',
    highlights: ['Separate National Park', 'Lunugamvehera Reservoir', 'Yala–Udawalawe wildlife corridor', 'Scenic open grasslands & birdlife'],
    labelAt: [6.492, 81.196],
    coords: [
      [6.548, 81.148],
      [6.555, 81.238],
      [6.492, 81.248],
      [6.442, 81.255],
      [6.365, 81.242],
      [6.338, 81.192],
      [6.362, 81.142],
      [6.445, 81.132],
    ],
  },
  {
    id: 'kumana',
    code: 'KM',
    shortLabel: 'Kumana NP',
    mapLabel: 'KUMANA',
    mapSubLabel: 'NATIONAL PARK',
    name: 'Kumana National Park',
    category: 'Separate National Park · Northeast of Yala',
    kind: 'separate-park',
    fill: '#2c6c65',
    fillHover: '#3a8b82',
    coordinates: '6.56° N · 81.70° E',
    gateway: 'Okanda Entrance (East Coast)',
    landscape: 'Mangrove swamps, Kumana Villu wetlands & coastal lagoons',
    image: null,
    expectedPhotoHint: 'Pictures/Yala Map (Kumana)',
    description:
      'Located northeast of Yala across the Kumbukkan Oya, Kumana National Park is an independent eastern coastal sanctuary famed across Sri Lanka for its tranquil lagoons, mangrove swamps, and the seasonal Kumana Villu wetland—an extraordinary nesting haven for waterbirds alongside dry-zone mammals.',
    highlights: ['Separate National Park (formerly Yala East)', 'Kumana Villu wetland sanctuary', 'Renowned migratory & nesting birdlife', 'Okanda coastal gateway'],
    labelAt: [6.582, 81.692],
    coords: [
      [6.665, 81.655],
      [6.660, 81.775],
      [6.600, 81.755],
      [6.540, 81.725],
      [6.500, 81.695],
      [6.528, 81.638],
      [6.578, 81.615],
      [6.632, 81.618],
    ],
  },
  {
    id: 'bundala',
    code: 'BN',
    shortLabel: 'Bundala NP',
    mapLabel: 'BUNDALA',
    mapSubLabel: 'NATIONAL PARK',
    name: 'Bundala National Park',
    category: 'Separate National Park · Ramsar Wetland',
    kind: 'separate-park',
    fill: '#3c7b75',
    fillHover: '#4e9b93',
    coordinates: '6.19° N · 81.20° E',
    gateway: 'Bundala Park Entrance (Near Weerawila)',
    landscape: 'Brackish coastal lagoons, salt pans, dunes & scrubland',
    image: null,
    expectedPhotoHint: 'Pictures/Yala Map (Bundala)',
    description:
      'Set along the southern coastline southwest of Yala, Bundala National Park is Sri Lanka’s first internationally recognized Ramsar wetland sanctuary. Its shallow brackish lagoons, sand dunes, and coastal scrub support remarkable populations of resident and migratory waterbirds throughout the year.',
    highlights: ['Separate National Park & Ramsar site', 'Brackish coastal lagoons', 'Migratory shorebirds & waterbirds', 'Unspoiled southern sand dunes'],
    labelAt: [6.203, 81.182],
    coords: [
      [6.224, 81.132],
      [6.228, 81.228],
      [6.205, 81.265],
      [6.185, 81.235],
      [6.165, 81.185],
      [6.148, 81.132],
      [6.185, 81.116],
    ],
  },
];

/** Surrounding towns plotted at their real WGS-84 coordinates. */
export const MAP_TOWNS = [
  { id: 'tissamaharama', name: 'Tissamaharama', lat: 6.2792, lng: 81.2877, dx: 9, dy: 4, anchor: 'start', major: true },
  { id: 'kataragama', name: 'Kataragama', lat: 6.4167, lng: 81.3333, dx: -10, dy: -4, anchor: 'end', major: true },
  { id: 'kirinda', name: 'Kirinda', lat: 6.2352, lng: 81.3344, dx: 9, dy: 12, anchor: 'start' },
  { id: 'palatupana', name: 'Palatupana', lat: 6.249, lng: 81.385, dx: 9, dy: 11, anchor: 'start' },
  { id: 'debarawewa', name: 'Debarawewa', lat: 6.2845, lng: 81.2752, dx: -9, dy: -6, anchor: 'end' },
  { id: 'weerawila', name: 'Weerawila', lat: 6.2421, lng: 81.2292, dx: -9, dy: -5, anchor: 'end' },
  { id: 'buttala', name: 'Buttala', lat: 6.7589, lng: 81.2491, dx: -10, dy: 4, anchor: 'end', major: true },
  { id: 'okanda', name: 'Okanda', lat: 6.65, lng: 81.7667, dx: -10, dy: -8, anchor: 'end' },
];

/** Key park entrance gateways. */
export const MAP_ENTRANCES = [
  { id: 'gate-palatupana', name: 'Palatupana Gate', lat: 6.274, lng: 81.415, dx: 10, dy: 4, anchor: 'start', target: 'block-1' },
  { id: 'gate-katagamuwa', name: 'Katagamuwa Gate', lat: 6.392, lng: 81.396, dx: -10, dy: 14, anchor: 'end', target: 'block-1' },
  { id: 'gate-galge', name: 'Galge Gate', lat: 6.535, lng: 81.284, dx: -10, dy: 13, anchor: 'end', target: 'block-5' },
  { id: 'gate-okanda', name: 'Okanda Gate', lat: 6.634, lng: 81.756, dx: -10, dy: 11, anchor: 'end', target: 'kumana' },
];
