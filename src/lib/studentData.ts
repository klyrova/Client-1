import { STORAGE_BUCKETS, type GenericRow } from './database.types';
import { formatInr, resolveBucketImageUrl } from './media';
import { supabase } from './supabase';

export interface SavedCollegeCard {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  city: string;
  state: string;
  coverUrl: string | null;
  accreditation: string;
  bestRank: string;
  annualFee: string;
  placementMedian: string;
}

export interface CompareCollegeRecord {
  id: string;
  slug: string;
  name: string;
  city: string;
  state: string;
  location: string;
  courses: string;
  annualFee: string;
  eligibility: string;
  rank: string;
  accreditation: string;
  placement: string;
  hostel: string;
}

export interface CounsellingOptionItem {
  id: string;
  name: string;
}

export interface CounsellingOptions {
  courses: CounsellingOptionItem[];
  states: CounsellingOptionItem[];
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

function formatMoney(value: unknown): string {
  const num = asNumber(value);
  if (num !== null) return `${formatInr(num)} / year`;
  return asString(value);
}

export async function fetchSavedColleges(userId: string): Promise<{
  items: SavedCollegeCard[];
  error: string | null;
}> {
  if (!supabase) {
    return { items: [], error: 'Supabase is not configured.' };
  }

  const { data: savedRows, error: savedError } = await supabase
    .from('saved_colleges')
    .select('*')
    .eq('user_id', userId);

  if (savedError) {
    return { items: [], error: savedError.message };
  }

  const collegeIds = Array.from(
    new Set(
      ((savedRows ?? []) as GenericRow[])
        .map((row) => asString(row.college_id))
        .filter(Boolean),
    ),
  );

  if (collegeIds.length === 0) {
    return { items: [], error: null };
  }

  const [collegesRes, coursesRes, ranksRes, citiesRes, statesRes] = await Promise.all([
    supabase.from('colleges').select('*').in('id', collegeIds),
    supabase.from('college_courses').select('*').in('college_id', collegeIds),
    supabase.from('college_ranks').select('*').in('college_id', collegeIds),
    supabase.from('cities').select('*'),
    supabase.from('states').select('*'),
  ]);

  const cityById: Record<string, { name: string; stateId: string }> = {};
  for (const row of (citiesRes.data ?? []) as GenericRow[]) {
    const id = asString(row.id);
    if (id) {
      cityById[id] = {
        name: asString(row.name ?? row.city_name),
        stateId: asString(row.state_id),
      };
    }
  }

  const stateById: Record<string, string> = {};
  for (const row of (statesRes.data ?? []) as GenericRow[]) {
    const id = asString(row.id);
    if (id) stateById[id] = asString(row.name ?? row.state_name);
  }

  const minFeeByCollege: Record<string, number> = {};
  for (const row of (coursesRes.data ?? []) as GenericRow[]) {
    const colId = asString(row.college_id);
    const fee = asNumber(
      row.annual_fee ?? row.fee_per_year ?? row.tuition_fee ?? row.fees ?? row.fee,
    );
    if (!colId || fee === null) continue;
    if (minFeeByCollege[colId] === undefined || fee < minFeeByCollege[colId]) {
      minFeeByCollege[colId] = fee;
    }
  }

  const bestRankByCollege: Record<string, { rank: number; label: string }> = {};
  for (const row of (ranksRes.data ?? []) as GenericRow[]) {
    const colId = asString(row.college_id);
    const rankNum = asNumber(
      row.rank ?? row.rank_value ?? row.nirf_rank ?? row.our_pick_order,
    );
    if (!colId || rankNum === null) continue;
    const label = asString(row.ranking_body ?? row.category ?? row.label) || 'Rank';
    if (!bestRankByCollege[colId] || rankNum < bestRankByCollege[colId].rank) {
      bestRankByCollege[colId] = { rank: rankNum, label };
    }
  }

  const items: SavedCollegeCard[] = ((collegesRes.data ?? []) as GenericRow[])
    .map((row) => {
      const id = asString(row.id);
      const name = asString(row.name ?? row.college_name);
      if (!id || !name) return null;
      const slug = asString(row.slug) || id;
      const cityInfo = cityById[asString(row.city_id)];
      const city = asString(row.city_name ?? row.city) || cityInfo?.name || '';
      const resolvedStateId = asString(row.state_id) || cityInfo?.stateId || '';
      const state = asString(row.state_name ?? row.state) || stateById[resolvedStateId] || '';
      const rankEntry = bestRankByCollege[id];
      const feeNum = minFeeByCollege[id];
      const placementRaw = row.median_package ?? row.placement_median;

      return {
        id,
        slug,
        name,
        shortName: asString(row.short_name ?? row.code),
        city,
        state,
        coverUrl: resolveBucketImageUrl(
          STORAGE_BUCKETS.collegeMedia,
          row.cover_path ?? row.cover_image_url ?? row.banner_url ?? row.hero_image_url ?? row.image_url,
        ),
        accreditation: asString(row.accreditation ?? row.naac_grade),
        bestRank: rankEntry ? `${rankEntry.label} #${rankEntry.rank}` : '',
        annualFee: feeNum !== undefined ? formatInr(feeNum) : '',
        placementMedian: asString(placementRaw) || (asNumber(placementRaw) !== null ? formatInr(asNumber(placementRaw)!) : ''),
      };
    })
    .filter((item): item is SavedCollegeCard => item !== null);

  return { items, error: collegesRes.error?.message ?? null };
}

export async function removeSavedCollege(
  userId: string,
  collegeId: string,
): Promise<string | null> {
  if (!supabase) return 'Supabase is not configured.';
  const { error } = await supabase
    .from('saved_colleges')
    .delete()
    .eq('user_id', userId)
    .eq('college_id', collegeId);
  return error ? error.message : null;
}

export async function fetchCompareCatalog(): Promise<{
  colleges: CompareCollegeRecord[];
  error: string | null;
}> {
  if (!supabase) {
    return { colleges: [], error: 'Supabase is not configured.' };
  }

  const [collegesRes, coursesRes, ranksRes, citiesRes, statesRes, allCoursesRes] =
    await Promise.all([
      supabase.from('colleges').select('*'),
      supabase.from('college_courses').select('*'),
      supabase.from('college_ranks').select('*'),
      supabase.from('cities').select('*'),
      supabase.from('states').select('*'),
      supabase.from('courses').select('*'),
    ]);

  if (collegesRes.error) {
    return { colleges: [], error: collegesRes.error.message };
  }

  const cityById: Record<string, { name: string; stateId: string }> = {};
  for (const row of (citiesRes.data ?? []) as GenericRow[]) {
    const id = asString(row.id);
    if (id) {
      cityById[id] = {
        name: asString(row.name ?? row.city_name),
        stateId: asString(row.state_id),
      };
    }
  }

  const stateById: Record<string, string> = {};
  for (const row of (statesRes.data ?? []) as GenericRow[]) {
    const id = asString(row.id);
    if (id) stateById[id] = asString(row.name ?? row.state_name);
  }

  const courseNameById: Record<string, string> = {};
  for (const row of (allCoursesRes.data ?? []) as GenericRow[]) {
    const id = asString(row.id);
    if (id) courseNameById[id] = asString(row.short_name ?? row.name ?? row.course_name);
  }

  const coursesByCol: Record<string, { names: string[]; minFee: number | null; eligibility: string[] }> = {};
  for (const row of (coursesRes.data ?? []) as GenericRow[]) {
    const colId = asString(row.college_id);
    if (!colId) continue;
    if (!coursesByCol[colId]) {
      coursesByCol[colId] = { names: [], minFee: null, eligibility: [] };
    }
    const name =
      asString(row.course_short_name ?? row.short_name ?? row.course_name ?? row.name) ||
      courseNameById[asString(row.course_id)] ||
      '';
    if (name && !coursesByCol[colId].names.includes(name)) {
      coursesByCol[colId].names.push(name);
    }
    const fee = asNumber(
      row.annual_fee ?? row.fee_per_year ?? row.tuition_fee ?? row.fees ?? row.fee,
    );
    if (fee !== null && (coursesByCol[colId].minFee === null || fee < coursesByCol[colId].minFee!)) {
      coursesByCol[colId].minFee = fee;
    }
    const explicitElig = asString(row.eligibility ?? row.eligibility_criteria);
    const qual = asString(row.qualification);
    const minPct = asNumber(row.min_percent ?? row.min_percentage ?? row.minimum_percentage);
    const composedElig = [qual, minPct !== null ? `min. ${minPct}%` : '']
      .filter(Boolean)
      .join(' · ');
    const elig = explicitElig || composedElig;
    if (elig && !coursesByCol[colId].eligibility.includes(elig)) {
      coursesByCol[colId].eligibility.push(elig);
    }
  }

  const rankByCol: Record<string, { rank: number; label: string }> = {};
  for (const row of (ranksRes.data ?? []) as GenericRow[]) {
    const colId = asString(row.college_id);
    const nirfRank = asNumber(row.nirf_rank);
    const otherRank = asNumber(row.rank ?? row.rank_value);
    const pickOrder = asNumber(row.our_pick_order);
    const rankNum = nirfRank ?? otherRank ?? pickOrder;
    if (!colId || rankNum === null) continue;
    const explicitLabel = asString(row.ranking_body ?? row.category ?? row.label);
    const label = explicitLabel || (nirfRank !== null ? 'NIRF' : pickOrder !== null ? 'Our pick' : 'Rank');
    if (!rankByCol[colId] || rankNum < rankByCol[colId].rank) {
      rankByCol[colId] = { rank: rankNum, label };
    }
  }

  const colleges: CompareCollegeRecord[] = ((collegesRes.data ?? []) as GenericRow[])
    .filter((row) => {
      const status = asString(row.status).toLowerCase();
      if (status === 'draft' || status === 'archived') return false;
      if (row.is_archived === true || row.is_active === false || row.is_published === false) {
        return false;
      }
      return true;
    })
    .map((row) => {
      const id = asString(row.id);
      const name = asString(row.name ?? row.college_name);
      if (!id || !name) return null;
      const slug = asString(row.slug) || id;
      const cityInfo = cityById[asString(row.city_id)];
      const city = asString(row.city_name ?? row.city) || cityInfo?.name || '';
      const resolvedStateId = asString(row.state_id) || cityInfo?.stateId || '';
      const state = asString(row.state_name ?? row.state) || stateById[resolvedStateId] || '';
      const address = asString(row.address ?? row.full_address);
      const location = address || [city, state].filter(Boolean).join(', ') || '—';

      const cMeta = coursesByCol[id];
      const rankMeta = rankByCol[id];

      const placementMedian = asString(row.median_package ?? row.placement_median);
      const placementRateRaw = row.placement_percent ?? row.placement_rate ?? row.placement_percentage;
      const placementRateNum = asNumber(placementRateRaw);
      const placementRate =
        placementRateNum !== null
          ? `${placementRateNum}% placed`
          : asString(placementRateRaw);
      const placement = [
        placementMedian ? `${placementMedian} median` : '',
        placementRate,
      ]
        .filter(Boolean)
        .join(' · ') || '—';

      const hostelFee =
        asString(row.hostel_fee_text) || formatMoney(row.hostel_fee);
      const hostelInfo = asString(row.hostel_details ?? row.hostel_summary ?? row.hostel_info);
      const hostel = [hostelFee, hostelInfo].filter(Boolean).join(' · ') || '—';

      return {
        id,
        slug,
        name,
        city,
        state,
        location,
        courses: cMeta && cMeta.names.length > 0 ? cMeta.names.join(', ') : '—',
        annualFee:
          cMeta && cMeta.minFee !== null ? `${formatInr(cMeta.minFee)} / year` : '—',
        eligibility:
          cMeta && cMeta.eligibility.length > 0 ? cMeta.eligibility[0] : '—',
        rank: rankMeta ? `${rankMeta.label} #${rankMeta.rank}` : '—',
        accreditation: asString(row.accreditation ?? row.naac_grade) || '—',
        placement,
        hostel,
      };
    })
    .filter((item): item is CompareCollegeRecord => item !== null)
    .sort((a, b) => a.name.localeCompare(b.name));

  return { colleges, error: null };
}

export async function fetchCounsellingOptions(): Promise<CounsellingOptions> {
  if (!supabase) return { courses: [], states: [] };
  const [coursesRes, statesRes] = await Promise.all([
    supabase.from('courses').select('*'),
    supabase.from('states').select('*'),
  ]);

  const courses: CounsellingOptionItem[] = ((coursesRes.data ?? []) as GenericRow[])
    .filter((r) => r.is_archived !== true)
    .map((r) => ({
      id: asString(r.id),
      name: asString(r.name ?? r.course_name ?? r.short_name),
    }))
    .filter((item) => item.id && item.name)
    .sort((a, b) => a.name.localeCompare(b.name));

  const states: CounsellingOptionItem[] = ((statesRes.data ?? []) as GenericRow[])
    .map((r) => ({
      id: asString(r.id),
      name: asString(r.name ?? r.state_name),
    }))
    .filter((item) => item.id && item.name)
    .sort((a, b) => a.name.localeCompare(b.name));

  return { courses, states };
}

export async function submitCounsellingRequest(input: {
  userId: string;
  name: string;
  phone: string;
  courseId: string;
  marks: string;
  stateId: string;
  message: string;
}): Promise<{ error: string | null }> {
  if (!supabase) {
    return { error: 'Supabase is not configured.' };
  }

  const trimmedMarks = input.marks.trim();
  let parsedMarks: number | null = null;
  if (trimmedMarks !== '') {
    const num = Number(trimmedMarks);
    if (!Number.isFinite(num) || num < 0 || num > 100) {
      return { error: 'Please enter a valid marks percentage between 0 and 100.' };
    }
    parsedMarks = num;
  }

  const courseId = input.courseId.trim() ? Number(input.courseId.trim()) : null;
  const stateId = input.stateId.trim() ? Number(input.stateId.trim()) : null;
  if (courseId !== null && !Number.isFinite(courseId)) {
    return { error: 'Please select a valid course.' };
  }
  if (stateId !== null && !Number.isFinite(stateId)) {
    return { error: 'Please select a valid preferred state.' };
  }

  // 1. Save name and phone to profiles
  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      full_name: input.name.trim(),
      phone: input.phone.trim(),
    })
    .eq('id', input.userId);

  if (profileError) {
    return { error: profileError.message };
  }

  // 2. Save the rest to counselling_requests with consent_at
  const { error: requestError } = await supabase
    .from('counselling_requests')
    .insert({
      user_id: input.userId,
      course_id: courseId,
      state_id: stateId,
      marks: parsedMarks,
      message: input.message.trim() || null,
      consent_at: new Date().toISOString(),
    });

  if (requestError) {
    return { error: requestError.message };
  }

  return { error: null };
}
