// Demo data for development. Every provider row is flagged is_demo = true and the
// UI labels it as sample data. No reviews are seeded (they would be fake testimonials).
import bcrypt from 'bcryptjs';
import { pool } from './pool.js';

export const DEMO_PASSWORD = 'LocalLoop#Demo1';
const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
const c = await pool.connect();
const one = async (sql: string, p: unknown[]) => (await c.query(sql, p)).rows[0];

await c.query('begin');
await c.query(`truncate profiles, destinations restart identity cascade`);

const user = (email: string, name: string, role: string) =>
  one('insert into profiles(email,password_hash,full_name,role) values($1,$2,$3,$4) returning id', [email, hash, name, role]).then(r => r.id as string);
const admin = await user('admin@demo.localloop.test', 'Demo Admin', 'admin');
const owner1 = await user('host1@demo.localloop.test', 'Demo Host (Coorg)', 'business_owner');
const owner2 = await user('host2@demo.localloop.test', 'Demo Host (Hampi)', 'business_owner');
const owner3 = await user('host3@demo.localloop.test', 'Demo Host (Coast)', 'business_owner');
const tourist = await user('tourist@demo.localloop.test', 'Demo Tourist', 'tourist');

// Coordinates are approximate town/area centres, not exact property locations.
const D: [string, string, string, string, string, string, string, string, string, number, number, number, boolean][] = [
  ['coorg', 'Coorg', 'Kodagu', 'nature', 'Coffee country in the Western Ghats', 'Rolling coffee and spice estates, misty ridges and a distinct Kodava culture.', 'October to March', 'Stay on marked estate paths and ask before entering plantations.', '', 12.4244, 75.7382, 95, false],
  ['hampi', 'Hampi', 'Vijayanagara', 'heritage', 'Boulder-strewn ruins of an empire', 'A UNESCO World Heritage site of temples, bazaars and royal enclosures along the Tungabhadra.', 'October to February', 'Do not climb on monuments; carry out all waste.', '', 15.335, 76.46, 98, false],
  ['mysuru', 'Mysuru', 'Mysuru', 'culture', 'City of palaces and silk', 'Royal heritage, markets, sandalwood and a strong tradition of music and food.', 'October to March', 'Buy crafts directly from artisans where possible.', '', 12.2958, 76.6394, 90, false],
  ['chikmagalur', 'Chikmagalur', 'Chikkamagaluru', 'nature', 'Where Karnataka coffee began', 'Peaks like Mullayanagiri, coffee estates and trekking routes.', 'September to March', 'Stick to permitted trekking routes and avoid single-use plastic.', '', 13.3161, 75.772, 88, false],
  ['gokarna', 'Gokarna', 'Uttara Kannada', 'coast', 'A temple town with quiet beaches', 'Pilgrimage heritage alongside a string of beaches reached on foot or by road.', 'October to March', 'Respect temple dress codes and keep beaches litter-free.', '', 14.5479, 74.3188, 85, false],
  ['udupi', 'Udupi', 'Udupi', 'culture', 'Temple town and the home of a cuisine', 'Krishna temple, coastal food traditions and nearby beaches.', 'October to February', 'Remove footwear and follow temple customs.', '', 13.3409, 74.7421, 70, false],
  ['dandeli', 'Dandeli', 'Uttara Kannada', 'adventure', 'River and forest on the Kali', 'Forest reserve edge with river activities and birdwatching.', 'October to May', 'Choose licensed operators; do not feed wildlife.', '', 15.2667, 74.6167, 66, false],
  ['sakleshpur', 'Sakleshpur', 'Hassan', 'nature', 'Estates and ghat railway views', 'Green hill country of plantations, viewpoints and waterfalls.', 'June to February', 'Waterfalls can be dangerous in monsoon; follow local advice.', '', 12.9419, 75.7845, 64, false],
  ['badami', 'Badami', 'Bagalkot', 'heritage', 'Cave temples in red sandstone', 'Early Chalukyan cave temples above a lake, with Aihole and Pattadakal nearby.', 'October to February', 'Keep to visitor paths inside the caves.', '', 15.9149, 75.676, 60, false],
  ['jog-falls', 'Jog Falls', 'Shivamogga', 'nature', 'One of India’s highest waterfalls', 'Sharavathi river plunging from the plateau; strongest after the monsoon.', 'July to November', 'Do not cross safety railings near the gorge.', '', 14.2292, 74.8125, 72, false],
  ['anegundi', 'Anegundi', 'Koppal', 'heritage', 'The quieter bank of the Tungabhadra', 'A village of older ruins and craft traditions across the river from Hampi.', 'October to February', 'Ask permission before photographing residents; buy crafts from local cooperatives.', 'Visit in the morning to avoid heat and crowds.', 15.35, 76.49, 30, true],
  ['melkote', 'Melkote', 'Mandya', 'spiritual', 'A hill temple town with a Sanskrit academy', 'Ancient temples on rocky hills with stepped ponds and a living scholarly tradition.', 'October to February', 'Dress modestly and follow temple rules.', '', 12.6667, 76.65, 25, true],
  ['kemmangundi', 'Kemmangundi', 'Chikkamagaluru', 'nature', 'A hill station in the Baba Budan range', 'Cool hill station with gardens, viewpoints and waterfalls.', 'September to January', 'Stay on paths; leave no waste behind.', 'Weekdays are far quieter.', 13.55, 75.75, 28, true],
  ['murudeshwar', 'Murudeshwar', 'Uttara Kannada', 'coast', 'A sea-facing temple town', 'A coastal pilgrimage town framed by the Arabian Sea, with beach views and nearby island excursions.', 'October to March', 'Follow temple guidance and local sea-safety advice; use authorised boat operators.', 'Check ferry and water-activity conditions before travelling.', 14.0948, 74.4845, 76, false],
  ['halebidu', 'Halebidu', 'Hassan', 'heritage', 'Stone stories of the Hoysala era', 'A historic town known for intricately carved Hoysala temples and a quieter pace than larger heritage hubs.', 'October to March', 'Do not touch, climb on or mark the protected stonework.', 'Pair with Belur for a full Hoysala-heritage day.', 13.2120, 75.9960, 68, false],
  ['bidar', 'Bidar', 'Bidar', 'heritage', 'Fort walls and Deccan craft', 'A northern Karnataka heritage city with a historic fort, Bahmani monuments and a living Bidri craft tradition.', 'October to February', 'Respect active religious sites and buy crafts directly from local makers.', 'Leave time for the fort and the city’s artisan quarter.', 17.9146, 77.5046, 54, false],
  ['kabini', 'Kabini', 'Mysuru', 'wildlife', 'River country at the forest edge', 'A landscape of backwaters, woodland and wildlife experiences around the Kabini river system.', 'October to May', 'Use authorised wildlife operators; keep a respectful distance and never feed animals.', 'Wildlife sightings are never guaranteed; plan for the landscape, not a sighting.', 11.9600, 76.3270, 63, false],
];
const dest: Record<string, string> = {};
for (const d of D) {
  const r = await one(
    `insert into destinations(slug,name,district,category,tagline,description,best_season,responsible_note,local_tip,lat,lng,popularity,is_hidden_gem,is_demo)
     values($1,$2,$3,$4,$5,$6,$7,$8,nullif($9,''),$10,$11,$12,$13,false) returning id`, d as unknown as unknown[]);
  dest[d[0]] = r.id;
}

