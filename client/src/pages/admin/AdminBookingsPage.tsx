import { format } from 'date-fns';
import {
  CheckCircle2,
  ClipboardList,
  LogIn,
  LogOut,
  Search,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ConfirmModal } from '../../components/ConfirmModal';
import { EmptyState } from '../../components/EmptyState';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { BookingStatusBadge } from '../../components/StatusBadge';
import { api, getApiErrorMessage } from '../../services/api';
import { Booking, ParkingZone } from '../../types';

export function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [zones, setZones] = useState<ParkingZone[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [zoneFilter, setZoneFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, zRes] = await Promise.all([
        api.get<{ success: boolean; data: Booking[] }>('/admin/bookings', {
          params: {
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
            ...(zoneFilter !== 'ALL' ? { zoneId: zoneFilter } : {}),
            ...(dateFilter ? { date: dateFilter } : {}),
          },
        }),
        api.get<{ success: boolean; data: ParkingZone[] }>('/zones'),
      ]);
      setBookings(bRes.data.data);
      setZones(zRes.data.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load bookings'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, zoneFilter, dateFilter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleAction = async (
    booking: Booking,
    action: 'check-in' | 'check-out' | 'approve'
  ) => {
    setActionLoadingId(booking.id);
    try {
      await api.put(`/admin/bookings/${booking.id}/${action}`);
      toast.success(
        action === 'check-in'
          ? `${booking.bookingCode} checked in.`
          : action === 'check-out'
          ? `${booking.bookingCode} checked out.`
          : `${booking.bookingCode} approved.`
      );
      await loadBookings();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Action failed'));
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setActionLoadingId(cancelTarget.id);
    try {
      await api.put(`/admin/bookings/${cancelTarget.id}/cancel`);
      toast.success(`Booking ${cancelTarget.bookingCode} cancelled.`);
      setCancelTarget(null);
      await loadBookings();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not cancel booking'));
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Booking Management</h1>
        <p className="text-sm text-slate-500 mt-1">
          Search reservations, process vehicle check-ins and check-outs, or cancel bookings.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Code, user, plate, slot..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="ALL">All Statuses</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="ACTIVE">Active</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="EXPIRED">Expired</option>
          <option value="PENDING">Pending</option>
        </select>

        <select
          value={zoneFilter}
          onChange={(e) => setZoneFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="ALL">All Zones</option>
          {zones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        />
      </div>

      {loading ? (
        <TableSkeleton rows={8} />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No matching bookings"
          description="Adjust your search query or status filters."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3 font-semibold">Booking ID</th>
                  <th className="px-5 py-3 font-semibold">Driver</th>
                  <th className="px-5 py-3 font-semibold">Slot &amp; Vehicle</th>
                  <th className="px-5 py-3 font-semibold">Window</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-slate-900">
                      {b.bookingCode}
                      <span className="block text-[10px] font-medium text-slate-500">
                        PIN {b.entryPin} &bull; ₹{b.totalAmount}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{b.user?.name}</p>
                      <p className="text-xs text-slate-500">{b.user?.email}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-mono text-xs font-bold text-slate-900">
                        {b.slot?.slotNumber} &bull; {b.vehicle?.registrationNumber}
                      </p>
                      <p className="text-xs text-slate-500">{b.slot?.wing}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {format(new Date(b.startTime), 'MMM d, h:mm a')} &ndash;{' '}
                      {format(new Date(b.endTime), 'h:mm a')}
                    </td>
                    <td className="px-5 py-3.5">
                      <BookingStatusBadge status={b.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {b.status === 'PENDING' && (
                          <button
                            disabled={actionLoadingId === b.id}
                            onClick={() => handleAction(b, 'approve')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold"
                          >
                            <CheckCircle2 size={13} /> Approve
                          </button>
                        )}
                        {(b.status === 'CONFIRMED' || b.status === 'PENDING') && (
                          <button
                            disabled={actionLoadingId === b.id}
                            onClick={() => handleAction(b, 'check-in')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold"
                          >
                            <LogIn size={13} /> Check In
                          </button>
                        )}
                        {b.status === 'ACTIVE' && (
                          <button
                            disabled={actionLoadingId === b.id}
                            onClick={() => handleAction(b, 'check-out')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 text-xs font-semibold"
                          >
                            <LogOut size={13} /> Check Out
                          </button>
                        )}
                        {(b.status === 'CONFIRMED' ||
                          b.status === 'PENDING' ||
                          b.status === 'ACTIVE') && (
                          <button
                            disabled={actionLoadingId === b.id}
                            onClick={() => setCancelTarget(b)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-xs font-semibold"
                          >
                            <XCircle size={13} /> Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!cancelTarget}
        title="Cancel Booking as Admin?"
        description={`Cancel reservation ${cancelTarget?.bookingCode} for ${cancelTarget?.user?.name} (Slot ${cancelTarget?.slot?.slotNumber})?`}
        confirmLabel="Cancel Booking"
        isLoading={actionLoadingId === cancelTarget?.id}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
