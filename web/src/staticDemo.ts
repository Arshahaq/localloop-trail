import demo from './static-demo.json';

type RequestOptions = { method?: string; body?: unknown; form?: FormData };
type Item = Record<string, unknown>;
type ApiErrorFactory = (status: number, message: string) => Error;
type LocalUser = { id: string; email: string; full_name: string; role: 'tourist' | 'business_owner'; phone: string | null };
type LocalAccount = {
  user: LocalUser;
  salt: string;
  passwordHash: string;
  businesses: Item[];
  wishlist: Item[];
  tripPlans: Item[];
  submissions: Item[];
  resetTokenHash?: string;
  resetTokenExpires?: number;
};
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
const accountsKey = 'localloop.accounts.v1';
const sessionKey = 'localloop.session.v1';

function isLocalAccount(value: unknown): value is LocalAccount {
  if (!value || typeof value !== 'object') return false;
  const account = value as Record<string, unknown>;
  if (!account.user || typeof account.user !== 'object') return false;
  const user = account.user as Record<string, unknown>;
  return typeof user.id === 'string' &&
    typeof user.email === 'string' &&
    typeof user.full_name === 'string' &&
    (user.role === 'tourist' || user.role === 'business_owner') &&
    typeof account.salt === 'string' &&
    typeof account.passwordHash === 'string' &&
    Array.isArray(account.businesses) &&
    Array.isArray(account.wishlist) &&
    Array.isArray(account.tripPlans) &&
    Array.isArray(account.submissions) &&
    (account.resetTokenHash === undefined || typeof account.resetTokenHash === 'string') &&
    (account.resetTokenExpires === undefined || typeof account.resetTokenExpires === 'number');
}

function readAccounts(createError: ApiErrorFactory): LocalAccount[] {
  const stored = localStorage.getItem(accountsKey);
  if (stored === null) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    return failure(createError, 500, 'Saved account data could not be read. Clear this site’s stored data and try again.');
  }
  if (!Array.isArray(parsed) || !parsed.every(isLocalAccount)) {
    return failure(createError, 500, 'Saved account data is invalid. Clear this site’s stored data and try again.');
  }
  return parsed;
}

function writeAccounts(accounts: LocalAccount[], createError: ApiErrorFactory) {
  try {
    localStorage.setItem(accountsKey, JSON.stringify(accounts));
  } catch {
    return failure(createError, 500, 'Could not save account data in this browser.');
  }
}

function currentAccount(accounts: LocalAccount[]): LocalAccount | undefined {
  const id = localStorage.getItem(sessionKey);
  const account = accounts.find(item => item.user.id === id);
  if (id && !account) localStorage.removeItem(sessionKey);
  return account;
}

function requireAccount(accounts: LocalAccount[], createError: ApiErrorFactory): LocalAccount {
  const account = currentAccount(accounts);
  if (!account) return failure(createError, 401, 'Log in to continue.');
  return account;
}

function requestBody(value: unknown, createError: ApiErrorFactory): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return failure(createError, 400, 'Enter the required information.');
  }
  return value as Record<string, unknown>;
}

