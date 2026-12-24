import { STORAGE_BUCKETS, type GenericRow } from './database.types';
import { createSignedBucketUrl, resolveBucketImageUrl } from './media';
import { supabase } from './supabase';

export type CollegeStatus = 'draft' | 'published' | 'archived';

export interface AdminStreamRecord {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
}

export interface AdminCourseRecord {
  id: string;
  streamId: string;
  streamName: string;
  name: string;
  shortName: string;
  slug: string;
  level: string;
  duration: string;
  isActive: boolean;
  colleges: { id: string; name: string }[];
}

export interface AdminLookupOption {
  id: string;
  name: string;
  stateId?: string;
}

export interface AdminCollegeListItem {
  id: string;
  name: string;
  shortName: string;
  slug: string;
  city: string;
  state: string;
  status: CollegeStatus;
  showInStrip: boolean;
}

export interface CollegeDetailsForm {
  name: string;
  shortName: string;
  slug: string;
  institutionType: string;
  accreditation: string;
  establishedYear: string;
  stateId: string;
  cityId: string;
  address: string;
  transitNote: string;
  phone: string;
  website: string;
  description: string;
  placementMedian: string;
  placementHighest: string;
  placementRate: string;
  topRecruiters: string;
  hasHostel: boolean;
  hostelFee: string;
  hostelSummary: string;
  hostelFacilities: string;
  showInStrip: boolean;
  status: CollegeStatus;
}

export interface AdminCollegeImage {
  id: string;
  kind: 'logo' | 'cover' | 'gallery';
  bucket: string;
  storagePath: string;
  caption: string;
  isPrivate: boolean;
  previewUrl: string | null;
}

export interface AdminCollegeCourseRow {
  id: string;
  courseId: string;
  courseName: string;
  annualFee: string;
  qualification: string;
  minPercentage: string;
  entranceExam: string;
  seats: string;
}

export interface AdminCollegeRankRow {
  id: string;
  streamId: string;
  streamName: string;
  nirfRank: string;
  year: string;
  ourPickOrder: string;
}

export const EMPTY_COLLEGE_FORM: CollegeDetailsForm = {
  name: '',
  shortName: '',
  slug: '',
  institutionType: '',
  accreditation: '',
  establishedYear: '',
  stateId: '',
  cityId: '',
  address: '',
  transitNote: '',
  phone: '',
  website: '',
  description: '',
  placementMedian: '',
  placementHighest: '',
  placementRate: '',
  topRecruiters: '',
  hasHostel: false,
  hostelFee: '',
  hostelSummary: '',
  hostelFacilities: '',
  showInStrip: false,
  status: 'draft',
};

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : value === null || value === undefined ? '' : String(value).trim();
}

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function deriveStatus(row: GenericRow): CollegeStatus {
  if (typeof row.status === 'string') {
    const s = row.status.toLowerCase();
    if (s === 'published') return 'published';
    if (s === 'archived') return 'archived';
    if (s === 'draft') return 'draft';
  }
  if (row.is_archived === true || row.is_active === false) return 'archived';
  if (row.is_published === true) return 'published';
  return 'draft';
}

function sanitizeFileName(name: string): string {
  const base = name.replace(/[/\\]+/g, '').replace(/[^a-zA-Z0-9._-]/g, '-');
  return base.replace(/^\.+/, '').slice(0, 64) || 'image';
}

/* -------------------------------------------------------------------------- */
/* Streams & Courses                                                           */
/* -------------------------------------------------------------------------- */

