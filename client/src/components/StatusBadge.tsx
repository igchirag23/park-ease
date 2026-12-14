import { BookingStatus, SlotStatus, VehicleType } from '../types';

const slotBadgeStyles: Record<SlotStatus, string> = {
  AVAILABLE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  RESERVED: 'bg-amber-50 text-amber-700 border-amber-200',
  OCCUPIED: 'bg-red-50 text-red-700 border-red-200',
  MAINTENANCE: 'bg-slate-100 text-slate-600 border-slate-300',
};

const bookingBadgeStyles: Record<BookingStatus, string> = {
  PENDING: 'bg-slate-100 text-slate-700 border-slate-200',
  CONFIRMED: 'bg-amber-50 text-amber-700 border-amber-200',
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  COMPLETED: 'bg-blue-50 text-blue-700 border-blue-200',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200',
  EXPIRED: 'bg-slate-100 text-slate-500 border-slate-200',
};

const vehicleBadgeStyles: Record<VehicleType, string> = {
  CAR: 'bg-slate-100 text-slate-700 border-slate-200',
  BIKE: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  EV: 'bg-teal-50 text-teal-700 border-teal-200',
};

export function SlotStatusBadge({ status }: { status: SlotStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${slotBadgeStyles[status]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === 'AVAILABLE'
            ? 'bg-emerald-500'
            : status === 'RESERVED'
            ? 'bg-amber-500'
            : status === 'OCCUPIED'
            ? 'bg-red-500'
            : 'bg-slate-400'
        }`}
      />
      {status}
    </span>
  );
}

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${bookingBadgeStyles[status]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === 'ACTIVE'
            ? 'bg-emerald-500'
            : status === 'CONFIRMED'
            ? 'bg-amber-500'
            : status === 'COMPLETED'
            ? 'bg-blue-500'
            : status === 'CANCELLED'
            ? 'bg-red-500'
            : 'bg-slate-400'
        }`}
      />
      {status}
    </span>
  );
}

export function VehicleTypeBadge({ type }: { type: VehicleType }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${vehicleBadgeStyles[type]}`}
    >
      {type}
    </span>
  );
}