function randomHex(bytes: number): string {
  const value = crypto.getRandomValues(new Uint8Array(bytes));
  return [...value].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

function fromHex(value: string): Uint8Array {
  return new Uint8Array(value.match(/.{2}/g)?.map(byte => Number.parseInt(byte, 16)) ?? []);
}

async function passwordHash(password: string, salt: string, createError: ApiErrorFactory): Promise<string> {
  if (!crypto.subtle) return failure(createError, 503, 'Secure password storage is unavailable in this browser.');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const saltBytes = fromHex(salt);
  const saltBuffer = new ArrayBuffer(saltBytes.byteLength);
  new Uint8Array(saltBuffer).set(saltBytes);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBuffer, iterations: 120000, hash: 'SHA-256' },
    key,
    256,
  );
  return [...new Uint8Array(bits)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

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
  if (method === 'POST' && pathname === '/auth/register') {
    const body = requestBody(options.body, createError);
    const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const role = body.role ?? 'tourist';
    if (fullName.length < 2 || fullName.length > 100) return failure(createError, 400, 'Enter a name between 2 and 100 characters.');
    if (!/^\S+@\S+\.\S+$/.test(email)) return failure(createError, 400, 'Enter a valid email address.');
    if (password.length < 8 || password.length > 100 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      return failure(createError, 400, 'Use 8–100 characters and include a letter and a number.');
    }
    if (role !== 'tourist' && role !== 'business_owner') return failure(createError, 400, 'Choose a valid account type.');
    const accounts = readAccounts(createError);
    if (accounts.some(account => account.user.email === email)) return failure(createError, 409, 'An account with this email already exists.');
    const salt = randomHex(16);
    const user: LocalUser = { id: crypto.randomUUID(), email, full_name: fullName, role, phone: null };
    const account: LocalAccount = {
      user,
      salt,
      passwordHash: await passwordHash(password, salt, createError),
      businesses: [],
      wishlist: [],
      tripPlans: [],
      submissions: [],
    };
    accounts.push(account);
    writeAccounts(accounts, createError);
    localStorage.setItem(sessionKey, user.id);
    return { user };
  }
  if (method === 'POST' && pathname === '/auth/login') {
    const body = requestBody(options.body, createError);
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const account = readAccounts(createError).find(item => item.user.email === email);
    if (!account || !password || await passwordHash(password, account.salt, createError) !== account.passwordHash) {
      return failure(createError, 401, 'Incorrect email or password.');
    }
    localStorage.setItem(sessionKey, account.user.id);
    return { user: account.user };
  }
  if (method === 'POST' && pathname === '/auth/logout') {
    localStorage.removeItem(sessionKey);
    return { ok: true };
  }
  if (method === 'GET' && pathname === '/auth/me') {
    return { user: currentAccount(readAccounts(createError))?.user ?? null };
  }
  if (method === 'PATCH' && pathname === '/me') {
    const accounts = readAccounts(createError);
    const account = requireAccount(accounts, createError);
    const body = requestBody(options.body, createError);
    const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    if (fullName.length < 2 || fullName.length > 100) return failure(createError, 400, 'Enter a name between 2 and 100 characters.');
    if (phone && !/^[0-9+\-\s]{7,20}$/.test(phone)) return failure(createError, 400, 'Enter a valid phone number.');
    account.user = { ...account.user, full_name: fullName, phone: phone || null };
    writeAccounts(accounts, createError);
    return { user: account.user };
  }
  if (method === 'POST' && pathname === '/auth/forgot') {
    const body = requestBody(options.body, createError);
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!/^\S+@\S+\.\S+$/.test(email)) return failure(createError, 400, 'Enter a valid email address.');
    const accounts = readAccounts(createError);
    const account = accounts.find(item => item.user.email === email);
    if (!account) return { message: 'If that account exists in this browser, a recovery code can be generated.' };
    const recoveryCode = randomHex(16);
    account.resetTokenHash = await passwordHash(recoveryCode, account.salt, createError);
    account.resetTokenExpires = Date.now() + 15 * 60 * 1000;
    writeAccounts(accounts, createError);
    return { message: 'Use this recovery code within 15 minutes.', recoveryCode };
  }
  if (method === 'POST' && pathname === '/auth/reset') {
    const body = requestBody(options.body, createError);
    const token = typeof body.token === 'string' ? body.token : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (password.length < 8 || password.length > 100 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      return failure(createError, 400, 'Use 8–100 characters and include a letter and a number.');
    }
    const accounts = readAccounts(createError);
    let account: LocalAccount | undefined;
    if (token) {
      for (const candidate of accounts) {
        if (candidate.resetTokenHash && candidate.resetTokenExpires && candidate.resetTokenExpires > Date.now() &&
            await passwordHash(token, candidate.salt, createError) === candidate.resetTokenHash) {
          account = candidate;
          break;
        }
      }
    }
    if (!account) {
      return failure(createError, 400, 'That recovery code is invalid or has expired.');
    }
    account.salt = randomHex(16);
    account.passwordHash = await passwordHash(password, account.salt, createError);
    delete account.resetTokenHash;
    delete account.resetTokenExpires;
    writeAccounts(accounts, createError);
    return { ok: true };
  }
  if (method === 'POST' && pathname === '/submissions') {
    const accounts = readAccounts(createError);
    const account = requireAccount(accounts, createError);
    const body = requestBody(options.body, createError);
    const kinds = ['hidden_gem', 'experience', 'cultural_event', 'recommendation'];
    const kind = body.kind;
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const district = typeof body.district === 'string' ? body.district.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    if (!kinds.includes(String(kind))) return failure(createError, 400, 'Choose a valid suggestion type.');
    if (title.length < 3 || title.length > 120) return failure(createError, 400, 'Enter a title between 3 and 120 characters.');
    if (district.length < 2 || district.length > 80) return failure(createError, 400, 'Enter a valid district.');
    if (description.length < 20 || description.length > 2000) return failure(createError, 400, 'Describe the place in 20–2,000 characters.');
    account.submissions.unshift({
      id: crypto.randomUUID(),
      kind,
      title,
      district,
      description,
      best_season: typeof body.best_season === 'string' ? body.best_season : '',
      responsible_note: typeof body.responsible_note === 'string' ? body.responsible_note : '',
      status: 'saved',
      created_at: new Date().toISOString(),
    });
    writeAccounts(accounts, createError);
    return { message: 'Your suggestion was saved in this browser and is not shared or published.' };
  }
  if (method === 'POST' && pathname === '/trip-plans') {
    const accounts = readAccounts(createError);
    const account = requireAccount(accounts, createError);
    const body = requestBody(options.body, createError);
    if (typeof body.title !== 'string' || !Array.isArray(body.items)) {
      return failure(createError, 400, 'Enter a valid itinerary to save.');
    }
    const items = body.items.map(item => requestBody(item, createError)).map(item => ({
      day_number: Number(item.day),
      label: String(item.label ?? ''),
      estimated_cost: Number(item.cost ?? 0),
    }));
    const plan: Item = {
      id: crypto.randomUUID(),
      title: body.title,
      travellers: Number(body.travellers),
      estimated_cost: Number(body.estimated_cost),
      items,
    };
    account.tripPlans.unshift(plan);
    writeAccounts(accounts, createError);
    return { id: plan.id };
  }
  if (method === 'POST' && pathname === '/wishlist') {
    const accounts = readAccounts(createError);
    const account = requireAccount(accounts, createError);
    const body = requestBody(options.body, createError);
    const type = body.item_type;
    const id = typeof body.item_id === 'string' ? body.item_id : '';
    if (!['destination', 'homestay', 'experience', 'guide'].includes(String(type)) || !id) {
      return failure(createError, 400, 'Choose a valid place to save.');
    }
    const items: { id: string; name?: string; title?: string; display_name?: string }[] = type === 'destination' ? demo.destinations.items
      : type === 'homestay' ? demo.homestays.items
      : type === 'experience' ? demo.experiences.items
      : demo.guides.items;
    const savedItem = items.find(item => item.id === id);
    const name = String(savedItem?.name ?? savedItem?.title ?? savedItem?.display_name ?? '');
    if (!savedItem) return failure(createError, 404, 'Place not found.');
    if (!account.wishlist.some(item => item.item_type === type && item.item_id === id)) {
      account.wishlist.push({ item_type: type, item_id: id, label: name });
      writeAccounts(accounts, createError);
    }
    return { ok: true };
  }
  if (method === 'DELETE' && pathname === '/wishlist') {
    const accounts = readAccounts(createError);
    const account = requireAccount(accounts, createError);
    const body = requestBody(options.body, createError);
    account.wishlist = account.wishlist.filter(item => item.item_type !== body.item_type || item.item_id !== body.item_id);
    writeAccounts(accounts, createError);
    return { ok: true };
  }
  if (method === 'DELETE' && pathname.startsWith('/trip-plans/')) {
    const accounts = readAccounts(createError);
    const account = requireAccount(accounts, createError);
    const id = pathname.slice('/trip-plans/'.length);
    const originalLength = account.tripPlans.length;
    account.tripPlans = account.tripPlans.filter(item => item.id !== id);
    if (account.tripPlans.length === originalLength) return failure(createError, 404, 'Trip plan not found.');
    writeAccounts(accounts, createError);
    return { ok: true };
  }
  if (method === 'POST' && pathname === '/business/businesses') {
    const accounts = readAccounts(createError);
    const account = requireAccount(accounts, createError);
    if (account.user.role !== 'business_owner') return failure(createError, 403, 'Create a local partner account to register a business.');
    const body = requestBody(options.body, createError);
    const destinationId = typeof body.destination_id === 'string' ? body.destination_id : '';
    const destination = demo.destinations.items.find(item => item.id === destinationId);
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const category = body.category;
    const phone = typeof body.contact_phone === 'string' ? body.contact_phone.trim() : '';
    const email = typeof body.contact_email === 'string' ? body.contact_email.trim().toLowerCase() : '';
    const address = typeof body.address === 'string' ? body.address.trim() : '';
    const categories = ['food', 'handicrafts', 'art_culture', 'local_shopping', 'traditional_activities', 'tourism_services'];
    if (!destination) return failure(createError, 400, 'Choose a valid destination.');
    if (name.length < 3 || name.length > 120) return failure(createError, 400, 'Enter a business name between 3 and 120 characters.');
    if (!categories.includes(String(category))) return failure(createError, 400, 'Choose a valid business category.');
    if (description.length < 20 || description.length > 2000) return failure(createError, 400, 'Describe your business in 20–2,000 characters.');
    if (email && !/^\S+@\S+\.\S+$/.test(email)) return failure(createError, 400, 'Enter a valid email address.');
    if (phone && !/^[0-9+\-\s]{7,20}$/.test(phone)) return failure(createError, 400, 'Enter a valid phone number.');
    const business: Item = {
      id: crypto.randomUUID(),
      name,
      category,
      destination_id: destination.id,
      destination_name: destination.name,
      description,
      contact_phone: phone,
      contact_email: email,
      address,
      verification: 'unverified',
      status: 'saved',
    };
    account.businesses.push(business);
    writeAccounts(accounts, createError);
    return { business };
  }
  if (method === 'GET' && pathname === '/business/listings') {
    const account = requireAccount(readAccounts(createError), createError);
    if (account.user.role !== 'business_owner') return failure(createError, 403, 'This page is for local partners.');
    return { businesses: account.businesses, homestays: [], guides: [], experiences: [] };
  }
  if (method === 'GET' && pathname === '/business/analytics') {
    const account = requireAccount(readAccounts(createError), createError);
    if (account.user.role !== 'business_owner') return failure(createError, 403, 'This page is for local partners.');
    return { pending: 0, active: 0, completed: 0, total: 0, declined: 0, completed_value: 0, by_month: [] };
  }
  if (method === 'GET' && ['/bookings', '/wishlist', '/trip-plans', '/reviews/mine', '/submissions/mine', '/business/calendar', '/business/reviews'].includes(pathname)) {
    const account = requireAccount(readAccounts(createError), createError);
    if (pathname === '/wishlist') return { items: account.wishlist };
    if (pathname === '/trip-plans') return { items: account.tripPlans };
    if (pathname === '/submissions/mine') return { items: account.submissions };
    return { items: [] };
  }
  if (method === 'GET' && pathname === '/notifications') {
    requireAccount(readAccounts(createError), createError);
    return { items: [], unread: 0 };
  }
  if (method !== 'GET') {
    return failure(createError, 405, 'This action is not available right now.');
  }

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
  return failure(createError, 404, 'This page is unavailable.');
}
