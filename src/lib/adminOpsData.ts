import { STORAGE_BUCKETS, type GenericRow } from './database.types';
import { resolveBucketImageUrl } from './media';
import { slugify } from './adminData';
import { supabase } from './supabase';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function asString(value: unknown): string {
  return typeof value === 'string'
    ? value.trim()
    : value === null || value === undefined
      ? ''
      : String(value).trim();
}

function asBool(value: unknown, fallback = false): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function sanitizeFileName(name: string): string {
  const base = name.replace(/[/\\]+/g, '').replace(/[^a-zA-Z0-9._-]/g, '-');
  return base.replace(/^\.+/, '').slice(0, 64) || 'image';
}

/* -------------------------------------------------------------------------- */
/* Users & Overview                                                            */
/* -------------------------------------------------------------------------- */

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
  verified: boolean;
  isActive: boolean;
  role: string;
}

export interface AdminOverviewData {
  counts: {
    students: number;
    colleges: number;
    courses: number;
    counsellors: number;
    requests: number;
  };
  recentSignups: AdminUserRecord[];
  recentRequests: AdminRequestRecord[];
  errors: string[];
}

function normalizeUserRow(row: GenericRow): AdminUserRecord | null {
  const id = asString(row.id ?? row.user_id);
  if (!id) return null;
  const emailVerified =
    row.email_confirmed_at !== null && row.email_confirmed_at !== undefined && asString(row.email_confirmed_at) !== '';
  return {
    id,
    name: asString(row.full_name ?? row.name) || '—',
    email: asString(row.email) || '—',
    phone: asString(row.phone) || '—',
    createdAt: asString(row.signed_up ?? row.created_at ?? row.joined_at),
    verified:
      typeof row.is_verified === 'boolean'
        ? row.is_verified
        : typeof row.verified === 'boolean'
          ? row.verified
          : emailVerified,
    isActive: row.is_active === false ? false : true,
    role: asString(row.role) || 'student',
  };
}

export async function fetchAdminUsers(): Promise<{
  users: AdminUserRecord[];
  error: string | null;
}> {
  if (!supabase) return { users: [], error: 'Supabase is not configured.' };
  const { data, error } = await supabase.rpc('admin_list_users');
  if (error) return { users: [], error: error.message };

  const rows = Array.isArray(data) ? (data as GenericRow[]) : [];
  const users = rows
    .map(normalizeUserRow)
    .filter((u): u is AdminUserRecord => u !== null)
    .sort((a, b) => Date.parse(b.createdAt || '0') - Date.parse(a.createdAt || '0'));

  return { users, error: null };
}

export async function setAdminUserActive(
  userId: string,
  isActive: boolean,
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase.rpc('admin_set_user_active', {
    target: userId,
    active: isActive,
  });
  return { error: error ? error.message : null };
}

export async function fetchAdminOverview(): Promise<AdminOverviewData> {
  const empty: AdminOverviewData = {
    counts: { students: 0, colleges: 0, courses: 0, counsellors: 0, requests: 0 },
    recentSignups: [],
    recentRequests: [],
    errors: [],
  };
  if (!supabase) return empty;

  const errors: string[] = [];
  const [usersRes, collegesRes, coursesRes, counsellorsRes, requestsRes] =
    await Promise.all([
      fetchAdminUsers(),
      supabase.from('colleges').select('id', { count: 'exact', head: true }),
      supabase.from('courses').select('id', { count: 'exact', head: true }),
      supabase.from('counsellors').select('id', { count: 'exact', head: true }),
      fetchAdminRequests(),
    ]);

  if (usersRes.error) errors.push(`users (${usersRes.error})`);
  if (collegesRes.error) errors.push('colleges');
  if (coursesRes.error) errors.push('courses');
  if (counsellorsRes.error) errors.push('counsellors');
  if (requestsRes.error) errors.push(`requests (${requestsRes.error})`);

  const studentsCount = usersRes.users.filter((u) => u.role !== 'admin').length;

  return {
    counts: {
      students: studentsCount,
      colleges: collegesRes.count ?? 0,
      courses: coursesRes.count ?? 0,
      counsellors: counsellorsRes.count ?? 0,
      requests: requestsRes.requests.length,
    },
    recentSignups: usersRes.users.slice(0, 5),
    recentRequests: requestsRes.requests.slice(0, 5),
    errors,
  };
}

