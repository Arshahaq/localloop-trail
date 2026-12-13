import demo from './static-demo.json';

type RequestOptions = { method?: string; body?: unknown; form?: FormData };
type Item = Record<string, unknown>;
type ApiErrorFactory = (status: number, message: string) => Error;
type PlannerInput = {
  destination?: string;
  days: number;
  travellers: number;
  budget?: number;
  interests: string[];
  style: 'budget' | 'comfort' | 'immersive';
};

const interestCategories: Record<string, string[]> = {
  nature: ['nature', 'wildlife'],
  adventure: ['adventure'],
  food: [],
  culture: ['culture', 'spiritual'],
  history: ['heritage'],
  photography: ['heritage', 'nature', 'coast'],
  family: ['nature', 'coast'],
  relaxation: ['coast', 'nature'],
};
const interestExperiences: Record<string, string[]> = {
  food: ['cooking', 'food'],
  culture: ['craft', 'pottery', 'performing_arts', 'village_walk'],
  nature: ['plantation', 'nature_walk'],
  history: ['village_walk'],
  adventure: ['nature_walk'],
  photography: ['village_walk', 'nature_walk'],
  family: ['plantation', 'pottery'],
  relaxation: ['plantation'],
};

const lower = (value: unknown) => String(value ?? '').toLocaleLowerCase();
const includes = (item: Item, fields: string[], query: string) =>
  fields.some(field => lower(item[field]).includes(query));
const failure = (createError: ApiErrorFactory, status: number, message: string): never => {
  throw createError(status, message);
};

function plannerInput(value: unknown, createError: ApiErrorFactory): PlannerInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return failure(createError, 400, 'Enter trip details to build an itinerary.');
  }
  const body = value as Record<string, unknown>;
  const { days, travellers, budget, destination, interests, style = 'comfort' } = body;
  if (!Number.isInteger(days) || Number(days) < 1 || Number(days) > 14) {
    return failure(createError, 400, 'Choose between 1 and 14 days.');
  }
  if (!Number.isInteger(travellers) || Number(travellers) < 1 || Number(travellers) > 30) {
    return failure(createError, 400, 'Choose between 1 and 30 travellers.');
  }
  if (budget !== undefined && (!Number.isInteger(budget) || Number(budget) < 1000 || Number(budget) > 5000000)) {
    return failure(createError, 400, 'Budget must be between ₹1,000 and ₹5,000,000.');
  }
  if (!Array.isArray(interests) || interests.length < 1 || interests.length > 8 ||
      interests.some(value => typeof value !== 'string' || !Object.hasOwn(interestCategories, value))) {
    return failure(createError, 400, 'Pick at least one valid interest.');
  }
  if (style !== 'budget' && style !== 'comfort' && style !== 'immersive') {
    return failure(createError, 400, 'Choose a valid travel style.');
  }
  if (destination !== undefined && (typeof destination !== 'string' || destination.length > 60)) {
    return failure(createError, 400, 'Choose a valid destination.');
  }
  return {
    destination: destination as string | undefined,
    days: Number(days),
    travellers: Number(travellers),
    budget: budget === undefined ? undefined : Number(budget),
    interests: interests as string[],
    style,
  };
}