export async function fetchAdminStreamsAndCourses(): Promise<{
  streams: AdminStreamRecord[];
  courses: AdminCourseRecord[];
  error: string | null;
}> {
  if (!supabase) return { streams: [], courses: [], error: 'Supabase is not configured.' };

  const [streamsRes, coursesRes, collegesRes, ccRes] = await Promise.all([
    supabase.from('streams').select('*'),
    supabase.from('courses').select('*'),
    supabase.from('colleges').select('*'),
    supabase.from('college_courses').select('*'),
  ]);

  const firstError =
    streamsRes.error ?? coursesRes.error ?? collegesRes.error ?? ccRes.error;
  if (firstError) {
    return { streams: [], courses: [], error: firstError.message };
  }

  const streams: AdminStreamRecord[] = ((streamsRes.data ?? []) as GenericRow[])
    .map((row) => ({
      id: asString(row.id),
      name: asString(row.name ?? row.title),
      slug: asString(row.slug),
      isActive:
        row.is_archived === true
          ? false
          : row.is_active === false
            ? false
            : row.active === false
              ? false
              : true,
    }))
    .filter((s) => s.id && s.name)
    .sort((a, b) => a.name.localeCompare(b.name));

  const streamById: Record<string, string> = {};
  for (const s of streams) streamById[s.id] = s.name;

  const collegeById: Record<string, { id: string; name: string }> = {};
  for (const row of (collegesRes.data ?? []) as GenericRow[]) {
    const id = asString(row.id);
    const name = asString(row.name ?? row.college_name);
    if (id && name) collegeById[id] = { id, name };
  }

  const collegesByCourse: Record<string, Map<string, { id: string; name: string }>> = {};
  for (const row of (ccRes.data ?? []) as GenericRow[]) {
    const courseId = asString(row.course_id);
    const collegeId = asString(row.college_id);
    const col = collegeById[collegeId];
    if (!courseId || !col) continue;
    if (!collegesByCourse[courseId]) collegesByCourse[courseId] = new Map();
    collegesByCourse[courseId].set(col.id, col);
  }

  const courses: AdminCourseRecord[] = ((coursesRes.data ?? []) as GenericRow[])
    .map((row) => {
      const id = asString(row.id);
      const name = asString(row.name ?? row.course_name);
      const streamId = asString(row.stream_id);
      const offering = collegesByCourse[id]
        ? Array.from(collegesByCourse[id].values()).sort((a, b) => a.name.localeCompare(b.name))
        : [];
      return {
        id,
        streamId,
        streamName: streamById[streamId] ?? asString(row.stream_name),
        name,
        shortName: asString(row.short_name ?? row.code),
        slug: asString(row.slug),
        level: asString(row.level ?? row.degree_level ?? row.degree),
        duration: asString(row.duration),
        isActive:
          row.is_archived === true
            ? false
            : row.is_active === false
              ? false
              : row.active === false
                ? false
                : true,
        colleges: offering,
      };
    })
    .filter((c) => c.id && c.name)
    .sort((a, b) => a.name.localeCompare(b.name));

  return { streams, courses, error: null };
}

export async function saveAdminStream(input: {
  id?: string;
  name: string;
  slug: string;
}): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const base = {
    name: input.name.trim(),
    slug: slugify(input.slug || input.name),
  };
  const { error } = input.id
    ? await supabase.from('streams').update(base).eq('id', input.id)
    : await supabase.from('streams').insert({ ...base, is_archived: false });
  return { error: error ? error.message : null };
}

export async function setStreamActive(id: string, isActive: boolean): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase
    .from('streams')
    .update({ is_archived: !isActive })
    .eq('id', id);
  return { error: error ? error.message : null };
}

export async function saveAdminCourse(input: {
  id?: string;
  streamId: string;
  name: string;
  shortName: string;
  slug: string;
  level: string;
  duration: string;
}): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const parsedStreamId = parseOptionalNumber(input.streamId);
  if (parsedStreamId === null) {
    return { error: 'Please select a valid stream.' };
  }
  const base = {
    stream_id: parsedStreamId,
    name: input.name.trim(),
    short_name: input.shortName.trim() || null,
    slug: slugify(input.slug || input.shortName || input.name),
    level: input.level.trim() || null,
    duration: input.duration.trim() || null,
  };
  const { error } = input.id
    ? await supabase.from('courses').update(base).eq('id', input.id)
    : await supabase.from('courses').insert({ ...base, is_archived: false });
  return { error: error ? error.message : null };
}

export async function setCourseActive(id: string, isActive: boolean): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase
    .from('courses')
    .update({ is_archived: !isActive })
    .eq('id', id);
  return { error: error ? error.message : null };
}

/* -------------------------------------------------------------------------- */
/* Colleges list & lookups                                                     */
/* -------------------------------------------------------------------------- */

