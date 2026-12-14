import { ArrowLeft, CheckCircle2, Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SmartTicketPass } from '../../components/SmartTicketPass';
import { api, getApiErrorMessage } from '../../services/api';
import { Booking } from '../../types';

export function BookingConfirmationPage() {
  const { id } = useParams<{ id: string }>();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await api.get<{ success: boolean; data: Booking }>(`/bookings/${id}`);
        setBooking(res.data.data);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Could not load booking pass'));
      } finally {
        setLoading(false);
      }
    }
    if (id) load();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto h-96 rounded-2xl bg-white border border-slate-200 animate-pulse" />
    );
  }

  if (error || !booking) {
    return (
      <div className="max-w-2xl mx-auto bg-red-50 border border-red-200 rounded-2xl p-6 text-sm text-red-700">
        {error || 'Booking not found'}
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/bookings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft size={16} />
          <span>Back to Passes &amp; Bookings</span>
        </Link>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
        >
          <Printer size={15} />
          <span>Print Pass</span>
        </button>
      </div>

      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex items-start gap-3.5">
        <CheckCircle2 size={24} className="text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <h1 className="text-lg font-bold text-emerald-950">
            Smart Digital Entry Pass ({booking.status})
          </h1>
          <p className="text-sm text-emerald-800 mt-0.5">
            Scan the QR matrix, tap FASTag, or enter Gate PIN{' '}
            <span className="font-mono font-bold">{booking.entryPin}</span> for bay{' '}
            <span className="font-mono font-bold">{booking.slot?.slotNumber}</span>.
          </p>
        </div>
      </div>

      <SmartTicketPass booking={booking} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/availability"
          className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700"
        >
          View Facility Map
        </Link>
        <Link
          to="/bookings"
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
        >
          Manage Active Passes
        </Link>
      </div>
    </div>
  );
}
