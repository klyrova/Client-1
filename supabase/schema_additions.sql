-- =====================================================================
-- Arthaprakriya Advisors LLP: Missing Columns & Public View Updates
-- Safe to run multiple times in Supabase SQL Editor > New query > Run.
-- Only adds what the codebase writes/reads beyond arthaprakriya_supabase_setup.sql.
-- Never drops tables/columns, never deletes data, never exposes fees publicly.
-- =====================================================================
begin;

-- 1. public.colleges (extra detail, placement, and hostel fields written by Admin College Editor)
alter table public.colleges add column if not exists short_name        text;
alter table public.colleges add column if not exists established_year  int;
alter table public.colleges add column if not exists landmark          text;
alter table public.colleges add column if not exists phone             text;
alter table public.colleges add column if not exists website           text;
alter table public.colleges add column if not exists median_package    text;
alter table public.colleges add column if not exists highest_package   text;
alter table public.colleges add column if not exists top_recruiters    text;
alter table public.colleges add column if not exists hostel_fee_text   text;
alter table public.colleges add column if not exists hostel_details    text;
alter table public.colleges add column if not exists hostel_facilities text;

-- 2. public.college_images (kind & caption written on image upload)
alter table public.college_images add column if not exists kind    text not null default 'gallery'
  check (kind in ('logo', 'cover', 'gallery'));
alter table public.college_images add column if not exists caption text;

-- 3. public.courses (short_name written by Admin Courses page)
alter table public.courses add column if not exists short_name text;

-- 4. public.states & public.cities (slug written by Admin Content page)
alter table public.states add column if not exists slug text;
alter table public.cities add column if not exists slug text;

-- 5. public.announcements (sort_order written by Admin Content page)
alter table public.announcements add column if not exists sort_order int;

-- 6. Public views (new non-sensitive columns appended strictly at the END; no fees or private data)
create or replace view public.public_colleges as
  select c.id, c.name, c.slug, c.type, c.accreditation, c.logo_path, c.cover_path,
         c.show_in_strip, ci.id as city_id, ci.name as city, s.id as state_id, s.name as state,
         c.short_name, c.established_year
  from public.colleges c
  join public.cities ci on ci.id = c.city_id
  join public.states s on s.id = ci.state_id
  where c.status = 'published';

create or replace view public.public_college_courses as
  select cc.college_id, k.id as course_id, k.name as course, k.slug as course_slug, k.stream_id,
         k.short_name as course_short_name
  from public.college_courses cc
  join public.colleges c on c.id = cc.college_id and c.status = 'published'
  join public.courses k on k.id = cc.course_id and not k.is_archived;

revoke all on public.public_colleges, public.public_college_courses from anon, authenticated;
grant select on public.public_colleges, public.public_college_courses to anon, authenticated;

commit;

notify pgrst, 'reload schema';