const destinationImages: Record<string, [string, string]> = {
  coorg: ['/images/destinations/coorg.jpg', 'Coffee hills and forest in Coorg'],
  hampi: ['/images/destinations/hampi.jpg', 'Hampi temple landscape'],
  mysuru: ['/images/destinations/mysuru.jpg', 'Mysuru city heritage'],
  chikmagalur: ['/images/destinations/chikmagalur.jpg', 'Western Ghats around Chikmagalur'],
  gokarna: ['/images/destinations/gokarna.jpg', 'Gokarna coastline'],
  udupi: ['/images/destinations/udupi.jpg', 'Udupi coastal heritage'],
  dandeli: ['/images/destinations/dandeli.jpg', 'Forest and river in Dandeli'],
  sakleshpur: ['/images/destinations/sakleshpur.jpg', 'Western Ghats near Sakleshpur'],
  badami: ['/images/destinations/badami.jpg', 'Badami sandstone temples'],
  'jog-falls': ['/images/destinations/jog-falls.jpg', 'Jog Falls and the Sharavathi valley'],
  anegundi: ['/images/destinations/anegundi.jpg', 'Anegundi village landscape'],
  melkote: ['/images/destinations/melkote.jpg', 'Melkote temple town'],
  kemmangundi: ['/images/destinations/kemmangundi.jpg', 'Kemmangundi hill landscape'],
  murudeshwar: ['/images/destinations/murudeshwar.svg', 'Illustrated view of Murudeshwar by the Arabian Sea'],
  halebidu: ['/images/destinations/halebidu.svg', 'Illustrated Hoysala temple scene in Halebidu'],
  bidar: ['/images/destinations/bidar.svg', 'Illustrated gateway at Bidar Fort'],
  kabini: ['/images/destinations/kabini.svg', 'Illustrated Kabini backwaters at dusk'],
};
const destinationImageGallery: Record<string, [string, string, string][]> = {
  gokarna: [
    ['/images/destinations/gokarna.jpg', 'Gokarna coastline', 'LocalLoop image library'],
    ['/images/destinations/gokarna-kudle.jpg', 'Kudle Beach in Gokarna', 'Devender Goyal · Wikimedia Commons · CC BY-SA 4.0'],
    ['/images/destinations/gokarna-om.jpg', 'Om Beach in Gokarna', 'Sourabh.biswas003 · Wikimedia Commons · CC BY-SA 4.0'],
  ],
  murudeshwar: [
    ['/images/destinations/murudeshwar-photo.jpg', 'Murudeshwar Temple beside the Arabian Sea', 'A.Murali · Wikimedia Commons · CC0 1.0'],
    ['/images/destinations/murudeshwar.svg', 'Illustrated view of Murudeshwar by the Arabian Sea', 'Original LocalLoop illustration'],
  ],
  halebidu: [
    ['/images/destinations/halebidu-photo.jpg', 'Carvings at Hoysaleswara Temple in Halebidu', 'A.Murali · Wikimedia Commons · CC0 1.0'],
    ['/images/destinations/halebidu.svg', 'Illustrated Hoysala temple scene in Halebidu', 'Original LocalLoop illustration'],
  ],
  bidar: [
    ['/images/destinations/bidar-photo.jpg', 'Bidar Fort Museum', 'iMahesh · Wikimedia Commons · CC BY-SA 4.0'],
    ['/images/destinations/bidar.svg', 'Illustrated gateway at Bidar Fort', 'Original LocalLoop illustration'],
  ],
  kabini: [
    ['/images/destinations/kabini-photo.jpg', 'Kabini backwaters near Antarasante', 'Arron Menezes · Wikimedia Commons · CC BY-SA 4.0'],
    ['/images/destinations/kabini.svg', 'Illustrated Kabini backwaters at dusk', 'Original LocalLoop illustration'],
  ],
};
for (const d of D) {
  const [url, alt] = destinationImages[d[0]];
  const images: [string, string, string][] = destinationImageGallery[d[0]] ?? [[url, alt, 'LocalLoop image library']];
  for (const [sort_order, [imageUrl, imageAlt, credit]] of images.entries()) {
    await c.query('insert into destination_images(destination_id,url,alt,credit,sort_order) values($1,$2,$3,$4,$5)', [dest[d[0]], imageUrl, imageAlt, credit, sort_order]);
  }
}

