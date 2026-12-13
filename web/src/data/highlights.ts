export type LocalHighlight = {
  name: string;
  kind: string;
  note: string;
  image: string;
  bestFor: string;
};

export const HIGHLIGHTS: Record<string, LocalHighlight[]> = {
  gokarna: [
    { name: 'Mahabaleshwar Temple', kind: 'Heritage', note: 'A landmark coastal shrine at the heart of Gokarna. Check local customs before visiting.', image: 'gokarna', bestFor: 'Culture' },
    { name: 'Kudle Beach', kind: 'Coast', note: 'A broad curve of sand with a laid-back shoreline atmosphere.', image: 'gokarna-kudle', bestFor: 'Sunset' },
    { name: 'Om Beach', kind: 'Coast', note: 'A scenic cove known for its distinctive shoreline. Swim only where conditions are safe.', image: 'gokarna-om', bestFor: 'Coastal walks' },
    { name: 'Gokarna Beach Trail', kind: 'Walk', note: 'Join the beaches on foot only when the tide, weather and trail conditions allow.', image: 'village_walk', bestFor: 'A day outdoors' },
  ],
  coorg: [
    { name: "Raja's Seat", kind: 'Viewpoint', note: 'A garden viewpoint above Madikeri, especially popular around sunset.', image: 'coorg', bestFor: 'Sunset' },
    { name: 'Abbey Falls', kind: 'Nature', note: 'A forest-framed waterfall; access and water levels vary by season.', image: 'jog-falls', bestFor: 'Monsoon scenery' },
    { name: 'Madikeri Fort', kind: 'Heritage', note: 'A historic town landmark with views into the surrounding hills.', image: 'badami', bestFor: 'History' },
  ],
  hampi: [
    { name: 'Virupaksha Temple', kind: 'Heritage', note: 'An active temple and one of the most recognisable landmarks in Hampi.', image: 'hampi', bestFor: 'Architecture' },
    { name: 'Vittala Temple Complex', kind: 'Heritage', note: 'A celebrated monument complex; follow posted visitor routes and conservation rules.', image: 'hampi', bestFor: 'History' },
    { name: 'Tungabhadra Riverside', kind: 'Nature', note: 'A quieter landscape to explore respectfully, away from fragile monuments.', image: 'anegundi', bestFor: 'Slow travel' },
  ],
  mysuru: [
    { name: 'Mysuru Palace', kind: 'Heritage', note: 'The city’s best-known royal landmark. Check current visitor timings before you go.', image: 'mysuru', bestFor: 'Architecture' },
    { name: 'Devaraja Market', kind: 'Local life', note: 'A lively historic market for flowers, produce and everyday city life.', image: 'artisan-community', bestFor: 'Food & craft' },
    { name: 'Chamundi Hill', kind: 'Viewpoint', note: 'A hilltop temple area overlooking the city; dress and travel respectfully.', image: 'mysuru', bestFor: 'City views' },
  ],
  chikmagalur: [
    { name: 'Mullayanagiri', kind: 'Hills', note: 'Karnataka’s highest peak. Check weather and access rules before setting out.', image: 'chikmagalur', bestFor: 'Fresh air' },
    { name: 'Baba Budangiri', kind: 'Hills', note: 'A mountain range with striking views and deep local cultural significance.', image: 'nature_walk', bestFor: 'Scenic drives' },
    { name: 'Coffee Estate Walks', kind: 'Local experience', note: 'Ask a local host about guided walks and visit only estates open to guests.', image: 'plantation', bestFor: 'Coffee country' },
  ],
  udupi: [
    { name: 'Sri Krishna Matha', kind: 'Heritage', note: 'A major pilgrimage site. Follow temple guidance and dress expectations.', image: 'udupi', bestFor: 'Culture' },
    { name: 'Malpe Beach', kind: 'Coast', note: 'A popular stretch of coast close to town; check sea conditions before entering the water.', image: 'udupi', bestFor: 'Seaside' },
    { name: 'St Mary’s Islands', kind: 'Nature', note: 'A protected coastal landscape; ferry access depends on weather and season.', image: 'udupi', bestFor: 'A day trip' },
  ],
  badami: [
    { name: 'Badami Cave Temples', kind: 'Heritage', note: 'Rock-cut Chalukyan temples above Agastya Lake. Stay on marked visitor paths.', image: 'badami', bestFor: 'Architecture' },
    { name: 'Agastya Lake', kind: 'Scenery', note: 'A calm waterside perspective on Badami’s red sandstone cliffs.', image: 'badami', bestFor: 'Photography' },
    { name: 'Pattadakal', kind: 'Heritage', note: 'A UNESCO-listed temple complex often paired with a Badami visit.', image: 'halebidu', bestFor: 'History' },
  ],
  dandeli: [
    { name: 'Kali River', kind: 'River', note: 'Choose licensed local operators for water activities and respect wildlife.', image: 'dandeli', bestFor: 'Adventure' },
    { name: 'Syntheri Rocks', kind: 'Nature', note: 'A dramatic river-carved rock formation in the forest landscape.', image: 'dandeli', bestFor: 'Nature' },
    { name: 'Dandeli Forest Trails', kind: 'Wildlife', note: 'Explore with authorised guides and never feed or approach wild animals.', image: 'nature_walk', bestFor: 'Wildlife' },
  ],
  sakleshpur: [
    { name: 'Manjarabad Fort', kind: 'Heritage', note: 'A distinctive star-shaped hill fort with wide Western Ghats views.', image: 'sakleshpur', bestFor: 'History' },
    { name: 'Bisle Ghat', kind: 'Viewpoint', note: 'A forested mountain pass; monsoon roads can be challenging.', image: 'sakleshpur', bestFor: 'Scenic drives' },
    { name: 'Coffee Country Trails', kind: 'Local experience', note: 'Ask your host which estate paths are open to visitors.', image: 'plantation', bestFor: 'A slow morning' },
  ],
  'jog-falls': [
    { name: 'Jog Falls Viewpoints', kind: 'Waterfall', note: 'The falls are most dramatic after the monsoon. Keep to signed viewpoints.', image: 'jog-falls', bestFor: 'Waterfall views' },
    { name: 'Sharavathi Valley', kind: 'Nature', note: 'A green river valley best explored with local weather and road advice.', image: 'jog-falls', bestFor: 'Scenery' },
    { name: 'Linganamakki Backwaters', kind: 'Water', note: 'A broad reservoir landscape; follow local access and boating guidance.', image: 'dandeli', bestFor: 'Quiet views' },
  ],
  anegundi: [
    { name: 'Anjanadri Hill', kind: 'Viewpoint', note: 'A hilltop pilgrimage site with a long stair climb. Start early and carry water.', image: 'anegundi', bestFor: 'Sunrise' },
    { name: 'Pampa Sarovar', kind: 'Heritage', note: 'A tranquil sacred tank in the wider Hampi landscape.', image: 'anegundi', bestFor: 'A quiet stop' },
    { name: 'Anegundi Village', kind: 'Local life', note: 'Explore slowly, ask before photographing residents, and support local makers.', image: 'artisan-community', bestFor: 'Community' },
  ],
  melkote: [
    { name: 'Cheluvanarayana Swamy Temple', kind: 'Heritage', note: 'A historic temple with a living devotional tradition; follow local guidance.', image: 'melkote', bestFor: 'Culture' },
    { name: 'Kalyani Temple Tank', kind: 'Heritage', note: 'A beautiful stepped tank near the temple precinct.', image: 'melkote', bestFor: 'Architecture' },
    { name: 'Yoga Narasimha Hill', kind: 'Viewpoint', note: 'A hilltop shrine reached by steps; dress modestly and take your time.', image: 'melkote', bestFor: 'City views' },
  ],
  kemmangundi: [
    { name: 'Z Point', kind: 'Viewpoint', note: 'A rewarding ridge walk; check trail and weather conditions first.', image: 'kemmangundi', bestFor: 'Hiking' },
    { name: 'Hebbe Falls', kind: 'Waterfall', note: 'Access can change with weather and local rules; confirm before travelling.', image: 'jog-falls', bestFor: 'Nature' },
    { name: 'Rock Garden', kind: 'Garden', note: 'A peaceful highland stop surrounded by the Baba Budan range.', image: 'kemmangundi', bestFor: 'Slow travel' },
  ],
  murudeshwar: [
    { name: 'Murudeshwar Temple', kind: 'Heritage', note: 'A landmark temple beside the Arabian Sea. Check local visitor guidance.', image: 'murudeshwar-photo', bestFor: 'Culture' },
    { name: 'Murudeshwar Beach', kind: 'Coast', note: 'A scenic shoreline; follow lifeguard guidance and posted sea warnings.', image: 'murudeshwar-photo', bestFor: 'Seaside' },
    { name: 'Netrani Island', kind: 'Nature', note: 'Boat trips and water activities are weather dependent; use authorised operators.', image: 'gokarna', bestFor: 'A day on the water' },
  ],
  halebidu: [
    { name: 'Hoysaleswara Temple', kind: 'Heritage', note: 'A masterwork of Hoysala architecture. Help protect the intricate stone carvings.', image: 'halebidu-photo', bestFor: 'Architecture' },
    { name: 'Kedareshwara Temple', kind: 'Heritage', note: 'A quieter temple site with elaborate Hoysala stonework.', image: 'halebidu', bestFor: 'History' },
    { name: 'Belur Temple Town', kind: 'Day trip', note: 'Pair Halebidu with Belur for a wider look at Hoysala craftsmanship.', image: 'halebidu', bestFor: 'A cultural day' },
  ],
  bidar: [
    { name: 'Bidar Fort', kind: 'Heritage', note: 'Explore the old fort complex respectfully and check which areas are open.', image: 'bidar-photo', bestFor: 'History' },
    { name: 'Bahmani Tombs', kind: 'Heritage', note: 'A striking group of historic tombs outside the main city centre.', image: 'bidar', bestFor: 'Architecture' },
    { name: 'Bidri Craft Workshops', kind: 'Local craft', note: 'Meet local makers and look for opportunities to buy directly from artisans.', image: 'craft', bestFor: 'Craft' },
  ],
  kabini: [
    { name: 'Kabini Backwaters', kind: 'Nature', note: 'Water levels and access change by season; follow local park guidance.', image: 'kabini-photo', bestFor: 'Quiet views' },
    { name: 'Nagarahole National Park', kind: 'Wildlife', note: 'Use authorised safari services and keep a respectful distance from wildlife.', image: 'kabini-photo', bestFor: 'Wildlife' },
    { name: 'Kabini Riverbank', kind: 'Nature', note: 'A peaceful landscape for birdwatching from permitted public areas.', image: 'kabini', bestFor: 'Birdwatching' },
  ],
};