/* -------------------------------------------------------------------------- */
/* Counsellors                                                                 */
/* -------------------------------------------------------------------------- */

export interface AdminCounsellorRecord {
  id: string;
  name: string;
  designation: string;
  stateId: string;
  state: string;
  workPhone: string;
  photoPath: string;
  photoUrl: string | null;
  isActive: boolean;
}

export async function fetchAdminCounsellors(): Promise<{
  items: AdminCounsellorRecord[];
  states: { id: string; name: string }[];
  error: string | null;
}> {
  if (!supabase) return { items: [], states: [], error: 'Supabase is not configured.' };
  const [counsellorsRes, statesRes] = await Promise.all([
    supabase.from('counsellors').select('*'),
    supabase.from('states').select('*'),
  ]);
  if (counsellorsRes.error) {
    return { items: [], states: [], error: counsellorsRes.error.message };
  }

  const states = ((statesRes.data ?? []) as GenericRow[])
    .map((r) => ({ id: asString(r.id), name: asString(r.name ?? r.state_name) }))
    .filter((s) => s.id && s.name)
    .sort((a, b) => a.name.localeCompare(b.name));

  const stateById: Record<string, string> = {};
  for (const s of states) stateById[s.id] = s.name;

  const items: AdminCounsellorRecord[] = ((counsellorsRes.data ?? []) as GenericRow[])
    .map((row) => {
      const photoPath = asString(row.photo_path ?? row.photo_url ?? row.image_url);
      const stateId = asString(row.state_id);
      return {
        id: asString(row.id),
        name: asString(row.name ?? row.full_name),
        designation: asString(row.designation ?? row.title),
        stateId,
        state: asString(row.state ?? row.state_name) || stateById[stateId] || '',
        workPhone: asString(row.work_phone ?? row.phone),
        photoPath,
        photoUrl: resolveBucketImageUrl(STORAGE_BUCKETS.counsellorPhotos, photoPath),
        isActive: asBool(row.is_active, row.active === false ? false : true),
      };
    })
    .filter((c) => c.id && c.name)
    .sort((a, b) => a.name.localeCompare(b.name));

  return { items, states, error: null };
}

export async function uploadCounsellorPhoto(file: File): Promise<{
  path: string | null;
  error: string | null;
}> {
  if (!supabase) return { path: null, error: 'Supabase is not configured.' };
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return { path: null, error: 'Only JPEG, PNG, WebP, or SVG images are allowed.' };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { path: null, error: 'Photo must be smaller than 5 MB.' };
  }
  const path = `photos/${Date.now()}-${sanitizeFileName(file.name)}`;
  const { error } = await supabase.storage
    .from(STORAGE_BUCKETS.counsellorPhotos)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) return { path: null, error: error.message };
  return { path, error: null };
}

export async function saveAdminCounsellor(input: {
  id?: string;
  name: string;
  designation: string;
  stateId: string;
  workPhone: string;
  photoPath: string;
  isActive: boolean;
}): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const parsedStateId = input.stateId.trim() ? Number(input.stateId.trim()) : null;
  const payload = {
    name: input.name.trim(),
    designation: input.designation.trim() || null,
    state_id: parsedStateId !== null && Number.isFinite(parsedStateId) ? parsedStateId : null,
    work_phone: input.workPhone.trim() || null,
    photo_path: input.photoPath.trim() || null,
    is_active: input.isActive,
  };
  const { error } = input.id
    ? await supabase.from('counsellors').update(payload).eq('id', input.id)
    : await supabase.from('counsellors').insert(payload);
  return { error: error ? error.message : null };
}

export async function setCounsellorActive(
  id: string,
  isActive: boolean,
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase
    .from('counsellors')
    .update({ is_active: isActive })
    .eq('id', id);
  return { error: error ? error.message : null };
}

export async function deleteAdminCounsellor(id: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase.from('counsellors').delete().eq('id', id);
  return { error: error ? error.message : null };
}

/* -------------------------------------------------------------------------- */
/* Counselling Requests                                                        */
/* -------------------------------------------------------------------------- */

export const REQUEST_STATUSES = ['new', 'contacted', 'closed'] as const;