export async function fetchAdminCollegesList(): Promise<{
  items: AdminCollegeListItem[];
  error: string | null;
}> {
  if (!supabase) return { items: [], error: 'Supabase is not configured.' };

  const [collegesRes, citiesRes, statesRes] = await Promise.all([
    supabase.from('colleges').select('*'),
    supabase.from('cities').select('*'),
    supabase.from('states').select('*'),
  ]);

  if (collegesRes.error) return { items: [], error: collegesRes.error.message };

  const cityById: Record<string, { name: string; stateId: string }> = {};
  for (const r of (citiesRes.data ?? []) as GenericRow[]) {
    const id = asString(r.id);
    if (id) {
      cityById[id] = {
        name: asString(r.name ?? r.city_name),
        stateId: asString(r.state_id),
      };
    }
  }
  const stateById: Record<string, string> = {};
  for (const r of (statesRes.data ?? []) as GenericRow[]) {
    const id = asString(r.id);
    if (id) stateById[id] = asString(r.name ?? r.state_name);
  }

  const items: AdminCollegeListItem[] = ((collegesRes.data ?? []) as GenericRow[])
    .map((row) => {
      const cityInfo = cityById[asString(row.city_id)];
      const resolvedStateId = asString(row.state_id) || cityInfo?.stateId || '';
      return {
        id: asString(row.id),
        name: asString(row.name ?? row.college_name),
        shortName: asString(row.short_name),
        slug: asString(row.slug),
        city: asString(row.city_name ?? row.city) || cityInfo?.name || '',
        state: asString(row.state_name ?? row.state) || stateById[resolvedStateId] || '',
        status: deriveStatus(row),
        showInStrip: row.show_in_strip === true,
      };
    })
    .filter((c) => c.id && c.name)
    .sort((a, b) => a.name.localeCompare(b.name));

  return { items, error: null };
}

export async function updateCollegeStatus(
  id: string,
  status: CollegeStatus,
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase
    .from('colleges')
    .update({ status })
    .eq('id', id);
  return { error: error ? error.message : null };
}

export async function fetchEditorLookups(): Promise<{
  states: AdminLookupOption[];
  cities: AdminLookupOption[];
  streams: AdminStreamRecord[];
  courses: { id: string; name: string; streamId: string }[];
}> {
  if (!supabase) {
    return { states: [], cities: [], streams: [], courses: [] };
  }
  const [statesRes, citiesRes, streamsRes, coursesRes] = await Promise.all([
    supabase.from('states').select('*'),
    supabase.from('cities').select('*'),
    supabase.from('streams').select('*'),
    supabase.from('courses').select('*'),
  ]);

  const states = ((statesRes.data ?? []) as GenericRow[])
    .map((r) => ({ id: asString(r.id), name: asString(r.name ?? r.state_name) }))
    .filter((x) => x.id && x.name)
    .sort((a, b) => a.name.localeCompare(b.name));

  const cities = ((citiesRes.data ?? []) as GenericRow[])
    .map((r) => ({
      id: asString(r.id),
      name: asString(r.name ?? r.city_name),
      stateId: asString(r.state_id) || undefined,
    }))
    .filter((x) => x.id && x.name)
    .sort((a, b) => a.name.localeCompare(b.name));

  const streams = ((streamsRes.data ?? []) as GenericRow[])
    .map((r) => ({
      id: asString(r.id),
      name: asString(r.name),
      slug: asString(r.slug),
      isActive: r.is_archived === true ? false : r.is_active === false ? false : true,
    }))
    .filter((x) => x.id && x.name)
    .sort((a, b) => a.name.localeCompare(b.name));

  const courses = ((coursesRes.data ?? []) as GenericRow[])
    .map((r) => ({
      id: asString(r.id),
      name: asString(r.name ?? r.course_name),
      streamId: asString(r.stream_id),
    }))
    .filter((x) => x.id && x.name)
    .sort((a, b) => a.name.localeCompare(b.name));

  return { states, cities, streams, courses };
}

/* -------------------------------------------------------------------------- */
/* Single College Editor CRUD                                                  */
/* -------------------------------------------------------------------------- */

