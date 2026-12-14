import { format } from 'date-fns';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  KeyRound,
  Radio,
  ScanLine,
  ShieldCheck,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Booking } from '../types';
import { HsrpPlateBadge } from './HsrpPlateBadge';
import { BookingStatusBadge } from './StatusBadge';

interface SmartTicketPassProps {
  booking: Booking;
  compact?: boolean;
}

export function SmartTicketPass({ booking, compact = false }: SmartTicketPassProps) {
  const [scanning, setScanning] = useState(false);
  const [scanVerified, setScanVerified] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSimulateScan = () => {
    setScanning(true);
    setScanVerified(false);
    setTimeout(() => {
      setScanning(false);
      setScanVerified(true);
      toast.success(`NFC / QR Verified • Gate Entry PIN ${booking.entryPin}`);
    }, 1800);
  };

  const buildPassSummaryText = () => {
    return [
      '========================================',
      '        PARKEASE DIGITAL RECEIPT        ',
      '========================================',
      `Booking ID     : ${booking.bookingCode}`,
      `Gate Entry PIN : ${booking.entryPin}`,
      `Status         : ${booking.status}`,
      `Payment        : ${booking.paymentStatus}`,
      `----------------------------------------`,
      `Driver         : ${booking.user?.name || 'Driver'}`,
      `Vehicle Plate  : ${booking.vehicle?.registrationNumber || 'N/A'}`,
      `Vehicle Type   : ${booking.vehicle?.vehicleType || 'CAR'} (${booking.vehicle?.brand || ''} ${booking.vehicle?.model || ''})`,
      `Bay & Wing     : ${booking.slot?.slotNumber} (${booking.slot?.wing || booking.slot?.zone?.name || 'Deck'})`,
      `Rate           : ₹${booking.hourlyRate}/hr`,
      `Duration       : ${booking.durationHours} hr(s)`,
      `Total Amount   : ₹${booking.totalAmount} INR`,
      `----------------------------------------`,
      `Start Time     : ${format(new Date(booking.startTime), 'PPpp')}`,
      `End Time       : ${format(new Date(booking.endTime), 'PPpp')}`,
      booking.checkInTime
        ? `Checked In     : ${format(new Date(booking.checkInTime), 'PPpp')}`
        : null,
      booking.checkOutTime
        ? `Checked Out    : ${format(new Date(booking.checkOutTime), 'PPpp')}`
        : null,
      '========================================',
      'Thank you for parking with ParkEase!',
    ]
      .filter(Boolean)
      .join('\n');
  };

  const handleCopyDetails = async () => {
    try {
      await navigator.clipboard.writeText(buildPassSummaryText());
      setCopied(true);
      toast.success('Pass details copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Clipboard access denied by browser.');
    }
  };

  const handleDownloadTxt = () => {
    const content = buildPassSummaryText();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${booking.bookingCode}-parking-receipt.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${booking.bookingCode}-parking-receipt.txt`);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Ticket Header */}
      <div className="bg-[#0B1220] text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-blue-600/20 border border-blue-500/40 text-blue-400 flex items-center justify-center">
            <Radio size={18} />
          </div>
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-cyan-400">
              Smart QR + NFC / FASTag Pass
            </p>
            <p className="font-mono text-lg font-bold tracking-tight">
              {booking.bookingCode}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="px-3 py-1 rounded-xl bg-slate-900 border border-slate-700 text-right">
            <p className="text-[9px] uppercase tracking-wider text-slate-400 flex items-center justify-end gap-1">
              <KeyRound size={10} className="text-amber-400" /> Gate Entry PIN
            </p>
            <p className="font-mono text-sm font-bold text-amber-300 tracking-widest">
              {booking.entryPin}
            </p>
          </div>
          <BookingStatusBadge status={booking.status} />
        </div>
      </div>

      {/* Ticket Body */}
      <div className="p-5 grid md:grid-cols-12 gap-5 items-center">
        {/* Left Details */}
        <div className="md:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">Assigned Bay</p>
              <p className="font-mono text-2xl font-bold text-slate-900">
                {booking.slot?.slotNumber}
              </p>
              <p className="text-xs text-slate-600">
                {booking.slot?.wing || booking.slot?.zone?.name}
              </p>
            </div>

            {booking.vehicle && (
              <div className="space-y-1 text-right">
                <p className="text-[11px] text-slate-500">HSRP Vehicle Plate</p>
                <HsrpPlateBadge
                  registrationNumber={booking.vehicle.registrationNumber}
                  vehicleType={booking.vehicle.vehicleType}
                />
                <p className="text-[11px] text-slate-500">
                  {booking.vehicle.brand} {booking.vehicle.model}
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <div>
              <p className="text-slate-500">Duration</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {booking.durationHours} hr{booking.durationHours === 1 ? '' : 's'}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Tariff</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                ₹{booking.hourlyRate}/hr
              </p>
            </div>
            <div>
              <p className="text-slate-500">Total (INR)</p>
              <p className="font-bold text-blue-700 mt-0.5">
                ₹{booking.totalAmount}
              </p>
            </div>
          </div>

          <div className="text-xs text-slate-600 space-y-1">
            <p>
              <span className="font-medium text-slate-700">Window:</span>{' '}
              {format(new Date(booking.startTime), 'EEE, MMM d • h:mm a')} &ndash;{' '}
              {format(new Date(booking.endTime), 'h:mm a')}
            </p>
            {!compact && booking.user && (
              <p>
                <span className="font-medium text-slate-700">Driver:</span>{' '}
                {booking.user.name} ({booking.user.phone})
              </p>
            )}
          </div>

          {/* Export & Clipboard Tools */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleSimulateScan}
              disabled={scanning}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors disabled:opacity-60"
            >
              <ScanLine size={14} />
              <span>{scanning ? 'Scanning FASTag / QR...' : 'Simulate Gate Scan'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyDetails}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            >
              {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
              <span>{copied ? 'Copied' : 'Copy Pass'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadTxt}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            >
              <Download size={14} />
              <span>Receipt (.txt)</span>
            </button>
          </div>
        </div>

        {/* Right QR Matrix with Laser Sweep */}
        <div className="md:col-span-5 flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-50 border border-slate-200">
          <div className="relative p-3 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <QRCodeSVG
              value={booking.qrCodeData}
              size={compact ? 136 : 164}
              level="M"
              includeMargin={false}
            />

            {/* Laser Sweep Overlay */}
            {scanning && (
              <div className="pointer-events-none absolute inset-0 bg-emerald-500/10">
                <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_14px_#10b981] animate-scan-sweep" />
              </div>
            )}
          </div>

          {scanVerified ? (
            <div className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-semibold">
              <CheckCircle2 size={13} />
              <span>NFC / QR Verified • Barrier Open</span>
            </div>
          ) : (
            <p className="mt-3 text-[11px] text-slate-500 flex items-center gap-1">
              <ShieldCheck size={13} className="text-blue-600" />
              <span>FASTag + Deterministic PIN {booking.entryPin}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