export interface AdminRequestRecord {
  id: string;
  userId: string;
  studentName: string;
  studentPhone: string;
  course: string;
  marks: string;
  state: string;
  message: string;
  status: string;
  createdAt: string;
  consentAt: string;
}

export async function fetchAdminRequests(): Promise<{
  requests: AdminRequestRecord[];
  error: string | null;
}> {
  if (!supabase) {
    return { requests: [], error: 'Supabase is not configured.' };
  }

  const [reqRes, profilesRes, coursesRes, statesRes] = await Promise.all([
    supabase.from('counselling_requests').select('*'),
    supabase.from('profiles').select('*'),
    supabase.from('courses').select('*'),
    supabase.from('states').select('*'),
  ]);

  if (reqRes.error) {
    return { requests: [], error: reqRes.error.message };
  }

  const profileById: Record<string, { name: string; phone: string }> = {};
  for (const r of (profilesRes.data ?? []) as GenericRow[]) {
    const id = asString(r.id);
    if (id) {
      profileById[id] = {
        name: asString(r.full_name ?? r.name),
        phone: asString(r.phone),
      };
    }
  }

  const courseById: Record<string, string> = {};
  for (const r of (coursesRes.data ?? []) as GenericRow[]) {
    const id = asString(r.id);
    if (id) courseById[id] = asString(r.name ?? r.course_name ?? r.short_name);
  }

  const stateById: Record<string, string> = {};
  for (const r of (statesRes.data ?? []) as GenericRow[]) {
    const id = asString(r.id);
    if (id) stateById[id] = asString(r.name ?? r.state_name);
  }

  const requests: AdminRequestRecord[] = ((reqRes.data ?? []) as GenericRow[])
    .map((row) => {
      const userId = asString(row.user_id);
      const prof = profileById[userId];
      const courseId = asString(row.course_id);
      const stateId = asString(row.state_id);
      return {
        id: asString(row.id),
        userId,
        studentName: prof?.name || asString(row.student_name ?? row.name) || 'Student',
        studentPhone: prof?.phone || asString(row.phone),
        course: asString(row.course) || courseById[courseId] || '',
        marks: asString(row.marks),
        state: asString(row.state) || stateById[stateId] || '',
        message: asString(row.message),
        status: asString(row.status) || 'new',
        createdAt: asString(row.created_at),
        consentAt: asString(row.consent_at),
      };
    })
    .filter((r) => r.id)
    .sort((a, b) => Date.parse(b.createdAt || '0') - Date.parse(a.createdAt || '0'));

  return { requests, error: null };
}

export async function updateAdminRequest(
  id: string,
  updates: { status: string },
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase
    .from('counselling_requests')
    .update({ status: updates.status })
    .eq('id', id);
  return { error: error ? error.message : null };
}

export async function deleteAdminRequest(id: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { data, error } = await supabase
    .from('counselling_requests')
    .delete()
    .eq('id', id)
    .select('id');
  if (error) return { error: error.message };
  if (!data?.length) return { error: 'Request was not found or could not be deleted.' };
  return { error: null };
}

export async function deleteAllAdminRequests(): Promise<{
  deletedCount: number;
  error: string | null;
}> {
  if (!supabase) {
    return { deletedCount: 0, error: 'Supabase is not configured.' };
  }
  const { data, error, count } = await supabase
    .from('counselling_requests')
    .delete({ count: 'exact' })
    .not('id', 'is', 'null')
    .select('id');
  if (error) return { deletedCount: 0, error: error.message };
  const deletedCount = count ?? data?.length ?? 0;
  if (!deletedCount) {
    return { deletedCount: 0, error: 'No counselling requests were deleted.' };
  }
  return { deletedCount, error: null };
}

/* -------------------------------------------------------------------------- */
/* Content: Announcements, States, Cities, Logo Strip                          */
/* -------------------------------------------------------------------------- */

export interface AdminAnnouncementRecord {
  id: string;
  message: string;
  linkUrl: string;
  sortOrder: string;
  isActive: boolean;
}

export interface AdminStateRecord {
  id: string;
  name: string;
  slug: string;
  isFeatured: boolean;
  sortOrder: number;
  usageCount: number;
}

export interface AdminCityRecord {
  id: string;
  stateId: string;
  stateName: string;
  name: string;
  slug: string;
  imagePath: string;
  imageUrl: string | null;
  isFeatured: boolean;
  usageCount: number;
}

