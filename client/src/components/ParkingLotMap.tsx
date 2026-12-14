import { Accessibility, Bike, Car, Wrench, Zap } from 'lucide-react';
import { ParkingSlot, ParkingZone, SlotStatus } from '../types';

interface ParkingLotMapProps {
  zone: ParkingZone;
  slots: ParkingSlot[];
  selectedSlotId?: string;
  onSelectSlot: (slot: ParkingSlot) => void;
  allowClickUnavailable?: boolean;
}

const slotVisualStyles: Record<
  SlotStatus,
  {
    container: string;
    label: string;
    pill: string;
    dot: string;
  }
> = {
  AVAILABLE: {
    container:
      'bg-emerald-50/90 border-emerald-300 hover:border-emerald-500 hover:bg-emerald-100/80 hover:shadow-md cursor-pointer',
    label: 'text-emerald-950',
    pill: 'bg-emerald-500/15 text-emerald-700',
    dot: 'bg-emerald-500',
  },
  RESERVED: {
    container: 'bg-amber-50/90 border-amber-300 text-amber-900 opacity-95',
    label: 'text-amber-950',
    pill: 'bg-amber-500/15 text-amber-700',
    dot: 'bg-amber-500',
  },
  OCCUPIED: {
    container: 'bg-red-50/90 border-red-300 text-red-900 opacity-95',
    label: 'text-red-950',
    pill: 'bg-red-500/15 text-red-700',
    dot: 'bg-red-500',
  },
  MAINTENANCE: {
    container: 'bg-slate-100 border-slate-300 text-slate-500 opacity-85',
    label: 'text-slate-600',
    pill: 'bg-slate-200 text-slate-600',
    dot: 'bg-slate-400',
  },
};

function renderSlotIcon(slot: ParkingSlot) {
  if (slot.status === 'MAINTENANCE') return <Wrench size={15} className="text-slate-500" />;
  if (slot.slotCategory === 'ACCESSIBLE') return <Accessibility size={15} />;
  if (slot.vehicleType === 'EV') return <Zap size={15} />;
  if (slot.vehicleType === 'BIKE') return <Bike size={15} />;
  return <Car size={15} />;
}

export function ParkingLotMap({
  zone,
  slots,
  selectedSlotId,
  onSelectSlot,
  allowClickUnavailable = true,
}: ParkingLotMapProps) {
  // Group slots by wing within each underground level (e.g., Main Deck & North Wing, EV Fast-Charging Hub & Compact Eco Zone)
  const wingGroups: Array<{ wing: string; bays: ParkingSlot[] }> = [];
  for (const s of slots) {
    const wingName = s.wing || 'Main Deck';
    let group = wingGroups.find((g) => g.wing === wingName);
    if (!group) {
      group = { wing: wingName, bays: [] };
      wingGroups.push(group);
    }
    group.bays.push(s);
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Underground Level Header */}
      <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center px-2.5 h-7 rounded-lg bg-[#0B1220] text-cyan-300 font-mono text-xs font-bold">
              {zone.code}
            </span>
            <h3 className="text-base font-semibold text-slate-900">{zone.name}</h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {zone.location} &bull; {zone.description}
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-medium">
          <span className="inline-flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {slots.filter((s) => s.status === 'AVAILABLE').length} Free
          </span>
          <span className="text-slate-500">{slots.length} Bays</span>
        </div>
      </div>

      {/* Underground Floor Map */}
      <div className="p-5 bg-slate-100/70 space-y-5">
        <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-900 text-slate-200 text-xs font-medium">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            FASTag / QR GATE RAMP {zone.code} &rarr;
          </span>
          <span className="text-cyan-400 font-mono">UNDERGROUND DECK {zone.code}</span>
        </div>

        {wingGroups.map((group, gIdx) => {
          const rate = group.bays[0]?.hourlyRate ?? 40;
          return (
            <div key={group.wing} className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  {group.wing}
                </span>
                <span className="font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  ₹{rate}/hr
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {group.bays.map((slot) => {
                  const style = slotVisualStyles[slot.status];
                  const isSelected = selectedSlotId === slot.id;
                  const isClickable =
                    allowClickUnavailable || slot.status === 'AVAILABLE';

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={!isClickable}
                      onClick={() => onSelectSlot(slot)}
                      title={`${slot.slotNumber} • ${slot.wing} • ₹${slot.hourlyRate}/hr • ${slot.status}`}
                      className={`group relative flex flex-col justify-between p-3.5 rounded-xl border-2 text-left transition-all duration-150 min-h-[112px] ${
                        style.container
                      } ${
                        isSelected
                          ? 'ring-2 ring-blue-600 ring-offset-2 border-blue-600!'
                          : ''
                      } ${!isClickable ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span
                          className={`font-mono text-sm font-bold tracking-tight ${style.label}`}
                        >
                          {slot.slotNumber}
                        </span>
                        <span
                          className={`h-6 w-6 rounded-lg flex items-center justify-center ${style.pill}`}
                        >
                          {renderSlotIcon(slot)}
                        </span>
                      </div>

                      <div className="mt-2">
                        <p className="text-[11px] font-semibold text-slate-700">
                          ₹{slot.hourlyRate}/hr &bull; {slot.vehicleType}
                        </p>
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-1">
                        <span className="text-[10px] font-medium text-slate-500">
                          {slot.distanceFromEntrance}m gate
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded ${style.pill}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                          {slot.status === 'MAINTENANCE' ? 'BLOCKED' : slot.status}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {gIdx < wingGroups.length - 1 && (
                <div className="flex items-center gap-3 pt-2">
                  <div className="flex-1 border-t-2 border-dashed border-slate-300" />
                  <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                    Center Drive Aisle
                  </span>
                  <div className="flex-1 border-t-2 border-dashed border-slate-300" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
