import { STORAGE_BUCKETS, type GenericRow } from './database.types';
import {
  createSignedBucketUrl,
  resolveBucketImageUrl,
  resolveSafeUrl,
} from './media';
import { supabase } from './supabase';

export interface OptionItem {
  id: string;
  name: string;
  slug: string;
  streamId?: string;
  stateId?: string;
}

export interface CollegeSummaryItem {
  id: string;
  name: string;
  shortName: string;
  slug: string;
  city: string;
  citySlug: string;
  state: string;
  stateSlug: string;
  logoUrl: string | null;
  coverUrl: string | null;
  accreditation: string;
  institutionType: string;
  establishedYear: string;
  streamIds: string[];
  streamSlugs: string[];
  courseIds: string[];
  courseSlugs: string[];
  courseNames: string[];
  bestRank: number | null;
  bestRankLabel: string;
  minFee: number | null;
  maxFee: number | null;
}

export interface CourseCatalogItem {
  id: string;
  shortName: string;
  name: string;
  slug: string;
  level: string;
  duration: string;
  streamId: string;
  streamSlug: string;
  streamName: string;
  colleges: CollegeSummaryItem[];
}

export interface CourseStreamGroup {
  id: string;
  name: string;
  slug: string;
  courses: CourseCatalogItem[];
}

export interface CoursesCatalogData {
  configured: boolean;
  streams: CourseStreamGroup[];
  errors: string[];
}

export interface CollegesCatalogData {
  configured: boolean;
  colleges: CollegeSummaryItem[];
  streams: OptionItem[];
  courses: OptionItem[];
  states: OptionItem[];
  cities: OptionItem[];
  errors: string[];
}

export interface CollegeCourseDetail {
  id: string;
  name: string;
  annualFee: number | null;
  feeText: string;
  eligibility: string;
  exam: string;
  seats: number | null;
}

export interface CollegeRankDetail {
  id: string;
  value: string;
  label: string;
}

export interface CollegeImageItem {
  id: string;
  url: string | null;
  caption: string;
  isPrivate: boolean;
}

