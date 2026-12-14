import { format } from 'date-fns';
import { Activity, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LiveOccupancyStrip } from '../../components/LiveOccupancyStrip';
import { CardSkeleton } from '../../components/LoadingSkeleton';
import { api, getApiErrorMessage } from '../../services/api';
import { pushSnapshotToCloud } from '../../services/cloudSync';
import { AdminDashboardData } from '../../types';

const PIE_COLORS = ['#2563eb', '#6366f1', '#10b981'];

const eventBadgeColor: Record<string, string> = {
  CREATED: 'bg-blue-50 text-blue-700 border-blue-200',
  CHECKED_IN: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CHECKED_OUT: 'bg-slate-100 text-slate-800 border-slate-300',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200',
  EXPIRED: 'bg-amber-50 text-amber-700 border-amber-200',
  MAINTENANCE_BLOCKED: 'bg-red-50 text-red-700 border-red-200',
  MAINTENANCE_UNBLOCKED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ success: boolean; data: AdminDashboardData }>(
        '/admin/dashboard'
      );
      const dash = res.data.data;
      setData(dash);
      pushSnapshotToCloud({
        updatedAt: new Date().toISOString(),
        source: 'Admin Gate Console',
        telemetry: {
          totalBays: dash.stats.totalSlots,
          availableNow: dash.stats.availableSlots,
          reservedCount: dash.stats.reservedSlots,
          parkedCount: dash.stats.occupiedSlots,
          sessionRevenue: dash.stats.sessionRevenue,
        },
      }).catch(() => {});
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load admin dashboard'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="space-y-6">
        <CardSkeleton count={4} />
        <CardSkeleton count={4} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700">
        {error || 'Dashboard unavailable'}
      </div>
    );
  }

  const { stats, charts, recentLogs } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Admin &amp; Gate Telemetry Console
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time bay occupancy, ₹ INR session revenue, deck utilization, and live audit stream.
          </p>
        </div>

        <button
          onClick={loadDashboard}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
        >
          <RefreshCw size={14} />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      {/* Live Occupancy Strip */}
      <LiveOccupancyStrip
        telemetry={{
          totalBays: stats.totalSlots,
          availableNow: stats.availableSlots,
          reservedCount: stats.reservedSlots,
          parkedCount: stats.occupiedSlots,
          maintenanceCount: stats.maintenanceSlots,
          activePassCount: stats.activePassCount,
          sessionRevenue: stats.sessionRevenue,
        }}
      />

      {/* Charts Row 1 */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-base font-semibold text-slate-900">Weekly Booking Trends</h2>
          <p className="text-xs text-slate-500 mb-4">
            Total vs completed sessions across the past 7 days
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.weeklyTrends}>
                <defs>
                  <linearGradient id="bookingsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="bookings"
                  name="Total Bookings"
                  stroke="#2563eb"
                  strokeWidth={2}
                  fill="url(#bookingsFill)"
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={0}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-base font-semibold text-slate-900">Peak Parking Hours</h2>
          <p className="text-xs text-slate-500 mb-4">
            Arrival demand across underground ramps
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.peakHours}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="hour" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="bookings" name="Bookings" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-base font-semibold text-slate-900">Vehicle Distribution</h2>
          <p className="text-xs text-slate-500 mb-4">
            Share of reservations across Car, Bike &amp; EV
          </p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.vehicleDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={4}
                >
                  {charts.vehicleDistribution.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-5 text-xs font-medium mt-2">
            {charts.vehicleDistribution.map((entry, idx) => (
              <span key={entry.name} className="flex items-center gap-1.5 text-slate-700">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                />
                {entry.name} ({entry.value})
              </span>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-base font-semibold text-slate-900">
            Deck Utilization (B1 &amp; B2)
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Occupancy percentage across underground levels ({stats.occupancyPercentage}% overall)
          </p>

          <div className="space-y-4">
            {charts.zoneUtilization.map((z) => (
              <div key={z.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-800">{z.name}</span>
                  <span className="text-xs font-medium text-slate-600">
                    {z.used}/{z.total} active ({z.utilization}%) &bull; {z.available} free
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all"
                    style={{ width: `${z.utilization}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Audit Feed */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity size={17} className="text-blue-600" />
            <h2 className="text-base font-semibold text-slate-900">Live Audit Feed</h2>
          </div>
          <span className="text-xs text-slate-500">
            Chronological stream of bookings, gate ops &amp; maintenance locks
          </span>
        </div>
        <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
          {recentLogs.map((log) => (
            <div
              key={log.id}
              className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded border ${
                    eventBadgeColor[log.eventType] ||
                    'bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  {log.eventType}
                </span>
                <span className="text-xs text-slate-700">
                  {log.notes ||
                    `${log.booking?.bookingCode || ''} • Bay ${
                      log.booking?.slot?.slotNumber || log.slot?.slotNumber || ''
                    }`}
                </span>
              </div>
              <span className="text-xs font-mono text-slate-400">
                {format(new Date(log.eventTime), 'MMM d, h:mm a')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
