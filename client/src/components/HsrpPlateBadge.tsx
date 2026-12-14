import { VehicleType } from '../types';

interface HsrpPlateBadgeProps {
  registrationNumber: string;
  vehicleType?: VehicleType;
  size?: 'sm' | 'md';
}

export function HsrpPlateBadge({
  registrationNumber,
  vehicleType = 'CAR',
  size = 'md',
}: HsrpPlateBadgeProps) {
  const isEv = vehicleType === 'EV';
  const formatted = registrationNumber.replace(/-/g, ' ').toUpperCase();

  return (
    <div
      className={`inline-flex items-stretch rounded-md border-2 overflow-hidden shadow-xs select-all ${
        isEv
          ? 'bg-emerald-600 border-emerald-800 text-white'
          : 'bg-white border-slate-800 text-slate-900'
      }`}
    >
      <div className="bg-blue-700 text-white px-1.5 flex flex-col items-center justify-center leading-none">
        <span className="h-1.5 w-1.5 rounded-full border border-cyan-200 mb-0.5" />
        <span className="text-[8px] font-bold tracking-tighter">IND</span>
      </div>
      <span
        className={`font-mono font-bold tracking-wider ${
          size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
        }`}
      >
        {formatted}
      </span>
    </div>
  );
}