export interface CollegeDetailData {
  configured: boolean;
  found: boolean;
  isAuthenticated: boolean;
  summary: {
    id: string;
    name: string;
    shortName: string;
    slug: string;
    city: string;
    state: string;
    accreditation: string;
    institutionType: string;
    establishedYear: string;
    logoUrl: string | null;
    coverUrl: string | null;
    publicCourses: string[];
    publicRanks: CollegeRankDetail[];
  } | null;
  privateDetails: {
    description: string;
    academicYear: string;
    courses: CollegeCourseDetail[];
    ranks: CollegeRankDetail[];
    placementMedian: string;
    placementHighest: string;
    placementRate: string;
    topRecruiters: string;
    hostelSummary: string;
    hostelFee: string;
    hostelFacilities: string;
    address: string;
    transitNote: string;
    phone: string;
    website: string | null;
    gallery: CollegeImageItem[];
  } | null;
  isSaved: boolean;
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
    const cleaned = value.replace(/[₹,\s]/g, '');
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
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

function makeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function getCollegeInitials(name: string, shortName?: string): string {
  if (shortName && shortName.length <= 6) {
    return shortName.toUpperCase();
  }
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'CL';
  if (words.length === 1) return words[0].slice(0, 4).toUpperCase();
  return words
    .slice(0, 4)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

function normalizeCollegeRow(
  row: GenericRow,
  cityMap: Record<string, OptionItem>,
  stateMap: Record<string, OptionItem>,
): CollegeSummaryItem | null {
  const id = asString(row.id);
  const name = asString(row.name ?? row.college_name);
  if (!name) return null;

  const shortName = asString(row.short_name ?? row.code ?? row.abbreviation);
  const slug = asString(row.slug) || id || makeSlug(name);

  const cityId = asString(row.city_id);
  const stateId = asString(row.state_id);
  const cityOption = cityId ? cityMap[cityId] : undefined;
  const stateOption = stateId ? stateMap[stateId] : undefined;

  const city = asString(row.city_name ?? row.city) || cityOption?.name || '';
  const citySlug =
    asString(row.city_slug) || cityOption?.slug || (city ? makeSlug(city) : '');

  const state = asString(row.state_name ?? row.state) || stateOption?.name || '';
  const stateSlug =
    asString(row.state_slug) || stateOption?.slug || (state ? makeSlug(state) : '');

  const streamId = asString(row.stream_id);
  const streamSlug = asString(row.stream_slug);

  const established = row.established_year ?? row.est_year ?? row.founded_year;
  const establishedYear =
    established !== null && established !== undefined && String(established).trim()
      ? String(established).trim()
      : '';

  return {
    id: id || slug,
    name,
    shortName,
    slug,
    city,
    citySlug,
    state,
    stateSlug,
    logoUrl: resolveBucketImageUrl(
      STORAGE_BUCKETS.collegeMedia,
      row.logo_path ?? row.logo_url ?? row.logo,
    ),
    coverUrl: resolveBucketImageUrl(
      STORAGE_BUCKETS.collegeMedia,
      row.cover_path ?? row.cover_image_url ?? row.banner_url ?? row.hero_image_url ?? row.image_url,
    ),
    accreditation: asString(row.accreditation ?? row.naac_grade ?? row.badge_text),
    institutionType: asString(row.type ?? row.institution_type ?? row.college_type ?? row.ownership),
    establishedYear,
    streamIds: streamId ? [streamId] : [],
    streamSlugs: streamSlug ? [streamSlug] : [],
    courseIds: [],
    courseSlugs: [],
    courseNames: [],
    bestRank: null,
    bestRankLabel: '',
    minFee: null,
    maxFee: null,
  };
}

function buildOptionMap(rows: GenericRow[]): {
  list: OptionItem[];
  byId: Record<string, OptionItem>;
} {
  const byId: Record<string, OptionItem> = {};
  const list: OptionItem[] = rows
    .filter((row) => isRowActive(row))
    .sort((a, b) => {
      const diff = orderValue(a) - orderValue(b);
      if (diff !== 0) return diff;
      return asString(a.name).localeCompare(asString(b.name));
    })
    .map((row) => {
      const name = asString(row.name ?? row.title ?? row.course_name ?? row.city_name ?? row.state_name);
      if (!name) return null;
      const id = asString(row.id) || makeSlug(name);
      const slug = asString(row.slug) || makeSlug(name);
      const item: OptionItem = {
        id,
        name,
        slug,
        streamId: asString(row.stream_id) || undefined,
        stateId: asString(row.state_id) || undefined,
      };
      byId[id] = item;
      return item;
    })
    .filter((item): item is OptionItem => item !== null);

  return { list, byId };
}

/**
 * Loads active streams and courses with the published colleges offering each course.
 */
export async function fetchCoursesCatalog(): Promise<CoursesCatalogData> {
  if (!supabase) {
    return { configured: false, streams: [], errors: [] };
  }

  const errors: string[] = [];
  const [streamsRes, coursesRes, collegesRes, collegeCoursesRes, citiesRes, statesRes] =
    await Promise.all([
      supabase.from('streams').select('*'),
      supabase.from('courses').select('*'),
      supabase.from('public_colleges').select('*'),
      supabase.from('public_college_courses').select('*'),
      supabase.from('cities').select('*'),
      supabase.from('states').select('*'),
    ]);

  if (streamsRes.error) errors.push('streams');
  if (coursesRes.error) errors.push('courses');
  if (collegesRes.error) errors.push('public_colleges');
  if (collegeCoursesRes.error) errors.push('public_college_courses');

  const cities = buildOptionMap((citiesRes.data ?? []) as GenericRow[]);
  const states = buildOptionMap((statesRes.data ?? []) as GenericRow[]);
  const streamsMeta = buildOptionMap((streamsRes.data ?? []) as GenericRow[]);

  const collegesById: Record<string, CollegeSummaryItem> = {};
  for (const row of (collegesRes.data ?? []) as GenericRow[]) {
    const normalized = normalizeCollegeRow(row, cities.byId, states.byId);
    if (normalized) {
      collegesById[normalized.id] = normalized;
    }
  }

  // Map each course (by id and slug) to distinct published colleges offering it
  const collegesByCourseKey: Record<string, Map<string, CollegeSummaryItem>> = {};
  for (const cc of (collegeCoursesRes.data ?? []) as GenericRow[]) {
    const collegeId = asString(cc.college_id);
    const college = collegeId ? collegesById[collegeId] : undefined;
    if (!college) continue; // Only count published colleges present in public_colleges

    const keys = [
      asString(cc.course_id),
      asString(cc.course_slug).toLowerCase(),
      asString(cc.course_name ?? cc.course ?? cc.name).toLowerCase(),
    ].filter(Boolean);

    for (const key of keys) {
      if (!collegesByCourseKey[key]) {
        collegesByCourseKey[key] = new Map<string, CollegeSummaryItem>();
      }
      collegesByCourseKey[key].set(college.id, college);
    }
  }

  const coursesByStreamId: Record<string, CourseCatalogItem[]> = {};
  for (const row of (coursesRes.data ?? []) as GenericRow[]) {
    if (!isRowActive(row)) continue;
    const name = asString(row.name ?? row.course_name ?? row.title);
    if (!name) continue;
    const id = asString(row.id) || makeSlug(name);
    const slug = asString(row.slug) || makeSlug(name);
    const shortName = asString(row.short_name ?? row.abbreviation ?? row.code) || name;
    const level = asString(row.level ?? row.degree_level ?? row.degree ?? row.category);
    const durationRaw = row.duration ?? row.duration_years;
    const duration =
      typeof durationRaw === 'number'
        ? `${durationRaw} Years`
        : asString(durationRaw);

    const streamId = asString(row.stream_id);
    const streamObj = streamId ? streamsMeta.byId[streamId] : undefined;
    const streamName =
      streamObj?.name || asString(row.stream_name ?? row.stream) || 'Other';
    const resolvedStreamId = streamObj?.id || makeSlug(streamName);
    const streamSlug = streamObj?.slug || makeSlug(streamName);

    const matchedMap = new Map<string, CollegeSummaryItem>();
    for (const key of [id, slug.toLowerCase(), name.toLowerCase()]) {
      const m = collegesByCourseKey[key];
      if (!m) continue;
      for (const [cId, col] of m.entries()) {
        matchedMap.set(cId, col);
      }
    }

    const colleges = Array.from(matchedMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );

    if (!coursesByStreamId[resolvedStreamId]) {
      coursesByStreamId[resolvedStreamId] = [];
    }
    coursesByStreamId[resolvedStreamId].push({
      id,
      shortName,
      name,
      slug,
      level,
      duration,
      streamId: resolvedStreamId,
      streamSlug,
      streamName,
      colleges,
    });
  }

  const streamGroups: CourseStreamGroup[] = streamsMeta.list
    .map((st) => ({
      id: st.id,
      name: st.name,
      slug: st.slug,
      courses: (coursesByStreamId[st.id] ?? []).sort((a, b) =>
        a.shortName.localeCompare(b.shortName),
      ),
    }))
    .filter((group) => group.courses.length > 0);

  return {
    configured: true,
    streams: streamGroups,
    errors,
  };
}

/**
 * Loads colleges and filter metadata using the public views.
 * Queries private `college_courses` fees ONLY when `isAuthenticated` is true.
 */
export async function fetchCollegesCatalog(
  isAuthenticated: boolean,
): Promise<CollegesCatalogData> {
  if (!supabase) {
    return {
      configured: false,
      colleges: [],
      streams: [],
      courses: [],
      states: [],
      cities: [],
      errors: [],
    };
  }

  const errors: string[] = [];

  const [
    streamsRes,
    coursesRes,
    statesRes,
    citiesRes,
    collegesRes,
    publicCoursesRes,
    publicRanksRes,
    privateFeesRes,
  ] = await Promise.all([
    supabase.from('streams').select('*'),
    supabase.from('courses').select('*'),
    supabase.from('states').select('*'),
    supabase.from('cities').select('*'),
    supabase.from('public_colleges').select('*'),
    supabase.from('public_college_courses').select('*'),
    supabase.from('public_college_ranks').select('*'),
    isAuthenticated
      ? supabase.from('college_courses').select('*')
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (streamsRes.error) errors.push('streams');
  if (coursesRes.error) errors.push('courses');
  if (statesRes.error) errors.push('states');
  if (citiesRes.error) errors.push('cities');
  if (collegesRes.error) errors.push('public_colleges');
  if (publicCoursesRes.error) errors.push('public_college_courses');
  if (publicRanksRes.error) errors.push('public_college_ranks');

  const streams = buildOptionMap((streamsRes.data ?? []) as GenericRow[]);
  const courses = buildOptionMap((coursesRes.data ?? []) as GenericRow[]);
  const states = buildOptionMap((statesRes.data ?? []) as GenericRow[]);
  const cities = buildOptionMap((citiesRes.data ?? []) as GenericRow[]);

  const collegesById: Record<string, CollegeSummaryItem> = {};
  for (const row of (collegesRes.data ?? []) as GenericRow[]) {
    const normalized = normalizeCollegeRow(row, cities.byId, states.byId);
    if (!normalized) continue;
    if (normalized.streamIds.length > 0 && normalized.streamSlugs.length === 0) {
      const sObj = streams.byId[normalized.streamIds[0]];
      if (sObj) normalized.streamSlugs.push(sObj.slug);
    }
    collegesById[normalized.id] = normalized;
  }

  // Attach offered courses & inferred streams from public_college_courses
  for (const cc of (publicCoursesRes.data ?? []) as GenericRow[]) {
    const colId = asString(cc.college_id);
    const col = colId ? collegesById[colId] : undefined;
    if (!col) continue;

    const courseId = asString(cc.course_id);
    const courseObj = courseId ? courses.byId[courseId] : undefined;
    const courseName =
      asString(cc.course_short_name ?? cc.short_name ?? cc.course_name ?? cc.course ?? cc.name) ||
      courseObj?.name ||
      '';
    const courseSlug =
      asString(cc.course_slug) || courseObj?.slug || (courseName ? makeSlug(courseName) : '');

    if (courseId && !col.courseIds.includes(courseId)) col.courseIds.push(courseId);
    if (courseSlug && !col.courseSlugs.includes(courseSlug)) col.courseSlugs.push(courseSlug);
    if (courseName && !col.courseNames.includes(courseName)) col.courseNames.push(courseName);

    const streamId = asString(cc.stream_id) || courseObj?.streamId || '';
    if (streamId) {
      if (!col.streamIds.includes(streamId)) col.streamIds.push(streamId);
      const streamObj = streams.byId[streamId];
      if (streamObj && !col.streamSlugs.includes(streamObj.slug)) {
        col.streamSlugs.push(streamObj.slug);
      }
    }
  }

  // Attach best rank from public_college_ranks
  for (const rankRow of (publicRanksRes.data ?? []) as GenericRow[]) {
    const colId = asString(rankRow.college_id);
    const col = colId ? collegesById[colId] : undefined;
    if (!col) continue;

    const pickOrder = asNumber(rankRow.our_pick_order);
    const nirfRank = asNumber(rankRow.nirf_rank);
    const otherRank = asNumber(rankRow.rank ?? rankRow.rank_value);
    const numericRank = pickOrder ?? nirfRank ?? otherRank;
    if (numericRank !== null && (col.bestRank === null || numericRank < col.bestRank)) {
      col.bestRank = numericRank;
      const explicitLabel = asString(rankRow.ranking_body ?? rankRow.label ?? rankRow.category);
      col.bestRankLabel =
        explicitLabel ||
        (pickOrder !== null ? 'Our pick' : nirfRank !== null ? 'NIRF' : 'Rank');
    }

    const streamId = asString(rankRow.stream_id);
    if (streamId && !col.streamIds.includes(streamId)) {
      col.streamIds.push(streamId);
      const sObj = streams.byId[streamId];
      if (sObj && !col.streamSlugs.includes(sObj.slug)) col.streamSlugs.push(sObj.slug);
    }
  }

  // Attach fee bounds strictly for logged-in users
  if (isAuthenticated && privateFeesRes.data) {
    for (const row of privateFeesRes.data as GenericRow[]) {
      const colId = asString(row.college_id);
      const col = colId ? collegesById[colId] : undefined;
      if (!col) continue;

      const fee =
        asNumber(row.annual_fee ?? row.fee_per_year ?? row.tuition_fee ?? row.fees ?? row.fee);
      if (fee === null) continue;
      if (col.minFee === null || fee < col.minFee) col.minFee = fee;
      if (col.maxFee === null || fee > col.maxFee) col.maxFee = fee;
    }
  }

  const colleges = Object.values(collegesById).sort((a, b) => {
    if (a.bestRank !== null && b.bestRank !== null) return a.bestRank - b.bestRank;
    if (a.bestRank !== null) return -1;
    if (b.bestRank !== null) return 1;
    return a.name.localeCompare(b.name);
  });

  return {
    configured: true,
    colleges,
    streams: streams.list,
    courses: courses.list,
    states: states.list,
    cities: cities.list,
    errors,
  };
}

function formatFeeOrEmpty(val: unknown): string {
  const num = asNumber(val);
  if (num !== null) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(num);
  }
  return asString(val);
}

/**
 * Loads `/colleges/$slug`.
 * Guests ONLY receive public summary data from the public views.
 * Logged-in users additionally receive full details and signed URLs for `college-private` images.
 */
export async function fetchCollegeDetail(
  slug: string,
  isAuthenticated: boolean,
  userId: string | null,
): Promise<CollegeDetailData> {
  if (!supabase) {
    return {
      configured: false,
      found: false,
      isAuthenticated,
      summary: null,
      privateDetails: null,
      isSaved: false,
      errors: [],
    };
  }

  const errors: string[] = [];

  const { data: pubColData, error: pubColError } = await supabase
    .from('public_colleges')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (pubColError) errors.push('public_colleges');

  let pubRow = (pubColData ?? null) as GenericRow | null;
  if (!pubRow && /^\d+$/.test(slug)) {
    // Fallback lookup by numeric bigint id in case URL uses id
    const byIdRes = await supabase
      .from('public_colleges')
      .select('*')
      .eq('id', Number(slug))
      .maybeSingle();
    if (byIdRes.data) {
      pubRow = byIdRes.data as GenericRow;
    }
  }

  if (!pubRow) {
    return {
      configured: true,
      found: false,
      isAuthenticated,
      summary: null,
      privateDetails: null,
      isSaved: false,
      errors,
    };
  }

  const collegeId = asString(pubRow.id) || slug;

  const [pubCoursesRes, pubRanksRes, citiesRes, statesRes, allCoursesRes, allStreamsRes] =
    await Promise.all([
      supabase.from('public_college_courses').select('*').eq('college_id', collegeId),
      supabase.from('public_college_ranks').select('*').eq('college_id', collegeId),
      supabase.from('cities').select('*'),
      supabase.from('states').select('*'),
      supabase.from('courses').select('*'),
      supabase.from('streams').select('*'),
    ]);

  if (pubCoursesRes.error) errors.push('public_college_courses');
  if (pubRanksRes.error) errors.push('public_college_ranks');

  const cities = buildOptionMap((citiesRes.data ?? []) as GenericRow[]);
  const states = buildOptionMap((statesRes.data ?? []) as GenericRow[]);
  const coursesMeta = buildOptionMap((allCoursesRes.data ?? []) as GenericRow[]);
  const streamsMeta = buildOptionMap((allStreamsRes.data ?? []) as GenericRow[]);
  const baseSummary = normalizeCollegeRow(pubRow, cities.byId, states.byId);

  const publicCourses = Array.from(
    new Set(
      ((pubCoursesRes.data ?? []) as GenericRow[])
        .map(
          (row) =>
            asString(row.course_name ?? row.course ?? row.name ?? row.short_name) ||
            coursesMeta.byId[asString(row.course_id)]?.name ||
            '',
        )
        .filter(Boolean),
    ),
  );

  const formatRankLabel = (row: GenericRow, isNirf: boolean, isPick: boolean) => {
    const explicit = asString(row.ranking_body ?? row.category ?? row.label);
    const streamName =
      asString(row.stream_name) || streamsMeta.byId[asString(row.stream_id)]?.name || '';
    const year = asString(row.nirf_year ?? row.year ?? row.rank_year);
    const base =
      explicit ||
      (isNirf ? `NIRF${streamName ? ` ${streamName}` : ''}` : isPick ? 'Our pick' : streamName || 'Rank');
    return year && !base.includes(year) ? `${base} (${year})` : base;
  };

  const publicRanks: CollegeRankDetail[] = ((pubRanksRes.data ?? []) as GenericRow[])
    .map((row, idx) => {
      const nirfRank = asNumber(row.nirf_rank);
      const otherRank = asNumber(row.rank ?? row.rank_value);
      const pickOrder = asNumber(row.our_pick_order);
      const rankNum = nirfRank ?? otherRank ?? pickOrder;
      if (rankNum === null) return null;
      return {
        id: asString(row.id) || `pub-rank-${idx}`,
        value: `#${rankNum}`,
        label: formatRankLabel(row, nirfRank !== null, pickOrder !== null && nirfRank === null),
      };
    })
    .filter((item): item is CollegeRankDetail => item !== null);

  const summary = {
    id: collegeId,
    name: baseSummary?.name ?? asString(pubRow.name),
    shortName: baseSummary?.shortName ?? '',
    slug: baseSummary?.slug ?? slug,
    city: baseSummary?.city ?? '',
    state: baseSummary?.state ?? '',
    accreditation: baseSummary?.accreditation ?? '',
    institutionType: baseSummary?.institutionType ?? '',
    establishedYear: baseSummary?.establishedYear ?? '',
    logoUrl: baseSummary?.logoUrl ?? null,
    coverUrl: baseSummary?.coverUrl ?? null,
    publicCourses,
    publicRanks,
  };

  if (!isAuthenticated) {
    return {
      configured: true,
      found: true,
      isAuthenticated: false,
      summary,
      privateDetails: null,
      isSaved: false,
      errors,
    };
  }

  // Logged-in users fetch full college details + private images (signed URLs)
  const [
    collegeRes,
    collegeCoursesRes,
    collegeRanksRes,
    imagesRes,
    savedRes,
  ] = await Promise.all([
    supabase.from('colleges').select('*').eq('id', collegeId).maybeSingle(),
    supabase.from('college_courses').select('*').eq('college_id', collegeId),
    supabase.from('college_ranks').select('*').eq('college_id', collegeId),
    supabase.from('college_images').select('*').eq('college_id', collegeId),
    userId
      ? supabase
          .from('saved_colleges')
          .select('college_id')
          .eq('user_id', userId)
          .eq('college_id', collegeId)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (collegeRes.error) errors.push('colleges');
  if (collegeCoursesRes.error) errors.push('college_courses');
  if (collegeRanksRes.error) errors.push('college_ranks');
  if (imagesRes.error) errors.push('college_images');

  const fullRow = ((collegeRes.data ?? pubRow) as GenericRow);

  const courses: CollegeCourseDetail[] = ((collegeCoursesRes.data ?? []) as GenericRow[])
    .map((row, idx) => {
      const name =
        asString(row.course_name ?? row.name ?? row.degree_name ?? row.short_name) ||
        coursesMeta.byId[asString(row.course_id)]?.name ||
        '';
      if (!name) return null;
      const annualFee = asNumber(row.annual_fee ?? row.fee_per_year ?? row.tuition_fee ?? row.fees ?? row.fee);
      const explicitElig = asString(row.eligibility ?? row.eligibility_criteria);
      const qual = asString(row.qualification);
      const minPct = asNumber(row.min_percent ?? row.min_percentage ?? row.minimum_percentage);
      const composedElig = [qual, minPct !== null ? `min. ${minPct}%` : '']
        .filter(Boolean)
        .join(' · ');
      return {
        id: asString(row.id) || `course-${idx}`,
        name,
        annualFee,
        feeText: formatFeeOrEmpty(row.annual_fee ?? row.fee_per_year ?? row.tuition_fee ?? row.fees ?? row.fee),
        eligibility: explicitElig || composedElig,
        exam: asString(row.entrance_exam ?? row.exam ?? row.exams),
        seats: asNumber(row.seats ?? row.intake ?? row.total_seats),
      };
    })
    .filter((item): item is CollegeCourseDetail => item !== null);

  const ranks: CollegeRankDetail[] = ((collegeRanksRes.data ?? []) as GenericRow[])
    .map((row, idx) => {
      const nirfRank = asNumber(row.nirf_rank);
      const otherRank = asNumber(row.rank ?? row.rank_value);
      const pickOrder = asNumber(row.our_pick_order);
      const rankNum = nirfRank ?? otherRank ?? pickOrder;
      const rawText = asString(row.grade ?? row.rank_text);
      const value = rankNum !== null ? `#${rankNum}` : rawText;
      if (!value) return null;
      return {
        id: asString(row.id) || `rank-${idx}`,
        value,
        label: formatRankLabel(row, nirfRank !== null, pickOrder !== null && nirfRank === null),
      };
    })
    .filter((item): item is CollegeRankDetail => item !== null);

  const imageRows = ((imagesRes.data ?? []) as GenericRow[]).sort(
    (a, b) => orderValue(a) - orderValue(b),
  );

  const gallery: CollegeImageItem[] = await Promise.all(
    imageRows.map(async (imgRow, idx) => {
      const bucketName = asString(imgRow.bucket ?? imgRow.storage_bucket);
      const isPrivate =
        imgRow.is_restricted === true ||
        imgRow.is_private === true ||
        asString(imgRow.visibility).toLowerCase() === 'private' ||
        bucketName === STORAGE_BUCKETS.collegePrivate;
      const rawPath =
        imgRow.path ??
        imgRow.storage_path ??
        imgRow.file_path ??
        imgRow.image_path ??
        imgRow.image_url ??
        imgRow.url;

      const url = isPrivate
        ? await createSignedBucketUrl(STORAGE_BUCKETS.collegePrivate, rawPath)
        : resolveBucketImageUrl(STORAGE_BUCKETS.collegeMedia, rawPath);

      return {
        id: asString(imgRow.id) || `img-${idx}`,
        url,
        caption: asString(imgRow.caption ?? imgRow.title ?? imgRow.alt_text),
        isPrivate,
      };
    }),
  );

  const placementRecruitersRaw = fullRow.top_recruiters ?? fullRow.recruiters;
  const topRecruiters = Array.isArray(placementRecruitersRaw)
    ? placementRecruitersRaw.map(asString).filter(Boolean).join(', ')
    : asString(placementRecruitersRaw);

  const hostelFacilitiesRaw = fullRow.hostel_facilities;
  const hostelFacilities = Array.isArray(hostelFacilitiesRaw)
    ? hostelFacilitiesRaw.map(asString).filter(Boolean).join(', ')
    : asString(hostelFacilitiesRaw);

  const placementRateRaw = fullRow.placement_percent ?? fullRow.placement_rate ?? fullRow.placement_percentage;
  const placementRateNum = asNumber(placementRateRaw);
  const placementRate =
    placementRateNum !== null ? `${placementRateNum}%` : asString(placementRateRaw);

  const privateDetails = {
    description: asString(fullRow.description ?? fullRow.about ?? fullRow.overview),
    academicYear: asString(fullRow.academic_year),
    courses,
    ranks: ranks.length > 0 ? ranks : publicRanks,
    placementMedian: asString(fullRow.median_package ?? fullRow.placement_median) || formatFeeOrEmpty(fullRow.median_package),
    placementHighest: asString(fullRow.highest_package ?? fullRow.placement_highest) || formatFeeOrEmpty(fullRow.highest_package),
    placementRate,
    topRecruiters,
    hostelSummary: asString(fullRow.hostel_details ?? fullRow.hostel_summary ?? fullRow.hostel_info),
    hostelFee: asString(fullRow.hostel_fee_text) || formatFeeOrEmpty(fullRow.hostel_fee),
    hostelFacilities,
    address: asString(fullRow.address ?? fullRow.full_address),
    transitNote: asString(fullRow.landmark ?? fullRow.nearest_transit ?? fullRow.connectivity),
    phone: asString(fullRow.phone ?? fullRow.contact_phone),
    website: resolveSafeUrl(fullRow.website ?? fullRow.website_url),
    gallery: gallery.filter((item) => item.url !== null),
  };

  return {
    configured: true,
    found: true,
    isAuthenticated: true,
    summary,
    privateDetails,
    isSaved: Boolean(savedRes.data),
    errors,
  };
}

export async function toggleSavedCollege(
  userId: string,
  collegeId: string,
  currentlySaved: boolean,
): Promise<{ saved: boolean; error: string | null }> {
  if (!supabase) {
    return { saved: currentlySaved, error: 'Supabase is not configured.' };
  }

  if (currentlySaved) {
    const { error } = await supabase
      .from('saved_colleges')
      .delete()
      .eq('user_id', userId)
      .eq('college_id', collegeId);
    if (error) return { saved: currentlySaved, error: error.message };
    return { saved: false, error: null };
  }

  const { error } = await supabase
    .from('saved_colleges')
    .insert({ user_id: userId, college_id: collegeId });
  if (error) return { saved: currentlySaved, error: error.message };
  return { saved: true, error: null };
}

export async function fetchSavedCollegeIds(
  userId: string,
): Promise<{ ids: string[]; error: string | null }> {
  if (!supabase) {
    return { ids: [], error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('saved_colleges')
    .select('college_id')
    .eq('user_id', userId);

  if (error) return { ids: [], error: error.message };
  return {
    ids: ((data ?? []) as GenericRow[])
      .map((row) => asString(row.college_id))
      .filter(Boolean),
    error: null,
  };
}
