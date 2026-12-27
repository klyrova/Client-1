import { STORAGE_BUCKETS, type GenericRow } from './database.types';
import { resolveBucketImageUrl } from './media';
import { supabase } from './supabase';

export interface AnnouncementItem {
  id: string;
  text: string;
  href: string | null;
}

export interface StreamItem {
  id: string;
  name: string;
  slug: string;
}

export interface TopCollegeRow {
  rank: number;
  collegeId: string;
  name: string;
  slug: string;
  city: string;
  state: string;
  logoUrl: string | null;
  accreditation: string;
  establishedYear: string;
  annualFee: string;
  medianPackage: string;
  entranceExams: string;
  courses: string;
  courseNames: string[];
  courseCount: number;
}

export interface FeaturedStateItem {
  id: string;
  name: string;
  slug: string;
  collegeCount: number;
}

export interface CounsellorItem {
  id: string;
  name: string;
  designation: string;
  state: string;
  workPhone: string | null;
  photoUrl: string | null;
}

export interface StripCollegeItem {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
}

export interface HomePageData {
  configured: boolean;
  announcements: AnnouncementItem[];
  streams: StreamItem[];
  rankRows: GenericRow[];
  collegesById: Record<string, GenericRow>;
  collegesBySlug: Record<string, GenericRow>;
  coursesByCollegeId: Record<string, string[]>;
  states: FeaturedStateItem[];
  counsellors: CounsellorItem[];
  stripColleges: StripCollegeItem[];
  errors: string[];
}

function asString(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function asDisplayText(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map(asString).filter(Boolean).join(', ');
  }
  return asString(value);
}

function asDisplayAmount(value: unknown): string {
  const text = asDisplayText(value);
  if (!text) return '';

  const numericText = text.replace(/,/g, '').trim();
  if (/^\d+(?:\.\d+)?$/.test(numericText)) {
    const amount = Number(numericText);
    if (Number.isFinite(amount)) {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      }).format(amount);
    }
  }
  return text;
}

function isRowActive(row: GenericRow): boolean {
  if (row.is_archived === true) return false;
  if (typeof row.is_active === 'boolean') return row.is_active;
  if (typeof row.active === 'boolean') return row.active;
  return true;
}

function orderValue(row: GenericRow): number {
  return (
    asNumber(row.sort_order) ??
    asNumber(row.display_order) ??
    asNumber(row.position) ??
    Number.MAX_SAFE_INTEGER
  );
}

/**
 * Joins `public_college_ranks` (filtered by stream and ordered by `our_pick_order`)
 * with `public_colleges` and `public_college_courses` in client code.
 */
