-- LocalLoop schema. PostgreSQL 16.
-- Authorization is enforced in the API layer (see docs/ARCHITECTURE.md); the
-- database enforces integrity: FKs, checks, no-overlap, status transitions.
create extension if not exists btree_gist;
create extension if not exists pgcrypto;

create type user_role as enum ('tourist', 'business_owner', 'admin');
create type listing_status as enum ('draft', 'pending', 'published', 'rejected');
create type booking_type as enum ('homestay', 'guide', 'experience');
create type booking_status as enum ('pending', 'accepted', 'rejected', 'confirmed', 'cancelled', 'completed');
create type submission_status as enum ('pending', 'approved', 'rejected');
create type submission_kind as enum ('hidden_gem', 'experience', 'cultural_event', 'recommendation');
create type verification_status as enum ('unsubmitted', 'pending', 'verified', 'rejected');
create type business_category as enum ('food', 'handicrafts', 'art_culture', 'local_shopping', 'traditional_activities', 'tourism_services');

create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- 1. profiles (identity + credentials; password stored only as bcrypt hash)
create table profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  password_hash text not null,
  full_name text not null check (char_length(full_name) between 2 and 100),
  phone text check (phone is null or phone ~ '^[0-9+\-\s]{7,20}$'),
  avatar_url text,
  role user_role not null default 'tourist',
  is_active boolean not null default true,
  reset_token_hash text,
  reset_token_expires timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. destinations
create table destinations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  district text not null,
  category text not null check (category in ('heritage','nature','coast','wildlife','culture','adventure','spiritual')),
  tagline text not null,
  description text not null,
  best_season text not null,
  responsible_note text,
  lat numeric(9,6) not null check (lat between -90 and 90),
  lng numeric(9,6) not null check (lng between -180 and 180),
  coordinates_note text not null default 'Approximate town centre',
  popularity int not null default 0,
  is_hidden_gem boolean not null default false,
  status listing_status not null default 'published',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index destinations_status_idx on destinations(status, category, district);

-- 3. destination_images
create table destination_images (
  id uuid primary key default gen_random_uuid(),
  destination_id uuid not null references destinations(id) on delete cascade,
  url text not null,
  alt text not null,
  credit text,
  sort_order int not null default 0
);
create index destination_images_dest_idx on destination_images(destination_id, sort_order);

-- 4. homestays
create table homestays (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  destination_id uuid not null references destinations(id),
  title text not null,
  description text not null,
  price_per_night int not null check (price_per_night > 0),
  max_guests int not null check (max_guests between 1 and 30),
  bedrooms int not null default 1 check (bedrooms >= 0),
  image_url text,
  image_alt text,
  lat numeric(9,6), lng numeric(9,6),
  status listing_status not null default 'pending',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index homestays_dest_idx on homestays(destination_id, status);
create index homestays_owner_idx on homestays(owner_id);

-- 5. homestay_amenities
create table homestay_amenities (
  homestay_id uuid not null references homestays(id) on delete cascade,
  amenity text not null check (char_length(amenity) between 2 and 60),
  primary key (homestay_id, amenity)
);

-- 6. guides
create table guides (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  destination_id uuid not null references destinations(id),
  display_name text not null,
  bio text not null,
  languages text[] not null check (cardinality(languages) > 0),
  specializations text[] not null default '{}',
  years_experience int not null default 0 check (years_experience between 0 and 60),
  price_per_day int not null check (price_per_day > 0),
  avatar_url text,
  status listing_status not null default 'pending',
  verification verification_status not null default 'unsubmitted',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index guides_dest_idx on guides(destination_id, status);

-- 7. guide_availability (a row = an available day)
create table guide_availability (
  guide_id uuid not null references guides(id) on delete cascade,
  day date not null,
  primary key (guide_id, day)
);

-- 8. experiences
create table experiences (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  destination_id uuid not null references destinations(id),
  provider_name text not null,
  title text not null,
  description text not null,
  category text not null check (category in ('plantation','cooking','pottery','village_walk','food','craft','performing_arts','nature_walk')),
  price_per_person int not null check (price_per_person >= 0),
  duration_hours numeric(4,1) not null check (duration_hours > 0),
  capacity int not null check (capacity > 0),
  image_url text,
  image_alt text,
  available_days int[] not null default '{0,1,2,3,4,5,6}',  -- 0 = Sunday
  status listing_status not null default 'pending',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index experiences_dest_idx on experiences(destination_id, status);

-- 9. local_businesses
create table local_businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  destination_id uuid not null references destinations(id),
  name text not null,
  category business_category not null,
  description text not null,
  contact_phone text,
  contact_email text,
  address text,
  verification verification_status not null default 'unsubmitted',
  status listing_status not null default 'pending',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index businesses_owner_idx on local_businesses(owner_id);

-- 10. business_images
create table business_images (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references local_businesses(id) on delete cascade,
  url text not null,
  alt text not null,
  sort_order int not null default 0
);

-- 11. bookings (one table, exactly one target)
create table bookings (
  id uuid primary key default gen_random_uuid(),
  type booking_type not null,
  tourist_id uuid not null references profiles(id) on delete cascade,
  provider_id uuid not null references profiles(id),
  homestay_id uuid references homestays(id),
  guide_id uuid references guides(id),
  experience_id uuid references experiences(id),
  start_date date not null,
  end_date date not null,
  guests int not null check (guests between 1 and 30),
  note text check (note is null or char_length(note) <= 500),
  total_estimate int not null check (total_estimate >= 0),
  status booking_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date),
  check (type <> 'homestay' or end_date > start_date),
  check (
    (type = 'homestay' and homestay_id is not null and guide_id is null and experience_id is null) or
    (type = 'guide' and guide_id is not null and homestay_id is null and experience_id is null) or
    (type = 'experience' and experience_id is not null and homestay_id is null and guide_id is null)
  ),
  -- two homestay stays holding the same dates can never both be accepted/confirmed
  constraint no_overlapping_homestay_holds exclude using gist (
    homestay_id with =,
    daterange(start_date, end_date, '[)') with &&
  ) where (type = 'homestay' and status in ('accepted','confirmed'))
);
create index bookings_tourist_idx on bookings(tourist_id, status);
create index bookings_provider_idx on bookings(provider_id, status);

-- 20. booking_status_history
create table booking_status_history (
  id bigint generated always as identity primary key,
  booking_id uuid not null references bookings(id) on delete cascade,
  from_status booking_status,
  to_status booking_status not null,
  changed_by uuid references profiles(id),
  changed_at timestamptz not null default now()
);

-- Only these transitions are legal.
create or replace function enforce_booking_transition() returns trigger language plpgsql as $$
begin
  if new.status = old.status then return new; end if;
  if not (
    (old.status = 'pending'   and new.status in ('accepted','rejected','cancelled')) or
    (old.status = 'accepted'  and new.status in ('confirmed','cancelled')) or
    (old.status = 'confirmed' and new.status in ('completed','cancelled'))
  ) then
    raise exception 'Illegal booking transition % -> %', old.status, new.status using errcode = '23514';
  end if;
  if new.status = 'completed' and new.end_date > current_date then
    raise exception 'Booking cannot be completed before its end date' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger bookings_transition before update of status on bookings
  for each row execute function enforce_booking_transition();
create trigger bookings_touch before update on bookings
  for each row execute function touch_updated_at();

-- 12. reviews (only for completed bookings, one per booking)
create table reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references bookings(id) on delete cascade,
  author_id uuid not null references profiles(id) on delete cascade,
  homestay_id uuid references homestays(id),
  guide_id uuid references guides(id),
  experience_id uuid references experiences(id),
  rating int not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 10 and 1500),
  status submission_status not null default 'pending',
  created_at timestamptz not null default now()
);
create index reviews_homestay_idx on reviews(homestay_id, status);
create index reviews_guide_idx on reviews(guide_id, status);
create index reviews_experience_idx on reviews(experience_id, status);