export interface AdminStripCollegeRecord {
  id: string;
  name: string;
  slug: string;
  showInStrip: boolean;
}

export async function fetchAdminContentData(): Promise<{
  announcements: AdminAnnouncementRecord[];
  states: AdminStateRecord[];
  cities: AdminCityRecord[];
  stripColleges: AdminStripCollegeRecord[];
  error: string | null;
}> {
  if (!supabase) {
    return {
      announcements: [],
      states: [],
      cities: [],
      stripColleges: [],
      error: 'Supabase is not configured.',
    };
  }

  const [annRes, statesRes, citiesRes, collegesRes] = await Promise.all([
    supabase.from('announcements').select('*'),
    supabase.from('states').select('*'),
    supabase.from('cities').select('*'),
    supabase.from('colleges').select('*'),
  ]);

  const firstError = annRes.error ?? statesRes.error ?? citiesRes.error ?? collegesRes.error;
  if (firstError) {
    return {
      announcements: [],
      states: [],
      cities: [],
      stripColleges: [],
      error: firstError.message,
    };
  }

  const collegeRows = (collegesRes.data ?? []) as GenericRow[];
  const cityRows = (citiesRes.data ?? []) as GenericRow[];

  const stateUsage: Record<string, number> = {};
  const cityUsage: Record<string, number> = {};
  const cityStateById: Record<string, string> = {};
  for (const city of cityRows) {
    const cid = asString(city.id);
    const sid = asString(city.state_id);
    if (cid && sid) cityStateById[cid] = sid;
    if (sid) stateUsage[sid] = (stateUsage[sid] ?? 0) + 1;
  }
  for (const col of collegeRows) {
    const cid = asString(col.city_id);
    const sid = asString(col.state_id) || cityStateById[cid] || '';
    if (sid) stateUsage[sid] = (stateUsage[sid] ?? 0) + 1;
    if (cid) cityUsage[cid] = (cityUsage[cid] ?? 0) + 1;
  }

  const stateNameById: Record<string, string> = {};
  const states: AdminStateRecord[] = ((statesRes.data ?? []) as GenericRow[])
    .map((r) => {
      const id = asString(r.id);
      const name = asString(r.name ?? r.state_name);
      if (id) stateNameById[id] = name;
      return {
        id,
        name,
        slug: asString(r.slug),
        isFeatured: r.is_featured === true,
        sortOrder: Number(r.sort_order) || 0,
        usageCount: stateUsage[id] ?? 0,
      };
    })
    .filter((s) => s.id && s.name)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));

  const cities: AdminCityRecord[] = cityRows
    .map((r) => {
      const id = asString(r.id);
      const stateId = asString(r.state_id);
      const imagePath = asString(r.image_path ?? r.image_url ?? r.photo_url);
      return {
        id,
        stateId,
        stateName: stateNameById[stateId] ?? '',
        name: asString(r.name ?? r.city_name),
        slug: asString(r.slug),
        imagePath,
        imageUrl: resolveBucketImageUrl(STORAGE_BUCKETS.cityImages, imagePath),
        isFeatured: r.is_featured === true,
        usageCount: cityUsage[id] ?? 0,
      };
    })
    .filter((c) => c.id && c.name)
    .sort((a, b) => a.name.localeCompare(b.name));

  const announcements: AdminAnnouncementRecord[] = ((annRes.data ?? []) as GenericRow[])
    .map((r) => ({
      id: asString(r.id),
      message: asString(r.text ?? r.message ?? r.title ?? r.content),
      linkUrl: asString(r.link ?? r.link_url ?? r.url ?? r.href),
      sortOrder: asString(r.sort_order ?? r.display_order),
      isActive: r.is_active === false ? false : r.active === false ? false : true,
    }))
    .filter((a) => a.id)
    .sort((a, b) => Number(a.sortOrder || 999) - Number(b.sortOrder || 999));

  const stripColleges: AdminStripCollegeRecord[] = collegeRows
    .map((r) => ({
      id: asString(r.id),
      name: asString(r.name ?? r.college_name),
      slug: asString(r.slug),
      showInStrip: r.show_in_strip === true,
    }))
    .filter((c) => c.id && c.name)
    .sort((a, b) => a.name.localeCompare(b.name));

  return { announcements, states, cities, stripColleges, error: null };
}

