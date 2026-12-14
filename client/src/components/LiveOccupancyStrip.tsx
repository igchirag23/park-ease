import { Activity, CheckCircle2, IndianRupee, ParkingSquare } from 'lucide-react';
import { FacilityTelemetry } from '../types';

export function LiveOccupancyStrip({ telemetry }: { telemetry: FacilityTelemetry }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">Total Bays</span>
          <span className="h-7 w-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
            <ParkingSquare size={15} />
          </span>
        </div>
        <p className="text-2xl font-bold text-slate-900 mt-2">{telemetry.totalBays}</p>
        <p className="text-[11px] text-slate-500 mt-0.5">
          Level B1 (8) &bull; Level B2 (8)
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-emerald-200 p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">Available Now</span>
          <span className="h-7 w-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 size={15} />
          </span>
        </div>
        <p className="text-2xl font-bold text-emerald-600 mt-2">{telemetry.availableNow}</p>
        <p className="text-[11px] text-slate-500 mt-0.5">
          Ready for instant reservation
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">Reserved / Parked</span>
          <span className="h-7 w-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <Activity size={15} />
          </span>
        </div>
        <p className="text-2xl font-bold text-slate-900 mt-2">
          <span className="text-amber-600">{telemetry.reservedCount}</span>
          <span className="text-slate-300 mx-1.5">/</span>
          <span className="text-red-600">{telemetry.parkedCount}</span>
        </p>
        <p className="text-[11px] text-slate-500 mt-0.5">
          {telemetry.maintenanceCount} bay{telemetry.maintenanceCount === 1 ? '' : 's'} in maintenance
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-blue-200 p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">Session Revenue</span>
          <span className="h-7 w-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <IndianRupee size={15} />
          </span>
        </div>
        <p className="text-2xl font-bold text-blue-700 mt-2">
          ₹{telemetry.sessionRevenue.toLocaleString('en-IN')}
        </p>
        <p className="text-[11px] text-slate-500 mt-0.5">
          {telemetry.activePassCount} active / confirmed passes
        </p>
      </div>
    </div>
  );
}