const H: [string, string, string, string, number, number, number, string[]][] = [
  [owner1, 'coorg', 'Estate Bungalow Stay (Demo)', 'A sample listing: a plantation bungalow with verandah dining and estate walks.', 4200, 6, 3, ['Breakfast included', 'Estate walk', 'Parking', 'Hot water']],
  [owner1, 'coorg', 'Kodava Family Home (Demo)', 'A sample listing: rooms in a family home with home-style Kodava meals on request.', 2800, 4, 2, ['Home-cooked meals', 'Parking', 'Garden']],
  [owner2, 'hampi', 'Riverside Courtyard Rooms (Demo)', 'A sample listing: simple rooms around a courtyard close to the river bank.', 2200, 3, 1, ['Breakfast included', 'Bicycle hire', 'Wi-Fi']],
  [owner2, 'anegundi', 'Village Guesthouse (Demo)', 'A sample listing: a guesthouse run with a local craft cooperative.', 1800, 4, 2, ['Craft demonstration', 'Home-cooked meals']],
  [owner3, 'gokarna', 'Coastal Cottage (Demo)', 'A sample listing: two-room cottage a short walk from the beach path.', 3200, 4, 2, ['Kitchenette', 'Parking', 'Sea breeze verandah']],
  [owner3, 'udupi', 'Heritage House Rooms (Demo)', 'A sample listing: rooms in a restored family house near the temple.', 2500, 4, 2, ['Breakfast included', 'Wi-Fi']],
  [owner1, 'chikmagalur', 'Hillside Planter’s Home (Demo)', 'A sample listing: a planter’s home with views over the estate.', 3900, 5, 3, ['Breakfast included', 'Trek guidance', 'Parking']],
  [owner1, 'sakleshpur', 'Ghat View Cottage (Demo)', 'A sample listing: a cottage with a valley-facing deck.', 3400, 4, 2, ['Breakfast included', 'Bonfire area']],
  [owner3, 'gokarna', 'Kudle Garden Cottage (Demo)', 'A sample family-run cottage with a shaded garden and easy access to Gokarna’s beach paths.', 3600, 4, 2, ['Garden', 'Breakfast on request', 'Beach towels']],
  [owner3, 'gokarna', 'Om Cove Rooms (Demo)', 'A sample coastal stay with a breezy veranda and simple home-style breakfasts.', 2900, 3, 1, ['Veranda', 'Breakfast included', 'Filtered water']],
  [owner3, 'gokarna', 'Temple Lane Guesthouse (Demo)', 'A sample guesthouse in town for travellers balancing temple visits and beach walks.', 2200, 3, 2, ['Town centre', 'Family rooms', 'Local breakfast']],
  [owner2, 'hampi', 'Mango Grove Homestay (Demo)', 'A sample garden stay with a shaded courtyard and locally prepared meals.', 2800, 5, 2, ['Garden', 'Home-cooked meals', 'Bicycle parking']],
  [owner2, 'hampi', 'Bazaar Lane Rooms (Demo)', 'A sample heritage-town stay with a quiet inner courtyard and guided-walk referrals.', 2600, 3, 2, ['Courtyard', 'Wi-Fi', 'Walk referrals']],
  [owner1, 'coorg', 'Rainforest Edge Cottage (Demo)', 'A sample small-group cottage surrounded by coffee-country greenery.', 4600, 4, 2, ['Breakfast included', 'Nature walks', 'Parking']],
  [owner1, 'coorg', 'Misty Ridge Family Stay (Demo)', 'A sample family stay with a covered sit-out and regional meals on request.', 3300, 5, 2, ['Covered sit-out', 'Home-cooked meals', 'Hot water']],
  [owner3, 'udupi', 'Malpe Coast Family Rooms (Demo)', 'A sample family-run stay for visitors exploring Udupi and the coast.', 2800, 4, 2, ['Family rooms', 'Breakfast on request', 'Parking']],
  [owner3, 'badami', 'Red Stone Courtyard Stay (Demo)', 'A sample heritage-inspired stay with a shaded courtyard near Badami town.', 2400, 4, 2, ['Courtyard', 'Local breakfast', 'Parking']],
  [owner3, 'murudeshwar', 'Sea Breeze Family Home (Demo)', 'A sample coastal family stay with a shaded veranda and simple regional meals.', 3100, 4, 2, ['Veranda', 'Home-cooked meals', 'Filtered water']],
  [owner2, 'halebidu', 'Hoysala Garden Rooms (Demo)', 'A sample quiet guesthouse with a garden courtyard for heritage travellers.', 2300, 3, 1, ['Garden', 'Breakfast on request', 'Parking']],
  [owner2, 'bidar', 'Old City Courtyard Rooms (Demo)', 'A sample city stay with a calm inner courtyard and local craft recommendations.', 2100, 4, 2, ['Courtyard', 'Local guide referrals', 'Wi-Fi']],
  [owner1, 'kabini', 'Backwater View Lodge (Demo)', 'A sample nature stay with an open veranda; wildlife sightings are not guaranteed.', 5200, 4, 2, ['Meals on request', 'Nature interpretation', 'Parking']],
];
const homestayIds: string[] = [];
for (const [o, slug, title, desc, price, guests, beds, am] of H) {
  const d = await one('select lat,lng from destinations where id=$1', [dest[slug]]);
  const r = await one(
    `insert into homestays(owner_id,destination_id,title,description,price_per_night,max_guests,bedrooms,lat,lng,status,is_demo)
     values($1,$2,$3,$4,$5,$6,$7,$8,$9,'published',true) returning id`, [o, dest[slug], title, desc, price, guests, beds, d.lat, d.lng]);
  homestayIds.push(r.id);
  for (const a of am) await c.query('insert into homestay_amenities values($1,$2)', [r.id, a]);
}

