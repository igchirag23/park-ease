import { format } from 'date-fns';
import {
  ArrowRight,
  CalendarCheck,
  Car,
  IndianRupee,
  LogIn,
  LogOut,
  MapPin,
  PlusCircle,
  QrCode,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { HsrpPlateBadge } from '../../components/HsrpPlateBadge';
import { LiveOccupancyStrip } from '../../components/LiveOccupancyStrip';
import { CardSkeleton, TableSkeleton } from '../../components/LoadingSkeleton';
import { BookingStatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../services/api';
import { pushSnapshotToCloud } from '../../services/cloudSync';
import { Booking, FacilityTelemetry, ParkingZone, Vehicle } from '../../types';

export function UserDashboardPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [zones, setZones] = useState<ParkingZone[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [telemetry, setTelemetry] = useState<FacilityTelemetry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [bRes, zRes, vRes, tRes] = await Promise.all([
        api.get<{ success: boolean; data: Booking[] }>('/bookings/my'),
        api.get<{ success: boolean; data: ParkingZone[] }>('/zones'),
        api.get<{ success: boolean; data: Vehicle[] }>('/vehicles'),
        api.get<{ success: boolean; data: FacilityTelemetry }>('/zones/telemetry'),
      ]);
      setBookings(bRes.data.data);
      setZones(zRes.data.data);
      setVehicles(vRes.data.data);
      setTelemetry(tRes.data.data);

      pushSnapshotToCloud({
        updatedAt: new Date().toISOString(),
        source: 'Driver Dashboard',
        telemetry: tRes.data.data,
      }).catch(() => {});
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard data'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSimulateArrival = async (b: Booking) => {
    setActingId(b.id);
    try {
      await api.put(`/bookings/${b.id}/check-in`);
      toast.success(`Checked in to ${b.slot?.slotNumber} • Barrier opened!`);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not simulate arrival'));
    } finally {
      setActingId(null);
    }
  };

  const handleExitAndPay = async (b: Booking) => {
    setActingId(b.id);
    try {
      await api.put(`/bookings/${b.id}/exit`);
      toast.success(`Paid ₹${b.totalAmount} • Bay ${b.slot?.slotNumber} released!`);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not complete exit/payment'));
    } finally {
      setActingId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 bg-slate-200 rounded animate-pulse" />
        <CardSkeleton count={4} />
        <TableSkeleton rows={4} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-red-700 text-sm">
        {error}
      </div>
    );
  }

  const activeBooking = bookings.find((b) => b.status === 'ACTIVE');
  const upcomingBooking = bookings
    .filter((b) => b.status === 'CONFIRMED' || b.status === 'PENDING')
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())[0];

  const recentBookings = bookings.slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Live underground telemetry, active FASTag passes, and deck availability.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/availability"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors"
          >
            <MapPin size={16} />
            <span>Underground Map</span>
          </Link>
          <Link
            to="/book"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-xs transition-colors"
          >
            <PlusCircle size={16} />
            <span>Reserve Bay</span>
          </Link>
        </div>
      </div>

      {/* B. Live Occupancy Telemetry Strip */}
      {telemetry && <LiveOccupancyStrip telemetry={telemetry} />}

      {/* Active & Upcoming Pass Controls */}
      {(activeBooking || upcomingBooking) && (
        <div className="grid lg:grid-cols-2 gap-4">
          {activeBooking && (
            <div className="bg-white rounded-2xl border-2 border-emerald-200 p-5 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      Active Parked Session
                    </span>
                    <BookingStatusBadge status={activeBooking.status} />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Bay {activeBooking.slot?.slotNumber} &bull; {activeBooking.slot?.wing}
                  </h3>
                  <p className="text-xs text-slate-600">
                    PIN <span className="font-mono font-bold">{activeBooking.entryPin}</span> &bull; ₹{activeBooking.totalAmount} INR ({activeBooking.durationHours}h)
                  </p>
                </div>
                {activeBooking.vehicle && (
                  <HsrpPlateBadge
                    size="sm"
                    registrationNumber={activeBooking.vehicle.registrationNumber}
                    vehicleType={activeBooking.vehicle.vehicleType}
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/bookings/${activeBooking.id}/confirmation`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                >
                  <QrCode size={14} />
                  <span>Smart Ticket</span>
                </Link>
                <button
                  type="button"
                  disabled={actingId === activeBooking.id}
                  onClick={() => handleExitAndPay(activeBooking)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-60"
                >
                  <LogOut size={14} />
                  <span>Exit &amp; Pay ₹{activeBooking.totalAmount}</span>
                </button>
              </div>
            </div>
          )}

          {upcomingBooking && (
            <div className="bg-white rounded-2xl border border-amber-200 p-5 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                      Upcoming Reserved Pass
                    </span>
                    <BookingStatusBadge status={upcomingBooking.status} />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Bay {upcomingBooking.slot?.slotNumber} &bull; {upcomingBooking.slot?.wing}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {format(new Date(upcomingBooking.startTime), 'MMM d, h:mm a')} &ndash;{' '}
                    {format(new Date(upcomingBooking.endTime), 'h:mm a')} &bull; PIN{' '}
                    <span className="font-mono font-bold">{upcomingBooking.entryPin}</span>
                  </p>
                </div>
                {upcomingBooking.vehicle && (
                  <HsrpPlateBadge
                    size="sm"
                    registrationNumber={upcomingBooking.vehicle.registrationNumber}
                    vehicleType={upcomingBooking.vehicle.vehicleType}
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/bookings/${upcomingBooking.id}/confirmation`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                >
                  <QrCode size={14} />
                  <span>Open QR Pass</span>
                </Link>
                <button
                  type="button"
                  disabled={actingId === upcomingBooking.id}
                  onClick={() => handleSimulateArrival(upcomingBooking)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-60"
                >
                  <LogIn size={14} />
                  <span>Simulate Arrival Check-In</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Quick Actions + Level B1/B2 Occupancy */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Driver Actions</h2>
          <div className="space-y-2">
            {[
              {
                to: '/availability',
                title: 'Underground Map (B1 & B2)',
                sub: 'Filter Available, EV Charging, Compact',
                icon: MapPin,
              },
              {
                to: '/book',
                title: 'Reserve Bay (1–8 Hours)',
                sub: 'Dynamic ₹30–₹80/hr calculation',
                icon: IndianRupee,
              },
              {
                to: '/bookings',
                title: 'Smart QR & FASTag Passes',
                sub: 'Simulate scan, copy or export .txt receipt',
                icon: CalendarCheck,
              },
              {
                to: '/vehicles',
                title: 'HSRP Vehicle Profiles',
                sub: `${vehicles.length} vehicle${vehicles.length === 1 ? '' : 's'} saved`,
                icon: Car,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-slate-100 group-hover:bg-blue-100 text-slate-700 group-hover:text-blue-600 flex items-center justify-center transition-colors">
                      <Icon size={17} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-500">{item.sub}</p>
                    </div>
                  </div>
                  <ArrowRight size={15} className="text-slate-400 group-hover:text-blue-600" />
                </Link>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Deck Occupancy Overview
              </h2>
              <p className="text-xs text-slate-500">
                Level B1 (Main Deck ₹40/hr &bull; North Wing ₹50/hr) &amp; Level B2 (EV ₹80/hr &bull; Eco ₹30/hr)
              </p>
            </div>
            <Link
              to="/availability"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Open Map &rarr;
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {zones.map((z) => {
              const total = z.stats?.total || 1;
              const available = z.stats?.available || 0;
              const used = (z.stats?.occupied || 0) + (z.stats?.reserved || 0);
              const pct = Math.round((used / total) * 100);
              return (
                <div
                  key={z.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/60"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-cyan-300">
                      DECK {z.code}
                    </span>
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      {available} free
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 mt-2">{z.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{z.location}</p>
                  <div className="mt-3 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{pct}% utilized</span>
                    <span>
                      {z.stats?.occupied ?? 0} parked &bull; {z.stats?.reserved ?? 0} reserved
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Recent Booking Passes</h2>
          <Link
            to="/bookings"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            Manage All &rarr;
          </Link>
        </div>

        {recentBookings.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={CalendarCheck}
              title="No passes yet"
              description="Reserve your first underground bay from the live map."
              action={
                <Link
                  to="/availability"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                >
                  Open Map
                </Link>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3 font-semibold">Booking ID</th>
                  <th className="px-5 py-3 font-semibold">Bay &amp; Wing</th>
                  <th className="px-5 py-3 font-semibold">Plate</th>
                  <th className="px-5 py-3 font-semibold">Total (INR)</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Pass</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-900">
                      {b.bookingCode}
                      <span className="block text-[10px] text-slate-400">
                        PIN {b.entryPin}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-mono font-semibold text-slate-900">
                        {b.slot?.slotNumber}
                      </span>
                      <span className="text-xs text-slate-500 block">{b.slot?.wing}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      {b.vehicle && (
                        <HsrpPlateBadge
                          size="sm"
                          registrationNumber={b.vehicle.registrationNumber}
                          vehicleType={b.vehicle.vehicleType}
                        />
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-slate-900">
                      ₹{b.totalAmount}
                    </td>
                    <td className="px-5 py-3.5">
                      <BookingStatusBadge status={b.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        to={`/bookings/${b.id}/confirmation`}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                      >
                        Ticket
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