create or replace function enforce_review_eligibility() returns trigger language plpgsql as $$
declare b bookings%rowtype;
begin
  select * into b from bookings where id = new.booking_id;
  if b.status <> 'completed' then
    raise exception 'Only completed bookings can be reviewed' using errcode = '23514';
  end if;
  if b.tourist_id <> new.author_id then
    raise exception 'Only the booking owner can review it' using errcode = '23514';
  end if;
  new.homestay_id := b.homestay_id; new.guide_id := b.guide_id; new.experience_id := b.experience_id;
  return new;
end $$;
create trigger reviews_eligibility before insert on reviews
  for each row execute function enforce_review_eligibility();

-- 13/14. wishlists
create table wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table wishlist_items (
  wishlist_id uuid not null references wishlists(id) on delete cascade,
  item_type text not null check (item_type in ('destination','homestay','experience','guide')),
  item_id uuid not null,
  added_at timestamptz not null default now(),
  primary key (wishlist_id, item_type, item_id)
);

-- 15/16. trip plans
create table trip_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  destination_id uuid references destinations(id),
  days int not null check (days between 1 and 14),
  travellers int not null check (travellers between 1 and 30),
  budget int check (budget is null or budget > 0),
  interests text[] not null default '{}',
  travel_style text,
  estimated_cost int,
  created_at timestamptz not null default now()
);
create table trip_plan_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references trip_plans(id) on delete cascade,
  day_number int not null check (day_number >= 1),
  position int not null default 0,
  item_type text not null check (item_type in ('destination','experience','homestay','guide')),
  item_id uuid not null,
  label text not null,
  estimated_cost int not null default 0
);
create index trip_plan_items_idx on trip_plan_items(plan_id, day_number, position);

-- 17. community_submissions (always moderated before public)
create table community_submissions (
  id uuid primary key default gen_random_uuid(),
  submitter_id uuid not null references profiles(id) on delete cascade,
  kind submission_kind not null,
  title text not null check (char_length(title) between 3 and 120),
  district text not null,
  description text not null check (char_length(description) between 20 and 2000),
  best_season text,
  responsible_note text,
  lat numeric(9,6), lng numeric(9,6),
  image_url text,
  status submission_status not null default 'pending',
  moderator_id uuid references profiles(id),
  moderator_note text,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index submissions_status_idx on community_submissions(status, kind);

-- 18. notifications
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on notifications(user_id, read_at, created_at desc);

-- 19. business_verifications
create table business_verifications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  business_id uuid references local_businesses(id) on delete cascade,
  guide_id uuid references guides(id) on delete cascade,
  document_note text not null check (char_length(document_note) between 5 and 500),
  status verification_status not null default 'pending',
  reviewed_by uuid references profiles(id),
  review_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  check ((business_id is not null)::int + (guide_id is not null)::int = 1)
);

create trigger profiles_touch before update on profiles for each row execute function touch_updated_at();
create trigger destinations_touch before update on destinations for each row execute function touch_updated_at();
create trigger homestays_touch before update on homestays for each row execute function touch_updated_at();
create trigger guides_touch before update on guides for each row execute function touch_updated_at();
create trigger experiences_touch before update on experiences for each row execute function touch_updated_at();
create trigger businesses_touch before update on local_businesses for each row execute function touch_updated_at();