export async function saveAnnouncement(input: {
  id?: string;
  message: string;
  linkUrl: string;
  sortOrder: string;
  isActive: boolean;
}): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const payload = {
    text: input.message.trim(),
    link: input.linkUrl.trim() || null,
    sort_order: input.sortOrder ? Number(input.sortOrder) : null,
    is_active: input.isActive,
  };
  const { error } = input.id
    ? await supabase.from('announcements').update(payload).eq('id', input.id)
    : await supabase.from('announcements').insert(payload);
  return { error: error ? error.message : null };
}

export async function deleteAnnouncement(id: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase.from('announcements').delete().eq('id', id);
  return { error: error ? error.message : null };
}

export async function saveStateRecord(input: {
  id?: string;
  name: string;
  slug: string;
  isFeatured: boolean;
  sortOrder: number;
}): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const payload = {
    name: input.name.trim(),
    slug: slugify(input.slug || input.name),
    is_featured: input.isFeatured,
    sort_order: input.sortOrder,
  };
  const { error } = input.id
    ? await supabase.from('states').update(payload).eq('id', input.id)
    : await supabase.from('states').insert(payload);
  return { error: error ? error.message : null };
}

export async function deleteStateIfUnused(id: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const citiesRes = await supabase.from('cities').select('id').eq('state_id', id);
  const cityIds = ((citiesRes.data ?? []) as GenericRow[])
    .map((r) => asString(r.id))
    .filter(Boolean);
  const usedByCities = cityIds.length;
  let usedByColleges = 0;
  if (cityIds.length > 0) {
    const collegesCheck = await supabase
      .from('colleges')
      .select('id', { count: 'exact', head: true })
      .in('city_id', cityIds);
    usedByColleges = collegesCheck.count ?? 0;
  }
  if (usedByCities > 0 || usedByColleges > 0) {
    return {
      error: `Cannot delete this state because it is in use (${usedByCities} cities, ${usedByColleges} colleges).`,
    };
  }
  const { error } = await supabase.from('states').delete().eq('id', id);
  return { error: error ? error.message : null };
}

export async function uploadCityImage(file: File): Promise<{
  path: string | null;
  error: string | null;
}> {
  if (!supabase) return { path: null, error: 'Supabase is not configured.' };
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return { path: null, error: 'Only JPEG, PNG, WebP, or SVG images are allowed.' };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { path: null, error: 'City image must be smaller than 5 MB.' };
  }
  const path = `cities/${Date.now()}-${sanitizeFileName(file.name)}`;
  const { error } = await supabase.storage
    .from(STORAGE_BUCKETS.cityImages)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) return { path: null, error: error.message };
  return { path, error: null };
}

export async function saveCityRecord(input: {
  id?: string;
  stateId: string;
  name: string;
  slug: string;
  imagePath: string;
  isFeatured: boolean;
}): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const parsedStateId = input.stateId.trim() ? Number(input.stateId.trim()) : null;
  if (parsedStateId === null || !Number.isFinite(parsedStateId)) {
    return { error: 'Please select a valid state.' };
  }
  const payload = {
    state_id: parsedStateId,
    name: input.name.trim(),
    slug: slugify(input.slug || input.name),
    image_path: input.imagePath.trim() || null,
    is_featured: input.isFeatured,
  };
  const { error } = input.id
    ? await supabase.from('cities').update(payload).eq('id', input.id)
    : await supabase.from('cities').insert(payload);
  return { error: error ? error.message : null };
}

export async function deleteCityIfUnused(id: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const collegesCheck = await supabase
    .from('colleges')
    .select('id', { count: 'exact', head: true })
    .eq('city_id', id);
  const usedByColleges = collegesCheck.count ?? 0;
  if (usedByColleges > 0) {
    return {
      error: `Cannot delete this city because it is used by ${usedByColleges} ${
        usedByColleges === 1 ? 'college' : 'colleges'
      }.`,
    };
  }
  const { error } = await supabase.from('cities').delete().eq('id', id);
  return { error: error ? error.message : null };
}

export async function setCollegeStripFlag(
  id: string,
  showInStrip: boolean,
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase
    .from('colleges')
    .update({ show_in_strip: showInStrip })
    .eq('id', id);
  return { error: error ? error.message : null };
}