export async function fetchCollegeForEdit(id: string): Promise<{
  form: CollegeDetailsForm | null;
  images: AdminCollegeImage[];
  courses: AdminCollegeCourseRow[];
  ranks: AdminCollegeRankRow[];
  error: string | null;
}> {
  if (!supabase) {
    return { form: null, images: [], courses: [], ranks: [], error: 'Supabase is not configured.' };
  }

  const [colRes, imgRes, ccRes, rankRes, allCoursesRes, allStreamsRes, allCitiesRes] =
    await Promise.all([
      supabase.from('colleges').select('*').eq('id', id).maybeSingle(),
      supabase.from('college_images').select('*').eq('college_id', id),
      supabase.from('college_courses').select('*').eq('college_id', id),
      supabase.from('college_ranks').select('*').eq('college_id', id),
      supabase.from('courses').select('*'),
      supabase.from('streams').select('*'),
      supabase.from('cities').select('*'),
    ]);

  if (colRes.error || !colRes.data) {
    return {
      form: null,
      images: [],
      courses: [],
      ranks: [],
      error: colRes.error?.message ?? 'College not found.',
    };
  }

  const cityStateById: Record<string, string> = {};
  for (const r of (allCitiesRes.data ?? []) as GenericRow[]) {
    const cid = asString(r.id);
    if (cid) cityStateById[cid] = asString(r.state_id);
  }

  const row = colRes.data as GenericRow;
  const cityIdStr = asString(row.city_id);
  const form: CollegeDetailsForm = {
    name: asString(row.name ?? row.college_name),
    shortName: asString(row.short_name),
    slug: asString(row.slug),
    institutionType: asString(row.type ?? row.institution_type ?? row.college_type),
    accreditation: asString(row.accreditation ?? row.naac_grade),
    establishedYear: asString(row.established_year ?? row.est_year),
    stateId: asString(row.state_id) || cityStateById[cityIdStr] || '',
    cityId: cityIdStr,
    address: asString(row.address ?? row.full_address),
    transitNote: asString(row.landmark ?? row.nearest_transit),
    phone: asString(row.phone ?? row.contact_phone),
    website: asString(row.website ?? row.website_url),
    description: asString(row.description ?? row.about),
    placementMedian: asString(row.median_package ?? row.placement_median),
    placementHighest: asString(row.highest_package ?? row.placement_highest),
    placementRate: asString(row.placement_percent ?? row.placement_rate ?? row.placement_percentage),
    topRecruiters: Array.isArray(row.top_recruiters)
      ? row.top_recruiters.map(asString).filter(Boolean).join(', ')
      : asString(row.top_recruiters),
    hasHostel: row.has_hostel === true,
    hostelFee: asString(row.hostel_fee_text ?? row.hostel_fee),
    hostelSummary: asString(row.hostel_details ?? row.hostel_summary),
    hostelFacilities: Array.isArray(row.hostel_facilities)
      ? row.hostel_facilities.map(asString).filter(Boolean).join(', ')
      : asString(row.hostel_facilities),
    showInStrip: row.show_in_strip === true,
    status: deriveStatus(row),
  };

  const courseNameById: Record<string, string> = {};
  for (const r of (allCoursesRes.data ?? []) as GenericRow[]) {
    const cid = asString(r.id);
    if (cid) courseNameById[cid] = asString(r.name ?? r.course_name);
  }
  const streamNameById: Record<string, string> = {};
  for (const r of (allStreamsRes.data ?? []) as GenericRow[]) {
    const sid = asString(r.id);
    if (sid) streamNameById[sid] = asString(r.name);
  }

  const images: AdminCollegeImage[] = await Promise.all(
    ((imgRes.data ?? []) as GenericRow[]).map(async (img) => {
      const bucket = asString(img.bucket ?? img.storage_bucket) || STORAGE_BUCKETS.collegeMedia;
      const isPrivate =
        img.is_restricted === true ||
        img.is_private === true ||
        bucket === STORAGE_BUCKETS.collegePrivate;
      const storagePath = asString(img.path ?? img.storage_path ?? img.file_path ?? img.image_path ?? img.image_url);
      const kindRaw = asString(img.kind ?? img.image_type ?? img.category).toLowerCase();
      const kind: 'logo' | 'cover' | 'gallery' =
        kindRaw === 'logo' ? 'logo' : kindRaw === 'cover' ? 'cover' : 'gallery';

      const previewUrl = isPrivate
        ? await createSignedBucketUrl(STORAGE_BUCKETS.collegePrivate, storagePath)
        : resolveBucketImageUrl(STORAGE_BUCKETS.collegeMedia, storagePath);

      return {
        id: asString(img.id),
        kind,
        bucket: isPrivate ? STORAGE_BUCKETS.collegePrivate : STORAGE_BUCKETS.collegeMedia,
        storagePath,
        caption: asString(img.caption ?? img.title),
        isPrivate,
        previewUrl,
      };
    }),
  );

  const courses: AdminCollegeCourseRow[] = ((ccRes.data ?? []) as GenericRow[]).map((cc) => {
    const courseId = asString(cc.course_id);
    const collegeKey = asString(cc.college_id) || id;
    return {
      id: `${collegeKey}:${courseId}`,
      courseId,
      courseName:
        courseNameById[courseId] ||
        asString(cc.course_name ?? cc.name) ||
        'Course',
      annualFee: asString(cc.annual_fee ?? cc.fee_per_year ?? cc.fee),
      qualification: asString(cc.qualification ?? cc.eligibility),
      minPercentage: asString(cc.min_percent ?? cc.min_percentage ?? cc.minimum_percentage),
      entranceExam: asString(cc.entrance_exam ?? cc.exam),
      seats: asString(cc.seats ?? cc.intake),
    };
  });

  const ranks: AdminCollegeRankRow[] = ((rankRes.data ?? []) as GenericRow[]).map((rk) => {
    const streamId = asString(rk.stream_id);
    const collegeKey = asString(rk.college_id) || id;
    return {
      id: `${collegeKey}:${streamId}`,
      streamId,
      streamName: streamNameById[streamId] || asString(rk.stream_name) || 'Stream',
      nirfRank: asString(rk.nirf_rank ?? rk.rank),
      year: asString(rk.nirf_year ?? rk.year ?? rk.rank_year),
      ourPickOrder: asString(rk.our_pick_order),
    };
  });

  return { form, images, courses, ranks, error: null };
}