const G: [string, string, string, string, string[], string[], number, number][] = [
  [owner1, 'coorg', 'Demo Guide — Coorg', 'Sample guide profile focused on estates and Kodava food culture.', ['English', 'Kannada', 'Kodava'], ['Plantations', 'Food'], 8, 2000],
  [owner2, 'hampi', 'Demo Guide — Hampi', 'Sample guide profile covering Vijayanagara history and sunrise routes.', ['English', 'Kannada', 'Hindi'], ['History', 'Photography'], 12, 2500],
  [owner3, 'gokarna', 'Demo Guide — Gokarna', 'Sample guide profile for temple walks and coastal trails.', ['English', 'Kannada', 'Konkani'], ['Culture', 'Coastal walks'], 6, 1800],
  [owner1, 'chikmagalur', 'Demo Guide — Chikmagalur', 'Sample guide profile for peak treks and coffee estates.', ['English', 'Kannada'], ['Trekking', 'Coffee'], 9, 2200],
  [owner2, 'badami', 'Demo Guide — Badami', 'Sample guide profile for the Chalukyan monuments circuit.', ['English', 'Kannada', 'Hindi'], ['History', 'Architecture'], 10, 2300],
  [owner3, 'gokarna', 'Demo Guide — Gokarna Coast', 'Sample guide profile for responsible coastal walks and temple-town history.', ['English', 'Kannada', 'Konkani'], ['Coastal walks', 'Local history'], 7, 1900],
  [owner2, 'halebidu', 'Demo Guide — Hoysala Heritage', 'Sample guide profile focused on Hoysala temple art and conservation.', ['English', 'Kannada', 'Hindi'], ['Architecture', 'History'], 11, 2400],
  [owner3, 'murudeshwar', 'Demo Guide — Murudeshwar', 'Sample guide profile for coastal heritage and local temple-town etiquette.', ['English', 'Kannada', 'Konkani'], ['Coastal culture', 'Heritage'], 8, 2000],
  [owner1, 'bidar', 'Demo Guide — Bidar', 'Sample guide profile for Deccan heritage and Bidri craft traditions.', ['English', 'Kannada', 'Hindi'], ['History', 'Craft'], 9, 2100],
];
const guideIds: string[] = [];
for (const [o, slug, n, bio, lang, spec, yrs, price] of G) {
  const r = await one(
    `insert into guides(owner_id,destination_id,display_name,bio,languages,specializations,years_experience,price_per_day,status,is_demo)
     values($1,$2,$3,$4,$5,$6,$7,$8,'published',true) returning id`, [o, dest[slug], n, bio, lang, spec, yrs, price]);
  guideIds.push(r.id);
  await c.query(`insert into guide_availability select $1, d::date from generate_series(current_date, current_date + 150, '1 day') d`, [r.id]);
}