export function buildTopTenForStream(
  stream: StreamItem | null,
  rankRows: GenericRow[],
  collegesById: Record<string, GenericRow>,
  collegesBySlug: Record<string, GenericRow>,
  coursesByCollegeId: Record<string, string[]>,
): TopCollegeRow[] {
  if (!stream) return [];

  const streamId = stream.id.toLowerCase();
  const streamSlug = stream.slug.toLowerCase();
  const streamName = stream.name.toLowerCase();

  const matchingByCollege = new Map<string, TopCollegeRow>();

  rankRows
    .map((row) => {
      const pickOrder = asNumber(row.our_pick_order);
      if (pickOrder === null) return null;

      const collegeIdRaw = asString(row.college_id);
      const collegeSlugRaw = asString(row.college_slug ?? row.slug);
      const college =
        (collegeIdRaw ? collegesById[collegeIdRaw] : undefined) ??
        (collegeSlugRaw ? collegesBySlug[collegeSlugRaw] : undefined);

      // Only include colleges present in the public_colleges view
      if (!college) return null;

      const rowStreamId = asString(row.stream_id).toLowerCase();
      const rowStreamSlug = asString(row.stream_slug).toLowerCase();
      const rowStreamName = asString(row.stream_name ?? row.stream).toLowerCase();
      const collegeStreamId = asString(college.stream_id).toLowerCase();
      const collegeStreamName = asString(college.stream_name ?? college.stream).toLowerCase();

      const matchesStream =
        (rowStreamId && rowStreamId === streamId) ||
        (rowStreamSlug && rowStreamSlug === streamSlug) ||
        (rowStreamName && (rowStreamName === streamName || rowStreamName === streamSlug)) ||
        (!rowStreamId && !rowStreamSlug && !rowStreamName && (
          (collegeStreamId && collegeStreamId === streamId) ||
          (collegeStreamName && (collegeStreamName === streamName || collegeStreamName === streamSlug))
        ));

      if (!matchesStream) return null;

      const resolvedId = collegeIdRaw || asString(college.id);
      const name =
        asString(college.name ?? college.college_name ?? row.college_name ?? row.name) ||
        'Unnamed college';
      const slug =
        asString(college.slug ?? row.college_slug ?? row.slug) || resolvedId;
      const city =
        asString(college.city_name ?? college.city ?? row.city_name ?? row.city) || '—';
      const state = asString(
        college.state_name ?? college.state ?? row.state_name ?? row.state,
      );
      const courseList = resolvedId ? coursesByCollegeId[resolvedId] ?? [] : [];
      const fallbackCourse = asString(row.courses_summary ?? row.courses);
      const courses =
        courseList.length > 0
          ? courseList.slice(0, 3).join(', ')
          : fallbackCourse || '—';
      const courseNames =
        courseList.length > 0
          ? courseList.slice(0, 3)
          : fallbackCourse
            ? [fallbackCourse]
            : [];
      const established = college.established_year ?? college.est_year ?? college.founded_year;
      const establishedYear =
        established !== null && established !== undefined && String(established).trim()
          ? String(established).trim()
          : '';

      return {
        rank: pickOrder,
        collegeId: resolvedId || slug,
        name,
        slug,
        city,
        state,
        logoUrl: resolveBucketImageUrl(
          STORAGE_BUCKETS.collegeMedia,
          college.logo_path ?? college.logo_url ?? college.logo,
        ),
        accreditation: asString(
          college.accreditation ?? college.naac_grade ?? college.badge_text,
        ),
        establishedYear,
        annualFee: asDisplayAmount(
          college.annual_fee ??
            college.annual_fees ??
            college.annual_fee_text ??
            college.fee_range,
        ),
        medianPackage: asDisplayAmount(
          college.median_package ??
            college.placement_median ??
            college.median_salary,
        ),
        entranceExams: asDisplayText(
          college.entrance_exams ??
            college.entrance_exam ??
            college.accepted_exams ??
            college.exam,
        ),
        courses,
        courseNames,
        courseCount: courseList.length || courseNames.length,
      };
    })
    .filter((item): item is TopCollegeRow => item !== null)
    .forEach((item) => {
      const current = matchingByCollege.get(item.collegeId);
      if (!current || item.rank < current.rank) {
        matchingByCollege.set(item.collegeId, item);
      }
    });

  return Array.from(matchingByCollege.values())
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 10)
    .map((item, index) => ({ ...item, rank: index + 1 }));
}