export async function saveCollegeDetails(
  collegeId: string | null,
  form: CollegeDetailsForm,
  statusOverride?: CollegeStatus,
): Promise<{ id: string | null; error: string | null }> {
  if (!supabase) return { id: null, error: 'Supabase is not configured.' };
  const parsedCityId = parseOptionalNumber(form.cityId);
  if (parsedCityId === null) {
    return { id: collegeId, error: 'Please select a city before saving.' };
  }

  const trimmedRate = form.placementRate.trim();
  const parsedPlacementPercent = trimmedRate ? parseOptionalNumber(trimmedRate) : null;
  if (trimmedRate && (parsedPlacementPercent === null || parsedPlacementPercent < 0 || parsedPlacementPercent > 100)) {
    return { id: collegeId, error: 'Placement rate must be a number between 0 and 100.' };
  }

  const nextStatus = statusOverride ?? form.status;
  const payload = {
    name: form.name.trim(),
    short_name: form.shortName.trim() || null,
    slug: slugify(form.slug || form.name),
    type: form.institutionType.trim() || null,
    accreditation: form.accreditation.trim() || null,
    established_year: parseOptionalNumber(form.establishedYear),
    city_id: parsedCityId,
    address: form.address.trim() || null,
    landmark: form.transitNote.trim() || null,
    phone: form.phone.trim() || null,
    website: form.website.trim() || null,
    description: form.description.trim() || null,
    median_package: form.placementMedian.trim() || null,
    highest_package: form.placementHighest.trim() || null,
    placement_percent: parsedPlacementPercent,
    top_recruiters: form.topRecruiters.trim() || null,
    has_hostel: form.hasHostel,
    hostel_fee_text: form.hostelFee.trim() || null,
    hostel_details: form.hostelSummary.trim() || null,
    hostel_facilities: form.hostelFacilities.trim() || null,
    show_in_strip: form.showInStrip,
    status: nextStatus,
  };

  if (collegeId) {
    const { error } = await supabase.from('colleges').update(payload).eq('id', collegeId);
    if (error) return { id: collegeId, error: error.message };
    return { id: collegeId, error: null };
  }

  const { data, error } = await supabase
    .from('colleges')
    .insert(payload)
    .select('id')
    .single();
  if (error) return { id: null, error: error.message };
  return { id: asString((data as GenericRow)?.id) || null, error: null };
}

