import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileSpreadsheet, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { StatusBanner } from '../../components/admin/StatusBanner';
import {
  deleteAdminRequest,
  deleteAllAdminRequests,
  fetchAdminRequests,
  REQUEST_STATUSES,
  updateAdminRequest,
  type AdminRequestRecord,
} from '../../lib/adminOpsData';

function formatDate(raw: string): string {
  if (!raw) return '—';
  const parsed = Date.parse(raw);
  if (!Number.isFinite(parsed)) return raw;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(parsed));
}

type DeleteTarget =
  | { type: 'single'; request: AdminRequestRecord }
  | { type: 'all' }
  | null;

const REQUEST_EXPORT_HEADERS = [
  'Request ID',
  'Student',
  'Phone',
  'Course',
  'Marks',
  'State',
  'Message',
  'Status',
  'Created at',
  'Consent at',
];

const REQUEST_EXPORT_WIDTHS = [28, 28, 18, 24, 14, 20, 48, 16, 22, 22];

function escapeXml(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function excelColumnName(columnNumber: number): string {
  let number = columnNumber;
  let name = '';
  while (number > 0) {
    const remainder = (number - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    number = Math.floor((number - 1) / 26);
  }
  return name;
}

function excelDateSerial(raw: string): number | null {
  const timestamp = Date.parse(raw);
  if (!Number.isFinite(timestamp)) return null;
  const localTimestamp = timestamp - new Date(timestamp).getTimezoneOffset() * 60_000;
  return localTimestamp / 86_400_000 + 25_569;
}

async function createRequestsWorkbook(requests: AdminRequestRecord[]): Promise<Uint8Array> {
  const { strToU8, zipSync } = await import('fflate');
  const rows: (string | number | null)[][] = [
    REQUEST_EXPORT_HEADERS,
    ...requests.map((request) => [
      request.id,
      request.studentName,
      request.studentPhone,
      request.course,
      request.marks,
      request.state,
      request.message,
      request.status.replace('_', ' '),
      excelDateSerial(request.createdAt),
      excelDateSerial(request.consentAt),
    ]),
  ];

  const rowXml = rows
    .map((row, rowIndex) => {
      const cells = row
        .map((value, columnIndex) => {
          const address = `${excelColumnName(columnIndex + 1)}${rowIndex + 1}`;
          if (rowIndex === 0) {
            return `<c r="${address}" s="1" t="inlineStr"><is><t xml:space="preserve">${escapeXml(String(value ?? ''))}</t></is></c>`;
          }
          if (columnIndex >= 8) {
            return typeof value === 'number'
              ? `<c r="${address}" s="2"><v>${value.toFixed(10)}</v></c>`
              : `<c r="${address}" s="2"/>`;
          }
          return `<c r="${address}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(String(value ?? ''))}</t></is></c>`;
        })
        .join('');
      return `<row r="${rowIndex + 1}">${cells}</row>`;
    })
    .join('');

  const lastRow = rows.length;
  const lastColumn = excelColumnName(REQUEST_EXPORT_HEADERS.length);
  const worksheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <dimension ref="A1:${lastColumn}${lastRow}"/>
  <sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>
  <sheetFormatPr defaultRowHeight="15"/>
  <cols>${REQUEST_EXPORT_WIDTHS.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join('')}</cols>
  <sheetData>${rowXml}</sheetData>
  <autoFilter ref="A1:${lastColumn}${lastRow}"/>
</worksheet>`;

  return zipSync({
    '[Content_Types].xml': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        '</Types>',
    ),
    '_rels/.rels': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>',
    ),
    'xl/workbook.xml': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        '<sheets><sheet name="Counselling Requests" sheetId="1" r:id="rId1"/></sheets>' +
        '</workbook>',
    ),
    'xl/_rels/workbook.xml.rels': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
        '</Relationships>',
    ),
    'xl/styles.xml': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        '<numFmts count="1"><numFmt numFmtId="164" formatCode="dd mmm yyyy hh:mm"/></numFmts>' +
        '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
        '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
        '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
        '<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>' +
        '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
        '</styleSheet>',
    ),
    'xl/worksheets/sheet1.xml': strToU8(worksheetXml),
  });
}

export function AdminRequestsPage() {
  const [searchParams] = useSearchParams();
  const highlightId = searchParams.get('highlight')?.trim() ?? '';
  const highlightedRowRef = useRef<HTMLTableRowElement | null>(null);

  const [requests, setRequests] = useState<AdminRequestRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    const res = await fetchAdminRequests();
    setRequests(res.requests);
    if (res.error) setBanner({ type: 'error', message: res.error });
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!highlightId || isLoading) return;
    highlightedRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlightId, isLoading, requests]);

  const handleUpdate = async (
    id: string,
    updates: { status: string },
  ) => {
    setUpdatingId(id);
    setBanner(null);
    const res = await updateAdminRequest(id, updates);
    setUpdatingId(null);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setRequests((prev) =>
      prev.map((req) =>
        req.id === id
          ? {
              ...req,
              status: updates.status,
            }
          : req,
      ),
    );
    setBanner({ type: 'success', message: 'Counselling request updated.' });
  };

  const dateRangeValid = !fromDate || !toDate || fromDate <= toDate;
  const filteredRequests = useMemo(() => {
    if (!dateRangeValid) return [];
    const from = fromDate
      ? new Date(`${fromDate}T00:00:00`).getTime()
      : Number.NEGATIVE_INFINITY;
    const to = toDate
      ? new Date(`${toDate}T23:59:59.999`).getTime()
      : Number.POSITIVE_INFINITY;

    return requests.filter((request) => {
      if (!fromDate && !toDate) return true;
      const createdAt = Date.parse(request.createdAt);
      return Number.isFinite(createdAt) && createdAt >= from && createdAt <= to;
    });
  }, [requests, fromDate, toDate, dateRangeValid]);

  const handleExport = async () => {
    if (!filteredRequests.length || !dateRangeValid) return;
    setIsExporting(true);
    setBanner(null);

    try {
      const bytes = await createRequestsWorkbook(filteredRequests);
      const buffer = new ArrayBuffer(bytes.byteLength);
      new Uint8Array(buffer).set(bytes);
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const rangeLabel =
        fromDate && toDate
          ? `${fromDate}_to_${toDate}`
          : fromDate
            ? `from_${fromDate}`
            : toDate
              ? `through_${toDate}`
              : new Date().toISOString().slice(0, 10);
      link.href = objectUrl;
      link.download = `counselling-requests-${rangeLabel}.xlsx`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
    } catch (error) {
      const details = error instanceof Error ? error.message : 'Unknown export error.';
      setBanner({ type: 'error', message: `Excel export failed: ${details}` });
    } finally {
      setIsExporting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setIsDeleting(true);
    setBanner(null);

    try {
      if (target.type === 'all') {
        const result = await deleteAllAdminRequests();
        if (result.error) {
          setBanner({ type: 'error', message: result.error });
          return;
        }
        setRequests([]);
        setBanner({
          type: 'success',
          message: `${result.deletedCount} counselling requests deleted.`,
        });
        return;
      }

      const result = await deleteAdminRequest(target.request.id);
      if (result.error) {
        setBanner({ type: 'error', message: result.error });
        return;
      }
      setRequests((current) => current.filter((request) => request.id !== target.request.id));
      setBanner({
        type: 'success',
        message: `Request from ${target.request.studentName} deleted.`,
      });
    } catch (error) {
      const details = error instanceof Error ? error.message : 'Unknown deletion error.';
      setBanner({ type: 'error', message: `Could not delete the request: ${details}` });
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Counselling requests
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Review requests, update status, export records by date, and manage deletions.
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

      <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 shadow-xs lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold text-ink">Filter requests by date</p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div>
              <label htmlFor="requests-from-date" className="block text-xs font-medium text-ink-muted">
                From
              </label>
              <input
                id="requests-from-date"
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) => setFromDate(event.target.value)}
                className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none sm:w-44"
              />
            </div>
            <div>
              <label htmlFor="requests-to-date" className="block text-xs font-medium text-ink-muted">
                To
              </label>
              <input
                id="requests-to-date"
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) => setToDate(event.target.value)}
                className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none sm:w-44"
              />
            </div>
            {(fromDate || toDate) && (
              <button
                type="button"
                onClick={() => {
                  setFromDate('');
                  setToDate('');
                }}
                className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
              >
                Clear dates
              </button>
            )}
          </div>
          {!dateRangeValid && (
            <p className="mt-2 text-xs text-rose-700">The start date must be on or before the end date.</p>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <p className="text-xs text-ink-muted">
            Showing <span className="font-semibold text-ink">{filteredRequests.length}</span> of{' '}
            <span className="font-semibold text-ink">{requests.length}</span> requests
          </p>
          <button
            type="button"
            disabled={isLoading || isExporting || filteredRequests.length === 0 || !dateRangeValid}
            onClick={() => void handleExport()}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-navy-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            {isExporting ? 'Preparing Excel...' : 'Export Excel'}
          </button>
          <button
            type="button"
            disabled={isLoading || isDeleting || requests.length === 0}
            onClick={() => setDeleteTarget({ type: 'all' })}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Clear all requests
          </button>
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line-subtle text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
                <th className="px-6 py-3.5">Student</th>
                <th className="px-6 py-3.5">Course &amp; profile</th>
                <th className="px-6 py-3.5">Message</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-xs text-ink-muted">
                    Loading requests...
                  </td>
                </tr>
              ) : filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-xs text-ink-muted">
                    {requests.length === 0
                      ? 'No counselling requests yet.'
                      : 'No requests match this date range.'}
                  </td>
                </tr>
              ) : (
                filteredRequests.map((req) => {
                  const isHighlighted = Boolean(highlightId && req.id === highlightId);
                  return (
                  <tr
                    key={req.id}
                    ref={isHighlighted ? highlightedRowRef : undefined}
                    className={`scroll-mt-24 align-top transition-colors ${
                      isHighlighted
                        ? 'bg-gold-soft/75 ring-1 ring-inset ring-gold-border'
                        : 'hover:bg-canvas/50'
                    }`}
                  >
                    <td className="px-6 py-4">
                      <p className="font-semibold text-ink">{req.studentName}</p>
                      {req.studentPhone && (
                        <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                          {req.studentPhone}
                        </p>
                      )}
                      {req.createdAt && (
                        <p className="mt-1 text-[11px] text-ink-subtle tabular-nums">
                          {formatDate(req.createdAt)}
                        </p>
                      )}
                    </td>

                    <td className="px-6 py-4 text-xs">
                      <p className="font-semibold text-ink">{req.course || '—'}</p>
                      <p className="mt-0.5 text-ink-muted">
                        {[req.marks ? `Marks: ${req.marks}` : '', req.state]
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </p>
                    </td>

                    <td className="max-w-xs px-6 py-4 text-xs leading-relaxed text-ink-muted">
                      {req.message || '—'}
                    </td>

                    <td className="px-6 py-4">
                      <select
                        aria-label={`Status for ${req.studentName}`}
                        disabled={updatingId === req.id}
                        value={req.status}
                        onChange={(e) =>
                          void handleUpdate(req.id, { status: e.target.value })
                        }
                        className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium capitalize text-ink focus:border-navy focus:outline-none disabled:opacity-60"
                      >
                        {REQUEST_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st.replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        aria-label={`Delete request from ${req.studentName}`}
                        disabled={isDeleting || updatingId === req.id}
                        onClick={() => setDeleteTarget({ type: 'single', request: req })}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 text-rose-700 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget?.type === 'all' ? 'Delete all requests?' : 'Delete this request?'}
        description={
          deleteTarget?.type === 'all'
            ? 'This permanently deletes every counselling request, including requests outside the selected date range. This action cannot be undone.'
            : `Permanently delete the counselling request from "${deleteTarget?.type === 'single' ? deleteTarget.request.studentName : ''}"? This action cannot be undone.`
        }
        confirmLabel="Delete"
        isBusy={isDeleting}
        onCancel={() => {
          if (!isDeleting) setDeleteTarget(null);
        }}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
