import { format } from 'date-fns';
import {
  CalendarCheck,
  Eye,
  LogIn,
  LogOut,
  PlusCircle,
  QrCode,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { ConfirmModal } from '../../components/ConfirmModal';
import { EmptyState } from '../../components/EmptyState';
import { HsrpPlateBadge } from '../../components/HsrpPlateBadge';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { SmartTicketPass } from '../../components/SmartTicketPass';
import { BookingStatusBadge } from '../../components/StatusBadge';
import { api, getApiErrorMessage } from '../../services/api';
import { Booking, BookingStatus } from '../../types';

type TabKey = 'UPCOMING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED';

const tabs: Array<{ key: TabKey; label: string }> = [
  { key: 'UPCOMING', label: 'Upcoming' },
  { key: 'ACTIVE', label: 'Active' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'CANCELLED', label: 'Cancelled' },
  { key: 'EXPIRED', label: 'Expired' },
];

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [activeTab, setActiveTab] = useState<TabKey>('UPCOMING');
  const [loading, setLoading] = useState(true);
  const [passModalBooking, setPassModalBooking] = useState<Booking | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ success: boolean; data: Booking[] }>('/bookings/my');
      setBookings(res.data.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to fetch passes'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const filterByTab = (b: Booking, tab: TabKey): boolean => {
    if (tab === 'UPCOMING') {
      return b.status === 'CONFIRMED' || b.status === 'PENDING';
    }
    return b.status === (tab as BookingStatus);
  };

  const filtered = bookings.filter((b) => filterByTab(b, activeTab));

  const canCancel = (b: Booking) => {
    if (b.status !== 'CONFIRMED' && b.status !== 'PENDING') return false;
    return new Date() < new Date(b.startTime);
  };

  const handleSimulateArrival = async (b: Booking) => {
    setActingId(b.id);
    try {
      await api.put(`/bookings/${b.id}/check-in`);
      toast.success(`Arrival simulated for ${b.bookingCode} — Barrier opened!`);
      await loadBookings();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not check in'));
    } finally {
      setActingId(null);
    }
  };

  const handleExitAndPay = async (b: Booking) => {
    setActingId(b.id);
    try {
      await api.put(`/bookings/${b.id}/exit`);
      toast.success(`₹${b.totalAmount} settled & Bay ${b.slot?.slotNumber} released!`);
      await loadBookings();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not complete exit/pay'));
    } finally {
      setActingId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setActingId(cancelTarget.id);
    try {
      await api.put(`/bookings/${cancelTarget.id}/cancel`);
      toast.success(`Pass ${cancelTarget.bookingCode} cancelled & bay released.`);
      setCancelTarget(null);
      await loadBookings();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to cancel booking'));
    } finally {
      setActingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Active Pass Management &amp; Bookings
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Simulate arrival check-in, exit/pay, export receipts, or cancel reservations to release bays immediately.
          </p>
        </div>

        <Link
          to="/book"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-xs"
        >
          <PlusCircle size={16} />
          <span>New Booking</span>
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((tab) => {
          const count = bookings.filter((b) => filterByTab(b, tab.key)).length;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 ${
                isActive
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[11px] ${
                  isActive ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={`No ${activeTab.toLowerCase()} passes`}
          description="Passes matching this status will appear here."
          action={
            activeTab === 'UPCOMING' ? (
              <Link
                to="/availability"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
              >
                Browse Underground Map
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4">
          {filtered.map((b) => (
            <div
              key={b.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4 hover:border-slate-300 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-sm font-bold text-slate-900">
                    {b.bookingCode}
                  </span>
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                    PIN {b.entryPin}
                  </span>
                  <BookingStatusBadge status={b.status} />
                  <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    ₹{b.totalAmount} ({b.durationHours}h)
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-800">
                  Bay {b.slot?.slotNumber} &bull; {b.slot?.wing} &bull; {b.slot?.zone?.name}
                </p>
                <p className="text-xs text-slate-600">
                  {format(new Date(b.startTime), 'EEE, MMM d, yyyy • h:mm a')} &ndash;{' '}
                  {format(new Date(b.endTime), 'h:mm a')}
                </p>
                {b.vehicle && (
                  <div className="pt-0.5">
                    <HsrpPlateBadge
                      size="sm"
                      registrationNumber={b.vehicle.registrationNumber}
                      vehicleType={b.vehicle.vehicleType}
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(b.status === 'CONFIRMED' || b.status === 'PENDING') && (
                  <button
                    type="button"
                    disabled={actingId === b.id}
                    onClick={() => handleSimulateArrival(b)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-60"
                  >
                    <LogIn size={14} />
                    <span>Simulate Arrival</span>
                  </button>
                )}

                {b.status === 'ACTIVE' && (
                  <button
                    type="button"
                    disabled={actingId === b.id}
                    onClick={() => handleExitAndPay(b)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-60"
                  >
                    <LogOut size={14} />
                    <span>Exit &amp; Pay ₹{b.totalAmount}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setPassModalBooking(b)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                >
                  <QrCode size={14} />
                  <span>Smart Ticket</span>
                </button>

                <Link
                  to={`/bookings/${b.id}/confirmation`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                >
                  <Eye size={14} />
                  <span>Full Pass</span>
                </Link>

                {canCancel(b) && (
                  <button
                    type="button"
                    onClick={() => setCancelTarget(b)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700"
                  >
                    <XCircle size={14} />
                    <span>Cancel</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Smart Ticket Modal */}
      {passModalBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="max-w-2xl w-full relative">
            <button
              onClick={() => setPassModalBooking(null)}
              className="absolute -top-3 -right-3 z-10 h-8 w-8 rounded-full bg-white border border-slate-200 shadow-md flex items-center justify-center text-slate-600 hover:text-slate-900"
            >
              <X size={16} />
            </button>
            <SmartTicketPass booking={passModalBooking} compact />
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!cancelTarget}
        title="Cancel Pass & Release Bay?"
        description={`Cancel pass ${cancelTarget?.bookingCode} for bay ${cancelTarget?.slot?.slotNumber}? The bay will immediately return to Available status.`}
        confirmLabel="Yes, Cancel & Release"
        isLoading={actingId === cancelTarget?.id}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