export async function uploadCollegeImage(input: {
  collegeId: string;
  file: File;
  kind: 'logo' | 'cover' | 'gallery';
  isPrivate: boolean;
  caption: string;
}): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  if (!ALLOWED_IMAGE_TYPES.has(input.file.type)) {
    return { error: 'Only JPEG, PNG, WebP, or SVG images are allowed.' };
  }
  if (input.file.size > MAX_IMAGE_BYTES) {
    return { error: 'Image must be smaller than 5 MB.' };
  }

  const bucket = input.isPrivate
    ? STORAGE_BUCKETS.collegePrivate
    : STORAGE_BUCKETS.collegeMedia;
  const safeName = sanitizeFileName(input.file.name);
  const path = `${input.collegeId}/${input.kind}-${Date.now()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(path, input.file, {
      contentType: input.file.type,
      upsert: false,
    });
  if (uploadError) return { error: uploadError.message };

  const parsedCollegeId = parseOptionalNumber(input.collegeId);
  const { error: dbError } = await supabase.from('college_images').insert({
    college_id: parsedCollegeId ?? input.collegeId,
    path,
    is_restricted: input.isPrivate,
    kind: input.kind,
    caption: input.caption.trim() || null,
  });
  if (dbError) return { error: dbError.message };

  // Never store a college-private storage path on public logo_path/cover_path fields.
  if (!input.isPrivate) {
    if (input.kind === 'logo') {
      const { error: logoError } = await supabase
        .from('colleges')
        .update({ logo_path: path })
        .eq('id', input.collegeId);
      if (logoError) return { error: logoError.message };
    } else if (input.kind === 'cover') {
      const { error: coverError } = await supabase
        .from('colleges')
        .update({ cover_path: path })
        .eq('id', input.collegeId);
      if (coverError) return { error: coverError.message };
    }
  }

  return { error: null };
}

export async function saveCollegeCourseTag(input: {
  originalCourseId?: string;
  collegeId: string;
  courseId: string;
  annualFee: string;
  qualification: string;
  minPercentage: string;
  entranceExam: string;
  seats: string;
}): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const parsedCollegeId = parseOptionalNumber(input.collegeId);
  const parsedCourseId = parseOptionalNumber(input.courseId);
  if (parsedCollegeId === null || parsedCourseId === null) {
    return { error: 'Invalid college or course selection.' };
  }
  const qual = input.qualification.trim() || null;
  const payload = {
    college_id: parsedCollegeId,
    course_id: parsedCourseId,
    annual_fee: parseOptionalNumber(input.annualFee),
    qualification: qual,
    min_percent: parseOptionalNumber(input.minPercentage),
    entrance_exam: input.entranceExam.trim() || null,
    seats: parseOptionalNumber(input.seats),
  };
  const { error } = input.originalCourseId
    ? await supabase
        .from('college_courses')
        .update(payload)
        .eq('college_id', parsedCollegeId)
        .eq('course_id', parseOptionalNumber(input.originalCourseId) ?? input.originalCourseId)
    : await supabase
        .from('college_courses')
        .upsert(payload, { onConflict: 'college_id,course_id' });
  return { error: error ? error.message : null };
}

export async function saveCollegeRankEntry(input: {
  originalStreamId?: string;
  collegeId: string;
  streamId: string;
  nirfRank: string;
  year: string;
  ourPickOrder: string;
}): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const parsedCollegeId = parseOptionalNumber(input.collegeId);
  const parsedStreamId = parseOptionalNumber(input.streamId);
  if (parsedCollegeId === null || parsedStreamId === null) {
    return { error: 'Invalid college or stream selection.' };
  }
  const payload = {
    college_id: parsedCollegeId,
    stream_id: parsedStreamId,
    nirf_rank: parseOptionalNumber(input.nirfRank),
    nirf_year: parseOptionalNumber(input.year),
    our_pick_order: parseOptionalNumber(input.ourPickOrder),
  };
  const { error } = input.originalStreamId
    ? await supabase
        .from('college_ranks')
        .update(payload)
        .eq('college_id', parsedCollegeId)
        .eq('stream_id', parseOptionalNumber(input.originalStreamId) ?? input.originalStreamId)
    : await supabase
        .from('college_ranks')
        .upsert(payload, { onConflict: 'college_id,stream_id' });
  return { error: error ? error.message : null };
}