function buildPlanner(value: unknown, createError: ApiErrorFactory) {
  const input = plannerInput(value, createError);
  const categories = [...new Set(input.interests.flatMap(interest => interestCategories[interest]))];
  const experienceCategories = [...new Set(input.interests.flatMap(interest => interestExperiences[interest]))];
  let destinations = demo.destinations.items.filter(destination =>
    (!input.destination || destination.slug === input.destination) &&
    (!categories.length || categories.includes(destination.category) || Boolean(input.destination)));
  if (!input.destination) destinations = destinations.slice(0, Math.min(3, input.days));
  if (!destinations.length) return failure(createError, 404, 'No destinations match those interests yet.');

  const ids = destinations.map(destination => destination.id);
  const experiences = demo.experiences.items
    .filter(experience => ids.includes(experience.destination_id))
    .sort((a, b) => {
      const aMatch = experienceCategories.includes(a.category) ? 1 : 0;
      const bMatch = experienceCategories.includes(b.category) ? 1 : 0;
      return bMatch - aMatch || a.price_per_person - b.price_per_person;
    });
  const stays = demo.homestays.items
    .filter(stay => ids.includes(stay.destination_id) && stay.max_guests >= input.travellers)
    .sort((a, b) => a.price_per_night - b.price_per_night);
  const nightlyRooms = Math.ceil(input.travellers / 4);
  const pickStay = (destinationId: string) => {
    const list = stays.filter(stay => stay.destination_id === destinationId);
    if (!list.length) return undefined;
    return input.style === 'budget' ? list[0]
      : input.style === 'immersive' ? list[Math.floor(list.length / 2)]
      : list[list.length - 1];
  };
  const itinerary: { day: number; destination: string; lat: number; lng: number; items: { type: string; id: string; label: string; cost: number }[] }[] = [];
  let estimatedCost = 0;
  const daysPerDestination = Math.max(1, Math.floor(input.days / destinations.length));
  let day = 1;
  destinations.forEach((destination, index) => {
    const span = index === destinations.length - 1 ? input.days - day + 1 : daysPerDestination;
    const stay = pickStay(destination.id);
    const destinationExperiences = experiences.filter(experience => experience.destination_id === destination.id);
    for (let offset = 0; offset < span && day <= input.days; offset++, day++) {
      const items = [{ type: 'destination', id: destination.id, label: `Explore ${destination.name}`, cost: 0 }];
      const experience = destinationExperiences[offset % Math.max(destinationExperiences.length, 1)];
      if (experience) {
        const cost = experience.price_per_person * input.travellers;
        items.push({ type: 'experience', id: experience.id, label: experience.title, cost });
        estimatedCost += cost;
      }
      if (stay) {
        const cost = stay.price_per_night * nightlyRooms;
        items.push({ type: 'homestay', id: stay.id, label: `Stay: ${stay.title}`, cost });
        estimatedCost += cost;
      }
      itinerary.push({ day, destination: destination.name, lat: Number(destination.lat), lng: Number(destination.lng), items });
    }
  });
  const notes = [
    'Costs are estimates from listed prices only (stay rooms assume 4 guests each). Availability is not checked; request bookings to confirm.',
    'Travel times between destinations are not calculated. Check road conditions locally.',
  ];
  if (input.budget && estimatedCost > input.budget) {
    notes.unshift(`Estimated ${estimatedCost.toLocaleString('en-IN')} exceeds your budget of ${input.budget.toLocaleString('en-IN')}. Try the budget style or fewer days.`);
  }
  return {
    days: itinerary,
    estimated_cost: estimatedCost,
    within_budget: input.budget ? estimatedCost <= input.budget : null,
    notes,
    destinations: destinations.map(destination => ({
      id: destination.id,
      slug: destination.slug,
      name: destination.name,
      lat: Number(destination.lat),
      lng: Number(destination.lng),
    })),
  };
}

