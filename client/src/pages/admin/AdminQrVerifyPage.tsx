import { format } from 'date-fns';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  KeyRound,
  LogIn,
  LogOut,
  MapPin,
  QrCode,
  Search,
  User as UserIcon,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { HsrpPlateBadge } from '../../components/HsrpPlateBadge';
import { BookingStatusBadge } from '../../components/StatusBadge';
import { api, getApiErrorMessage } from '../../services/api';
import { Booking } from '../../types';

export function AdminQrVerifyPage() {
  const [codeInput, setCodeInput] = useState('');
  const [verifiedBooking, setVerifiedBooking] = useState<Booking | null>(null);
  const [activePills, setActivePills] = useState<Booking[]>([]);
  const [searching, setSearching] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadQueue = async () => {
    try {
      const res = await api.get<{ success: boolean; data: Booking[] }>('/admin/bookings');
      setActivePills(
        res.data.data
          .filter((b) => b.status === 'CONFIRMED' || b.status === 'ACTIVE')
          .slice(0, 8)
      );
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadQueue();
  }, []);

  const verifyCode = async (rawCode: string) => {
    const trimmed = rawCode.trim();
    if (!trimmed) {
      setError('Enter a Booking ID (e.g. PK-8492) or License Plate (e.g. MH-12-AB-1042).');
      return;
    }

    setSearching(true);
    setError(null);
    try {
      const encoded = encodeURIComponent(trimmed);
      const res = await api.get<{ success: boolean; data: Booking }>(
        `/admin/bookings/verify/${encoded}`
      );
      setVerifiedBooking(res.data.data);
    } catch (err) {
      setVerifiedBooking(null);
      setError(getApiErrorMessage(err, 'No matching pass found'));
    } finally {
      setSearching(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    verifyCode(codeInput);
  };

  const handleCheckIn = async () => {
    if (!verifiedBooking) return;
    setProcessing(true);
    try {
      await api.put(`/admin/bookings/${verifiedBooking.id}/check-in`);
      toast.success(`Barrier opened for ${verifiedBooking.bookingCode}!`);
      await verifyCode(verifiedBooking.bookingCode);
      await loadQueue();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Check-in failed'));
    } finally {
      setProcessing(false);
    }
  };

  const handleCheckOut = async () => {
    if (!verifiedBooking) return;
    setProcessing(true);
    try {
      await api.put(`/admin/bookings/${verifiedBooking.id}/check-out`);
      toast.success(
        `Session completed (${verifiedBooking.bookingCode}) • ₹${verifiedBooking.totalAmount} settled & bay released.`
      );
      await verifyCode(verifiedBooking.bookingCode);
      await loadQueue();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Check-out failed'));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Gate Terminal Pass Verification
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Look up any Booking ID (e.g. PK-8492) or License Plate to open barriers (Check-IN) or complete sessions (Check-OUT).
        </p>
      </div>

      {/* Quick-Select Active Pass Pills */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Quick-Select Active / Confirmed Passes
        </p>
        {activePills.length === 0 ? (
          <p className="text-xs text-slate-500">No active or confirmed passes right now.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {activePills.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCodeInput(item.bookingCode);
                  verifyCode(item.bookingCode);
                }}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium transition-all ${
                  verifiedBooking?.id === item.id
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-blue-50/60'
                }`}
              >
                <span className="font-mono font-bold">{item.bookingCode}</span>
                <span className="opacity-75">&bull; {item.slot?.slotNumber}</span>
                <span className="font-mono text-[10px] opacity-80">
                  ({item.vehicle?.registrationNumber})
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Gate Lookup */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <QrCode size={18} className="text-blue-600" />
              <span>Gate Terminal Lookup</span>
            </h2>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Booking ID, License Plate, or QR Payload
                </label>
                <div className="relative">
                  <Search
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder="PK-8492 or MH-12-AB-1042"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={searching}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-60"
              >
                {searching ? 'Searching Gate Records...' : 'Verify Pass'}
              </button>
            </form>

            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>
        </div>

        {/* Verification Panel */}
        <div className="lg:col-span-7">
          {!verifiedBooking ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center h-full flex flex-col items-center justify-center">
              <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mb-3">
                <QrCode size={24} />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                Gate Terminal Standby
              </h3>
              <p className="text-sm text-slate-500 max-w-sm mt-1">
                Enter a Booking ID (like PK-8492), license plate, or click a quick-select pill above to control the barrier.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 bg-[#0B1220] text-white flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-mono text-cyan-400 uppercase tracking-wider">
                    Verified Gate Pass
                  </p>
                  <p className="font-mono text-xl font-bold mt-0.5">
                    {verifiedBooking.bookingCode}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-800 text-amber-300 flex items-center gap-1">
                    <KeyRound size={12} /> PIN {verifiedBooking.entryPin}
                  </span>
                  <BookingStatusBadge status={verifiedBooking.status} />
                </div>
              </div>

              <div className="p-6 space-y-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <UserIcon size={13} /> Driver
                    </p>
                    <p className="font-semibold text-slate-900">
                      {verifiedBooking.user?.name}
                    </p>
                    <p className="text-xs text-slate-500">{verifiedBooking.user?.phone}</p>
                    <p className="font-mono text-xs font-bold text-blue-700 pt-1">
                      Total: ₹{verifiedBooking.totalAmount} ({verifiedBooking.durationHours}h)
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin size={13} /> Bay {verifiedBooking.slot?.slotNumber} &bull;{' '}
                      {verifiedBooking.slot?.wing}
                    </p>
                    {verifiedBooking.vehicle && (
                      <HsrpPlateBadge
                        size="sm"
                        registrationNumber={verifiedBooking.vehicle.registrationNumber}
                        vehicleType={verifiedBooking.vehicle.vehicleType}
                      />
                    )}
                    <p className="text-xs text-slate-500">
                      {verifiedBooking.vehicle?.brand} {verifiedBooking.vehicle?.model}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="space-y-1 text-xs">
                    <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <Clock size={14} className="text-blue-600" />
                      Scheduled Window
                    </p>
                    <p className="text-slate-600">
                      {format(new Date(verifiedBooking.startTime), 'EEE, MMM d • h:mm a')}{' '}
                      &ndash; {format(new Date(verifiedBooking.endTime), 'h:mm a')}
                    </p>
                    {verifiedBooking.checkInTime && (
                      <p className="text-emerald-700 font-medium">
                        Checked in:{' '}
                        {format(new Date(verifiedBooking.checkInTime), 'MMM d, h:mm a')}
                      </p>
                    )}
                    {verifiedBooking.checkOutTime && (
                      <p className="text-blue-700 font-medium">
                        Checked out:{' '}
                        {format(new Date(verifiedBooking.checkOutTime), 'MMM d, h:mm a')}
                      </p>
                    )}
                  </div>

                  <div className="p-2 bg-white rounded-xl border border-slate-200">
                    <QRCodeSVG value={verifiedBooking.qrCodeData} size={84} />
                  </div>
                </div>

                {/* Gate Barrier Actions */}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {(verifiedBooking.status === 'CONFIRMED' ||
                    verifiedBooking.status === 'PENDING') && (
                    <button
                      disabled={processing}
                      onClick={handleCheckIn}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-xs disabled:opacity-60"
                    >
                      <LogIn size={16} />
                      <span>{processing ? 'Opening Barrier...' : 'Open Barrier (Check-IN)'}</span>
                    </button>
                  )}

                  {verifiedBooking.status === 'ACTIVE' && (
                    <button
                      disabled={processing}
                      onClick={handleCheckOut}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold shadow-xs disabled:opacity-60"
                    >
                      <LogOut size={16} />
                      <span>
                        {processing
                          ? 'Completing...'
                          : `Complete Session (Check-OUT • ₹${verifiedBooking.totalAmount})`}
                      </span>
                    </button>
                  )}

                  {verifiedBooking.status === 'COMPLETED' && (
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 bg-blue-50 px-3.5 py-2 rounded-xl border border-blue-200">
                      <CheckCircle2 size={16} /> Session completed and bay released.
                    </span>
                  )}

                  {(verifiedBooking.status === 'CANCELLED' ||
                    verifiedBooking.status === 'EXPIRED') && (
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-red-700 bg-red-50 px-3.5 py-2 rounded-xl border border-red-200">
                      <AlertCircle size={16} /> Pass is {verifiedBooking.status.toLowerCase()} and
                      cannot open gate.
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