const E: [string, string, string, string, string, string, number, number, number][] = [
  [owner1, 'coorg', 'Estate Coffee Walk (Demo)', 'Demo Estate Family', 'plantation', 'A sample walk through coffee and pepper, ending with a tasting.', 900, 3, 10],
  [owner1, 'coorg', 'Kodava Cooking Class (Demo)', 'Demo Kitchen Collective', 'cooking', 'A sample hands-on class on a Kodava meal.', 1500, 4, 8],
  [owner2, 'hampi', 'Sunrise Heritage Walk (Demo)', 'Demo Heritage Guides', 'village_walk', 'A sample early-morning walk through quieter monument areas.', 700, 3, 12],
  [owner2, 'anegundi', 'Banana-Fibre Craft Workshop (Demo)', 'Demo Craft Cooperative', 'craft', 'A sample workshop on fibre crafts with local artisans.', 800, 2.5, 8],
  [owner3, 'udupi', 'Udupi Kitchen Experience (Demo)', 'Demo Home Kitchen', 'food', 'A sample cooking and tasting session of coastal vegetarian dishes.', 1200, 3, 8],
  [owner3, 'gokarna', 'Village Walk and Fishing Harbour (Demo)', 'Demo Community Walks', 'village_walk', 'A sample guided walk through a fishing hamlet.', 600, 2.5, 10],
  [owner1, 'mysuru', 'Clay Pottery Workshop (Demo)', 'Demo Pottery Studio', 'pottery', 'A sample beginner pottery session on the wheel.', 1100, 2, 6],
  [owner1, 'chikmagalur', 'Estate Dawn Birdwatching (Demo)', 'Demo Estate Naturalists', 'nature_walk', 'A sample guided birdwatching walk through shade-grown coffee.', 800, 3, 8],
  [owner3, 'gokarna', 'Coastal Sunrise Walk (Demo)', 'Demo Coastal Walks', 'nature_walk', 'A sample small-group walk along public coastal paths, adjusted for tide and weather.', 750, 2, 8],
  [owner3, 'gokarna', 'Konkani Kitchen Table (Demo)', 'Demo Community Kitchen', 'cooking', 'A sample home-style cooking session introducing coastal ingredients and family recipes.', 1400, 3, 6],
  [owner2, 'halebidu', 'Hoysala Stone Stories Walk (Demo)', 'Demo Heritage Guides', 'village_walk', 'A sample guided introduction to Hoysala temple details and respectful site visits.', 950, 2.5, 10],
  [owner3, 'murudeshwar', 'Coast and Temple Town Walk (Demo)', 'Demo Coastal Guides', 'village_walk', 'A sample local walk connecting public coastal viewpoints with town history.', 850, 2.5, 8],
  [owner2, 'bidar', 'Bidri Craft Introduction (Demo)', 'Demo Artisan Collective', 'craft', 'A sample introduction to Bidri craft, with a visit to a participating local workshop.', 1200, 2, 8],
  [owner1, 'kabini', 'Backwater Birdwatching (Demo)', 'Demo Nature Guides', 'nature_walk', 'A sample nature walk focused on habitat and birdlife; wildlife sightings are not guaranteed.', 1100, 3, 6],
];
const expIds: string[] = [];
for (const [o, slug, t, prov, cat, desc, price, hrs, cap] of E) {
  const r = await one(
    `insert into experiences(owner_id,destination_id,provider_name,title,description,category,price_per_person,duration_hours,capacity,status,is_demo)
     values($1,$2,$3,$4,$6,$5,$7,$8,$9,'published',true) returning id`, [o, dest[slug], prov, t, cat, desc, price, hrs, cap]);
  expIds.push(r.id);
}