export async function staticDemoApi(path: string, options: RequestOptions, createError: ApiErrorFactory): Promise<unknown> {
  const method = options.method ?? (options.body || options.form ? 'POST' : 'GET');
  const url = new URL(path, 'https://localloop-static.invalid');
  const pathname = decodeURIComponent(url.pathname);
  const params = url.searchParams;

  if (method === 'POST' && pathname === '/planner') {
    return buildPlanner(options.body, createError);
  }
  if (method === 'POST' && pathname === '/auth/logout') return { ok: true };
  if (method !== 'GET') {
    return failure(createError, 405, 'This read-only demo does not save changes. Accounts, bookings, uploads and submissions are disabled.');
  }

  if (pathname === '/auth/me') return { user: null };
  if (pathname === '/destinations') {
    let items = [...demo.destinations.items];
    const hidden = params.get('hidden');
    const search = lower(params.get('search'));
    if (hidden !== null) items = items.filter(item => item.is_hidden_gem === (hidden === 'true'));
    if (params.has('category')) items = items.filter(item => item.category === params.get('category'));
    if (params.has('district')) items = items.filter(item => item.district === params.get('district'));
    if (search) items = items.filter(item => includes(item, ['name', 'district', 'tagline'], search));
    if (params.get('sort') === 'name') items.sort((a, b) => a.name.localeCompare(b.name));
    else items.sort((a, b) => b.popularity - a.popularity || a.name.localeCompare(b.name));
    return { items };
  }
  if (pathname.startsWith('/destinations/')) {
    const destination = demo.destinationDetails[ pathname.slice('/destinations/'.length) as keyof typeof demo.destinationDetails ];
    if (destination) return destination;
    return failure(createError, 404, 'Destination not found.');
  }
  if (pathname === '/homestays') {
    let items = [...demo.homestays.items];
    const search = lower(params.get('search'));
    if (params.has('destination')) items = items.filter(item => item.destination_slug === params.get('destination'));
    if (params.has('minPrice')) items = items.filter(item => item.price_per_night >= Number(params.get('minPrice')));
    if (params.has('maxPrice')) items = items.filter(item => item.price_per_night <= Number(params.get('maxPrice')));
    if (params.has('guests')) items = items.filter(item => item.max_guests >= Number(params.get('guests')));
    if (search) items = items.filter(item => includes(item, ['title', 'destination_name', 'district'], search));
    const sort = params.get('sort') ?? 'price_asc';
    if (sort === 'rating') items.sort((a, b) => Number(b.avg_rating ?? 0) - Number(a.avg_rating ?? 0));
    else if (sort === 'price_desc') items.sort((a, b) => b.price_per_night - a.price_per_night);
    else items.sort((a, b) => a.price_per_night - b.price_per_night);
    return { items };
  }
  if (pathname.startsWith('/homestays/')) {
    const detail = demo.homestayDetails[pathname.slice('/homestays/'.length) as keyof typeof demo.homestayDetails];
    if (detail) return detail;
    return failure(createError, 404, 'Homestay not found.');
  }
  if (pathname === '/guides') {
    let items = [...demo.guides.items];
    const search = lower(params.get('search'));
    if (params.has('destination')) items = items.filter(item => item.destination_slug === params.get('destination'));
    if (params.has('language')) items = items.filter(item => item.languages.includes(params.get('language')!));
    if (search) items = items.filter(item => includes(item, ['display_name', 'destination_name'], search));
    if (params.has('date')) items = items.filter(item => {
      const detail = demo.guideDetails[item.id as keyof typeof demo.guideDetails];
      return detail.available_days.includes(params.get('date')!);
    });
    items.sort((a, b) => b.years_experience - a.years_experience);
    return { items };
  }
  if (pathname.startsWith('/guides/')) {
    const detail = demo.guideDetails[pathname.slice('/guides/'.length) as keyof typeof demo.guideDetails];
    if (detail) return detail;
    return failure(createError, 404, 'Guide not found.');
  }
  if (pathname === '/experiences') {
    let items = [...demo.experiences.items];
    const search = lower(params.get('search'));
    if (params.has('destination')) items = items.filter(item => item.destination_slug === params.get('destination'));
    if (params.has('category')) items = items.filter(item => item.category === params.get('category'));
    if (search) items = items.filter(item => includes(item, ['title', 'destination_name'], search));
    items.sort((a, b) => a.price_per_person - b.price_per_person);
    return { items };
  }
  if (pathname.startsWith('/experiences/')) {
    const detail = demo.experienceDetails[pathname.slice('/experiences/'.length) as keyof typeof demo.experienceDetails];
    if (detail) return detail;
    return failure(createError, 404, 'Experience not found.');
  }
  if (pathname === '/businesses') {
    let items = [...demo.businesses.items];
    if (params.has('category')) items = items.filter(item => item.category === params.get('category'));
    if (params.has('destination')) items = items.filter(item => item.destination_name === demo.destinations.items.find(destination => destination.slug === params.get('destination'))?.name);
    items.sort((a, b) => a.name.localeCompare(b.name));
    return { items };
  }
  if (pathname.startsWith('/businesses/')) {
    const detail = demo.businessDetails[pathname.slice('/businesses/'.length) as keyof typeof demo.businessDetails];
    if (detail) return detail;
    return failure(createError, 404, 'Business not found.');
  }
  if (pathname === '/submissions/approved') return demo.approvedSubmissions;
  if (pathname === '/map') return demo.map;
  if (pathname === '/impact') return demo.impact;
  return failure(createError, 404, 'This page is not available in the read-only demo.');
}