export async function fetchHomePageData(): Promise<HomePageData> {
  if (!supabase) {
    return {
      configured: false,
      announcements: [],
      streams: [],
      rankRows: [],
      collegesById: {},
      collegesBySlug: {},
      coursesByCollegeId: {},
      states: [],
      counsellors: [],
      stripColleges: [],
      errors: [],
    };
  }

  const errors: string[] = [];

  const [
    streamsRes,
    ranksRes,
    collegesRes,
    collegeCoursesRes,
    citiesRes,
    statesRes,
    counsellorsRes,
  ] = await Promise.all([
    supabase.from('streams').select('*'),
    supabase
      .from('public_college_ranks')
      .select('*')
      .not('our_pick_order', 'is', null)
      .order('our_pick_order', { ascending: true }),
    supabase.from('public_colleges').select('*'),
    supabase.from('public_college_courses').select('*'),
    supabase.from('cities').select('id, state_id'),
    supabase.from('states').select('*'),
    supabase.from('counsellors').select('*'),
  ]);

  if (streamsRes.error) errors.push('streams');
  if (ranksRes.error) errors.push('public_college_ranks');
  if (collegesRes.error) errors.push('public_colleges');
  if (collegeCoursesRes.error) errors.push('public_college_courses');
  if (citiesRes.error) errors.push('cities');
  if (statesRes.error) errors.push('states');
  if (counsellorsRes.error) errors.push('counsellors');

  const stateById: Record<string, string> = {};
  for (const row of (statesRes.data ?? []) as GenericRow[]) {
    const id = asString(row.id);
    if (id) stateById[id] = asString(row.name ?? row.state_name);
  }

  const announcements: AnnouncementItem[] = [];

  const streams: StreamItem[] = ((streamsRes.data ?? []) as GenericRow[])
    .filter((row) => isRowActive(row))
    .sort((a, b) => {
      const orderDiff = orderValue(a) - orderValue(b);
      if (orderDiff !== 0) return orderDiff;
      return asString(a.name).localeCompare(asString(b.name));
    })
    .map((row) => {
      const name = asString(row.name ?? row.title ?? row.slug);
      const id = asString(row.id) || name;
      const slug = asString(row.slug) || name.toLowerCase().replace(/\s+/g, '-');
      return name ? { id, name, slug } : null;
    })
    .filter((item): item is StreamItem => item !== null);

  const collegesById: Record<string, GenericRow> = {};
  const collegesBySlug: Record<string, GenericRow> = {};
  const allColleges = (collegesRes.data ?? []) as GenericRow[];

  for (const col of allColleges) {
    const id = asString(col.id);
    const slug = asString(col.slug);
    if (id) collegesById[id] = col;
    if (slug) collegesBySlug[slug] = col;
  }

  const coursesByCollegeId: Record<string, string[]> = {};
  for (const row of (collegeCoursesRes.data ?? []) as GenericRow[]) {
    const collegeId = asString(row.college_id);
    if (!collegeId) continue;
    const label = asString(
      row.course_short_name ??
        row.short_name ??
        row.course_name ??
        row.course ??
        row.name ??
        row.degree_name,
    );
    if (!label) continue;
    if (!coursesByCollegeId[collegeId]) {
      coursesByCollegeId[collegeId] = [];
    }
    if (!coursesByCollegeId[collegeId].includes(label)) {
      coursesByCollegeId[collegeId].push(label);
    }
  }

  const cityStateById: Record<string, string> = {};
  for (const row of (citiesRes.data ?? []) as GenericRow[]) {
    const cityId = asString(row.id);
    const stateId = asString(row.state_id);
    if (cityId && stateId) cityStateById[cityId] = stateId;
  }

  const collegeCountByStateId: Record<string, number> = {};
  for (const college of allColleges) {
    const collegeId = asString(college.id);
    const stateId =
      asString(college.state_id) ||
      cityStateById[asString(college.city_id)] ||
      '';
    if (collegeId && stateId) {
      collegeCountByStateId[stateId] =
        (collegeCountByStateId[stateId] ?? 0) + 1;
    }
  }

  const states: FeaturedStateItem[] = ((statesRes.data ?? []) as GenericRow[])
    .filter((row) => row.is_featured === true)
    .sort((a, b) => {
      const orderDiff = orderValue(a) - orderValue(b);
      if (orderDiff !== 0) return orderDiff;
      return asString(a.name).localeCompare(asString(b.name));
    })
    .map((row) => {
      const name = asString(row.name ?? row.state_name);
      if (!name) return null;
      const id = asString(row.id) || name;
      const slug = asString(row.slug) || name.toLowerCase().replace(/\s+/g, '-');
      return {
        id,
        name,
        slug,
        collegeCount: collegeCountByStateId[id] ?? 0,
      };
    })
    .filter((item): item is FeaturedStateItem => item !== null);

  const counsellors: CounsellorItem[] = ((counsellorsRes.data ?? []) as GenericRow[])
    .filter((row) => isRowActive(row))
    .sort((a, b) => {
      const orderDiff = orderValue(a) - orderValue(b);
      if (orderDiff !== 0) return orderDiff;
      return asString(a.name).localeCompare(asString(b.name));
    })
    .map((row) => {
      const name = asString(row.name ?? row.full_name);
      if (!name) return null;
      const id = asString(row.id) || name;
      const designation = asString(row.designation ?? row.title ?? row.specialty);
      const state =
        asString(row.state ?? row.state_name) ||
        stateById[asString(row.state_id)] ||
        '';
      const workPhone = asString(row.work_phone ?? row.phone) || null;
      const photoUrl = resolveBucketImageUrl(
        STORAGE_BUCKETS.counsellorPhotos,
        row.photo_url ?? row.photo_path ?? row.avatar_url ?? row.image_url,
      );
      return { id, name, designation, state, workPhone, photoUrl };
    })
    .filter((item): item is CounsellorItem => item !== null);

  const stripColleges: StripCollegeItem[] = allColleges
    .filter((col) => col.show_in_strip === true)
    .map((col) => {
      const name = asString(col.short_name ?? col.name ?? col.college_name);
      if (!name) return null;
      const id = asString(col.id) || name;
      const slug = asString(col.slug) || id;
      const logoUrl = resolveBucketImageUrl(
        STORAGE_BUCKETS.collegeMedia,
        col.logo_url ?? col.logo_path ?? col.logo,
      );
      return { id, name, slug, logoUrl };
    })
    .filter((item): item is StripCollegeItem => item !== null);

  return {
    configured: true,
    announcements,
    streams,
    rankRows: (ranksRes.data ?? []) as GenericRow[],
    collegesById,
    collegesBySlug,
    coursesByCollegeId,
    states,
    counsellors,
    stripColleges,
    errors,
  };
}