const B: [string, string, string, string, string][] = [
  [owner1, 'coorg', 'Demo Spice & Honey Stall', 'local_shopping', 'Sample listing for a seller of estate spices and honey.'],
  [owner2, 'anegundi', 'Demo Fibre Craft Cooperative', 'handicrafts', 'Sample listing for a cooperative selling banana-fibre goods.'],
  [owner3, 'udupi', 'Demo Coastal Kitchen', 'food', 'Sample listing for a small restaurant serving regional vegetarian food.'],
  [owner1, 'mysuru', 'Demo Sandalwood Craft Studio', 'art_culture', 'Sample listing for a carving studio.'],
  [owner3, 'gokarna', 'Demo Coastal Walks Co-op', 'tourism_services', 'Sample listing for community-led walking tours.'],
];
for (const [o, slug, n, cat, desc] of B)
  await c.query(`insert into local_businesses(owner_id,destination_id,name,category,description,status,is_demo) values($1,$2,$3,$4,$5,'published',true)`, [o, dest[slug], n, cat, desc]);

// Bookings: one pending, one completed with no review yet (so the review flow can be exercised).
await c.query(`insert into bookings(type,tourist_id,provider_id,homestay_id,start_date,end_date,guests,total_estimate,status)
  values('homestay',$1,$2,$3,current_date+20,current_date+23,2,12600,'pending')`, [tourist, owner1, homestayIds[0]]);
await c.query(`insert into bookings(type,tourist_id,provider_id,experience_id,start_date,end_date,guests,total_estimate,status)
  values('experience',$1,$2,$3,current_date-10,current_date-10,2,1800,'confirmed')`, [tourist, owner1, expIds[1]]);
await c.query(`update bookings set start_date=current_date-10 where status='confirmed'`);
await c.query(`update bookings set status='completed' where status='confirmed'`);

await c.query(`insert into community_submissions(submitter_id,kind,title,district,description,best_season,responsible_note,status)
  values($1,'hidden_gem','Sample submission awaiting review','Hassan','A sample community submission that stays hidden until an admin approves it.','October to February','Visit quietly and respect residents.','pending')`, [tourist]);

await c.query('commit');
c.release();
console.log(`Seeded. Demo password for all demo accounts: ${DEMO_PASSWORD}`);
await pool.end();
