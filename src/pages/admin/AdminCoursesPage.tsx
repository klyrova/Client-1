import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Archive, Pencil, Plus, RotateCcw } from 'lucide-react';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { StatusBanner } from '../../components/admin/StatusBanner';
import {
  fetchAdminStreamsAndCourses,
  saveAdminCourse,
  saveAdminStream,
  setCourseActive,
  setStreamActive,
  slugify,
  type AdminCourseRecord,
  type AdminStreamRecord,
} from '../../lib/adminData';

type ArchiveTarget =
  | { kind: 'stream'; id: string; name: string }
  | { kind: 'course'; id: string; name: string }
  | null;

export function AdminCoursesPage() {
  const [streams, setStreams] = useState<AdminStreamRecord[]>([]);
  const [courses, setCourses] = useState<AdminCourseRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Stream form
  const [editingStreamId, setEditingStreamId] = useState<string | null>(null);
  const [streamName, setStreamName] = useState('');
  const [streamSlug, setStreamSlug] = useState('');
  const [savingStream, setSavingStream] = useState(false);

  // Course form
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseStreamId, setCourseStreamId] = useState('');
  const [courseName, setCourseName] = useState('');
  const [courseShortName, setCourseShortName] = useState('');
  const [courseSlug, setCourseSlug] = useState('');
  const [courseLevel, setCourseLevel] = useState('');
  const [courseDuration, setCourseDuration] = useState('');
  const [savingCourse, setSavingCourse] = useState(false);

  const [archiveTarget, setArchiveTarget] = useState<ArchiveTarget>(null);
  const [archiving, setArchiving] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    const res = await fetchAdminStreamsAndCourses();
    setStreams(res.streams);
    setCourses(res.courses);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const resetStreamForm = () => {
    setEditingStreamId(null);
    setStreamName('');
    setStreamSlug('');
  };

  const resetCourseForm = () => {
    setEditingCourseId(null);
    setCourseStreamId(streams[0]?.id ?? '');
    setCourseName('');
    setCourseShortName('');
    setCourseSlug('');
    setCourseLevel('');
    setCourseDuration('');
  };

  useEffect(() => {
    if (!courseStreamId && streams.length > 0) {
      setCourseStreamId(streams[0].id);
    }
  }, [streams, courseStreamId]);

  const handleStreamSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavingStream(true);
    setBanner(null);
    const res = await saveAdminStream({
      id: editingStreamId ?? undefined,
      name: streamName,
      slug: streamSlug || slugify(streamName),
    });
    setSavingStream(false);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setBanner({
      type: 'success',
      message: editingStreamId ? 'Stream updated.' : 'Stream added.',
    });
    resetStreamForm();
    await loadData();
  };

  const handleCourseSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!courseStreamId) {
      setBanner({ type: 'error', message: 'Please select a stream first.' });
      return;
    }
    setSavingCourse(true);
    setBanner(null);
    const res = await saveAdminCourse({
      id: editingCourseId ?? undefined,
      streamId: courseStreamId,
      name: courseName,
      shortName: courseShortName,
      slug: courseSlug || slugify(courseShortName || courseName),
      level: courseLevel,
      duration: courseDuration,
    });
    setSavingCourse(false);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setBanner({
      type: 'success',
      message: editingCourseId ? 'Course updated.' : 'Course added.',
    });
    resetCourseForm();
    await loadData();
  };

  const confirmArchive = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    setBanner(null);
    const res =
      archiveTarget.kind === 'stream'
        ? await setStreamActive(archiveTarget.id, false)
        : await setCourseActive(archiveTarget.id, false);
    setArchiving(false);
    setArchiveTarget(null);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setBanner({
      type: 'success',
      message: `${archiveTarget.kind === 'stream' ? 'Stream' : 'Course'} "${archiveTarget.name}" archived.`,
    });
    await loadData();
  };

  const handleRestore = async (kind: 'stream' | 'course', id: string, name: string) => {
    setBanner(null);
    const res =
      kind === 'stream'
        ? await setStreamActive(id, true)
        : await setCourseActive(id, true);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setBanner({ type: 'success', message: `"${name}" restored.` });
    await loadData();
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Streams &amp; Courses
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Add, edit, or archive streams and courses, and see which colleges offer each course.
        </p>
      </div>

      {banner && (
        <div className="mt-5">
          <StatusBanner
            type={banner.type}
            message={banner.message}
            onDismiss={() => setBanner(null)}
          />
        </div>
      )}

      {/* Streams section */}
      <section className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs lg:col-span-4">
          <h2 className="font-display text-lg font-bold text-ink">
            {editingStreamId ? 'Edit stream' : 'Add stream'}
          </h2>
          <form onSubmit={(e) => void handleStreamSubmit(e)} className="mt-4 space-y-4">
            <div>
              <label htmlFor="stream-name" className="block text-xs font-semibold text-ink">
                Name
              </label>
              <input
                id="stream-name"
                type="text"
                required
                value={streamName}
                onChange={(e) => {
                  setStreamName(e.target.value);
                  if (!editingStreamId) setStreamSlug(slugify(e.target.value));
                }}
                placeholder="Engineering"
                className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="stream-slug" className="block text-xs font-semibold text-ink">
                Slug
              </label>
              <input
                id="stream-slug"
                type="text"
                required
                value={streamSlug}
                onChange={(e) => setStreamSlug(e.target.value)}
                placeholder="engineering"
                className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={savingStream}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-navy hover:bg-gold-hover disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {savingStream ? 'Saving...' : editingStreamId ? 'Update stream' : 'Add stream'}
              </button>
              {editingStreamId && (
                <button
                  type="button"
                  onClick={resetStreamForm}
                  className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink hover:bg-canvas"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-xs lg:col-span-8">
          <div className="border-b border-line-subtle px-6 py-4">
            <h2 className="font-display text-lg font-bold text-ink">Streams</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line-subtle text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
                  <th className="px-6 py-3">Name</th>
                  <th className="px-6 py-3">Slug</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {isLoading ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-xs text-ink-muted">
                      Loading streams...
                    </td>
                  </tr>
                ) : streams.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-xs text-ink-muted">
                      No streams found yet.
                    </td>
                  </tr>
                ) : (
                  streams.map((stream) => (
                    <tr key={stream.id}>
                      <td className="px-6 py-3 font-semibold text-ink">{stream.name}</td>
                      <td className="px-6 py-3 text-xs text-ink-muted">{stream.slug}</td>
                      <td className="px-6 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            stream.isActive
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-canvas text-ink-subtle border border-line'
                          }`}
                        >
                          {stream.isActive ? 'Active' : 'Archived'}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingStreamId(stream.id);
                              setStreamName(stream.name);
                              setStreamSlug(stream.slug);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink hover:bg-canvas"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            Edit
                          </button>
                          {stream.isActive ? (
                            <button
                              type="button"
                              onClick={() =>
                                setArchiveTarget({
                                  kind: 'stream',
                                  id: stream.id,
                                  name: stream.name,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink-muted hover:bg-canvas hover:text-ink"
                            >
                              <Archive className="h-3 w-3" aria-hidden="true" />
                              Archive
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleRestore('stream', stream.id, stream.name)}
                              className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink hover:bg-canvas"
                            >
                              <RotateCcw className="h-3 w-3" aria-hidden="true" />
                              Restore
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Courses section */}
      <section className="mt-10 space-y-6">
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
          <h2 className="font-display text-lg font-bold text-ink">
            {editingCourseId ? 'Edit course' : 'Add course'}
          </h2>
          <form onSubmit={(e) => void handleCourseSubmit(e)} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="course-stream" className="block text-xs font-semibold text-ink">
                Stream
              </label>
              <select
                id="course-stream"
                required
                value={courseStreamId}
                onChange={(e) => setCourseStreamId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
              >
                <option value="">Select stream</option>
                {streams.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="course-name" className="block text-xs font-semibold text-ink">
                Course name
              </label>
              <input
                id="course-name"
                type="text"
                required
                value={courseName}
                onChange={(e) => {
                  setCourseName(e.target.value);
                  if (!editingCourseId && !courseShortName) {
                    setCourseSlug(slugify(e.target.value));
                  }
                }}
                placeholder="Computer Science & Engineering"
                className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="course-short" className="block text-xs font-semibold text-ink">
                Short name
              </label>
              <input
                id="course-short"
                type="text"
                value={courseShortName}
                onChange={(e) => {
                  setCourseShortName(e.target.value);
                  if (!editingCourseId) setCourseSlug(slugify(e.target.value || courseName));
                }}
                placeholder="CSE"
                className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="course-slug" className="block text-xs font-semibold text-ink">
                Slug
              </label>
              <input
                id="course-slug"
                type="text"
                required
                value={courseSlug}
                onChange={(e) => setCourseSlug(e.target.value)}
                placeholder="cse"
                className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="course-level" className="block text-xs font-semibold text-ink">
                Level
              </label>
              <input
                id="course-level"
                type="text"
                value={courseLevel}
                onChange={(e) => setCourseLevel(e.target.value)}
                placeholder="Undergraduate"
                className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="course-duration" className="block text-xs font-semibold text-ink">
                Duration
              </label>
              <input
                id="course-duration"
                type="text"
                value={courseDuration}
                onChange={(e) => setCourseDuration(e.target.value)}
                placeholder="4 Years"
                className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-3">
              <button
                type="submit"
                disabled={savingCourse}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-navy hover:bg-gold-hover disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {savingCourse ? 'Saving...' : editingCourseId ? 'Update course' : 'Add course'}
              </button>
              {editingCourseId && (
                <button
                  type="button"
                  onClick={resetCourseForm}
                  className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink hover:bg-canvas"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
          <div className="border-b border-line-subtle px-6 py-4">
            <h2 className="font-display text-lg font-bold text-ink">Courses</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line-subtle text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
                  <th className="px-6 py-3">Course</th>
                  <th className="px-6 py-3">Stream</th>
                  <th className="px-6 py-3">Colleges offering</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-xs text-ink-muted">
                      Loading courses...
                    </td>
                  </tr>
                ) : courses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-xs text-ink-muted">
                      No courses found yet.
                    </td>
                  </tr>
                ) : (
                  courses.map((course) => (
                    <tr key={course.id} className="align-top">
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-ink">
                          {course.shortName ? `${course.shortName} · ` : ''}
                          {course.name}
                        </p>
                        {(course.level || course.duration) && (
                          <p className="mt-0.5 text-xs text-ink-muted">
                            {[course.level, course.duration].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-ink-muted">
                        {course.streamName || '—'}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-ink-muted">
                        {course.colleges.length === 0 ? (
                          <span className="text-ink-subtle">None</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {course.colleges.map((col) => (
                              <Link
                                key={col.id}
                                to={`/admin/colleges/${encodeURIComponent(col.id)}`}
                                className="rounded-md border border-line bg-canvas px-2 py-0.5 font-medium text-ink hover:border-navy"
                              >
                                {col.name}
                              </Link>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            course.isActive
                              ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border border-line bg-canvas text-ink-subtle'
                          }`}
                        >
                          {course.isActive ? 'Active' : 'Archived'}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCourseId(course.id);
                              setCourseStreamId(course.streamId);
                              setCourseName(course.name);
                              setCourseShortName(course.shortName);
                              setCourseSlug(course.slug);
                              setCourseLevel(course.level);
                              setCourseDuration(course.duration);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink hover:bg-canvas"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            Edit
                          </button>
                          {course.isActive ? (
                            <button
                              type="button"
                              onClick={() =>
                                setArchiveTarget({
                                  kind: 'course',
                                  id: course.id,
                                  name: course.name,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink-muted hover:bg-canvas hover:text-ink"
                            >
                              <Archive className="h-3 w-3" aria-hidden="true" />
                              Archive
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleRestore('course', course.id, course.name)}
                              className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink hover:bg-canvas"
                            >
                              <RotateCcw className="h-3 w-3" aria-hidden="true" />
                              Restore
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title={`Archive ${archiveTarget?.kind === 'stream' ? 'stream' : 'course'}?`}
        description={`"${archiveTarget?.name ?? ''}" will be archived and hidden from active lists. Nothing is permanently deleted.`}
        confirmLabel="Archive"
        isBusy={archiving}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={() => void confirmArchive()}
      />
    </div>
  );
}
