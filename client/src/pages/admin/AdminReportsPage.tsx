import { Download, Filter } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CardSkeleton } from '../../components/LoadingSkeleton';
import { api, getApiErrorMessage } from '../../services/api';
import { AdminReportData } from '../../types';

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function daysAheadIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function AdminReportsPage() {
  const [startDate, setStartDate] = useState(daysAgoIso(14));
  const [endDate, setEndDate] = useState(daysAheadIso(3));
  const [report, setReport] = useState<AdminReportData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ success: boolean; data: AdminReportData }>(
        '/admin/reports',
        { params: { startDate, endDate } }
      );
      setReport(res.data.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load analytics report'));
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleExportCsv = () => {
    if (!report) return;
    const rows = [
      ['Date', 'Total Bookings', 'Completed', 'Cancelled'],
      ...report.dailySeries.map((r) => [
        r.date,
        String(r.total),
        String(r.completed),
        String(r.cancelled),
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `parkease-report-${startDate}-to-${endDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('CSV report downloaded.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Reports &amp; Revenue Analytics
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Date-filtered utilization reports, ₹ INR revenue totals, and deck popularity.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={!report}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50"
        >
          <Download size={15} />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-end gap-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 self-center">
          <Filter size={15} />
          <span>Filter Range</span>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Start Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      {loading || !report ? (
        <CardSkeleton count={4} />
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {[
              { label: 'Range Revenue', value: `₹${(report.summary.totalRevenue ?? 0).toLocaleString('en-IN')}` },
              { label: 'Daily Bookings', value: report.summary.dailyBookings },
              { label: 'Weekly Bookings', value: report.summary.weeklyBookings },
              { label: 'Occupancy Rate', value: `${report.summary.occupancyRate}%` },
              { label: 'Completed', value: report.summary.completedBookings },
              { label: 'Cancelled', value: report.summary.cancelledBookings },
            ].map((item) => (
              <div
                key={item.label}
                className="bg-white rounded-2xl border border-slate-200 p-4"
              >
                <p className="text-xs font-medium text-slate-500">{item.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-2">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <h2 className="text-base font-semibold text-slate-900">Deck Popularity</h2>
              <p className="text-xs text-slate-500 mb-4">
                Booking volume across Level B1 and Level B2
              </p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.popularZones}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="code" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip />
                    <Bar dataKey="bookings" name="Bookings" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <h2 className="text-base font-semibold text-slate-900">Peak Usage Hours</h2>
              <p className="text-xs text-slate-500 mb-4">
                Hourly arrival volume within the filtered window
              </p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.peakUsageHours}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip />
                    <Bar dataKey="bookings" name="Bookings" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h2 className="text-base font-semibold text-slate-900">
              Daily Booking &amp; Completion Trend
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              {report.range.startDate} to {report.range.endDate}
            </p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={report.dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="total" name="Total" stroke="#2563eb" strokeWidth={2} />
                  <Line type="monotone" dataKey="completed" name="Completed" stroke="#10b981" strokeWidth={2} />
                  <Line type="monotone" dataKey="cancelled" name="Cancelled" stroke="#ef4444" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
