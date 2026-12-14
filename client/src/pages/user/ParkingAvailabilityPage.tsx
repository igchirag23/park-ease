import { format } from 'date-fns';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Navigation,
  RefreshCw,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { LiveOccupancyStrip } from '../../components/LiveOccupancyStrip';
import { ParkingLotMap } from '../../components/ParkingLotMap';
import { SlotStatusBadge, VehicleTypeBadge } from '../../components/StatusBadge';
import { api, getApiErrorMessage } from '../../services/api';
import { FacilityTelemetry, ParkingSlot, ParkingZone, Vehicle } from '../../types';

type QuickCategoryFilter = 'ALL' | 'AVAILABLE' | 'EV_CHARGING' | 'COMPACT';

export function ParkingAvailabilityPage() {
  const navigate = useNavigate();
  const [zones, setZones] = useState<ParkingZone[]>([]);
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [telemetry, setTelemetry] = useState<FacilityTelemetry | null>(null);

  const [quickFilter, setQuickFilter] = useState<QuickCategoryFilter>('ALL');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('ALL');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [activeModalSlot, setActiveModalSlot] = useState<ParkingSlot | null>(null);
  const [slotDetailsLoading, setSlotDetailsLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [zRes, sRes, vRes, tRes] = await Promise.all([
        api.get<{ success: boolean; data: ParkingZone[] }>('/zones'),
        api.get<{ success: boolean; data: ParkingSlot[] }>('/slots'),
        api.get<{ success: boolean; data: Vehicle[] }>('/vehicles'),
        api.get<{ success: boolean; data: FacilityTelemetry }>('/zones/telemetry'),
      ]);
      setZones(zRes.data.data);
      setSlots(sRes.data.data);
      setTelemetry(tRes.data.data);
      const userVehicles = vRes.data.data;
      setVehicles(userVehicles);
      const defaultVehicle = userVehicles.find((v) => v.isDefault) || userVehicles[0];
      if (defaultVehicle && !selectedVehicleId) {
        setSelectedVehicleId(defaultVehicle.id);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load underground parking layout'));
    } finally {
      setLoading(false);
    }
  }, [selectedVehicleId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSlotClick = async (slot: ParkingSlot) => {
    setActiveModalSlot(slot);
    setSlotDetailsLoading(true);
    try {
      const res = await api.get<{ success: boolean; data: ParkingSlot }>(`/slots/${slot.id}`);
      setActiveModalSlot(res.data.data);
    } catch {
      // keep preview
    } finally {
      setSlotDetailsLoading(false);
    }
  };

  const filteredSlots = slots.filter((slot) => {
    if (selectedZoneId !== 'ALL' && slot.zoneId !== selectedZoneId) return false;
    if (quickFilter === 'AVAILABLE' && slot.status !== 'AVAILABLE') return false;
    if (quickFilter === 'EV_CHARGING' && slot.slotCategory !== 'EV_CHARGING') return false;
    if (quickFilter === 'COMPACT' && slot.slotCategory !== 'COMPACT') return false;
    return true;
  });

  const visibleZones = zones.filter((z) =>
    selectedZoneId === 'ALL'
      ? filteredSlots.some((s) => s.zoneId === z.id)
      : z.id === selectedZoneId
  );

  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);
  const isVehicleCompatible =
    !activeModalSlot ||
    !selectedVehicle ||
    activeModalSlot.vehicleType === selectedVehicle.vehicleType;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Interactive Underground Facility Map
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Level B1 (Main Deck ₹40/hr &bull; North Wing ₹50/hr) &amp; Level B2 (EV Hub ₹80/hr &bull; Compact Eco ₹30/hr)
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      {telemetry && <LiveOccupancyStrip telemetry={telemetry} />}

      {/* Smart Category Filters + Level Selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: 'ALL', label: 'All Slots' },
              { key: 'AVAILABLE', label: 'Available Only' },
              { key: 'EV_CHARGING', label: 'EV Charging' },
              { key: 'COMPACT', label: 'Compact' },
            ] as Array<{ key: QuickCategoryFilter; label: string }>
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setQuickFilter(f.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                quickFilter === f.key
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedZoneId}
            onChange={(e) => setSelectedZoneId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium bg-white"
          >
            <option value="ALL">All Levels (B1 &amp; B2)</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                Level {z.code}
              </option>
            ))}
          </select>

          <select
            value={selectedVehicleId}
            onChange={(e) => setSelectedVehicleId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium bg-white"
          >
            {vehicles.length === 0 ? (
              <option value="">No saved vehicles</option>
            ) : (
              vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.registrationNumber} ({v.vehicleType})
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : visibleZones.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No bays match this category filter"
          description="Switch back to All Slots to inspect all 16 bays across Level B1 and Level B2."
          action={
            <button
              onClick={() => {
                setQuickFilter('ALL');
                setSelectedZoneId('ALL');
              }}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
            >
              Show All Slots
            </button>
          }
        />
      ) : (
        <div className="space-y-6">
          {visibleZones.map((zone) => {
            const zoneSlots = filteredSlots.filter((s) => s.zoneId === zone.id);
            return (
              <ParkingLotMap
                key={zone.id}
                zone={zone}
                slots={zoneSlots}
                selectedSlotId={activeModalSlot?.id}
                onSelectSlot={handleSlotClick}
              />
            );
          })}
        </div>
      )}

      {/* Bay Details Modal */}
      {activeModalSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-3">
                <span className="font-mono text-lg font-bold px-3 py-1 rounded-xl bg-[#0B1220] text-cyan-300">
                  {activeModalSlot.slotNumber}
                </span>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {activeModalSlot.wing} &bull; ₹{activeModalSlot.hourlyRate}/hr
                  </h3>
                  <p className="text-xs text-slate-500">{activeModalSlot.zone?.name}</p>
                </div>
              </div>
              <button
                onClick={() => setActiveModalSlot(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
                aria-label="Close bay details"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">Current Status</p>
                  <div className="mt-1">
                    <SlotStatusBadge status={activeModalSlot.status} />
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">Hourly Tariff (INR)</p>
                  <p className="font-mono text-base font-bold text-blue-700 mt-0.5">
                    ₹{activeModalSlot.hourlyRate}/hr
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">Vehicle Type</p>
                  <div className="mt-1">
                    <VehicleTypeBadge type={activeModalSlot.vehicleType} />
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">Gate Distance</p>
                  <p className="font-semibold text-slate-900 mt-1 text-xs flex items-center gap-1">
                    <Navigation size={13} className="text-blue-600" />
                    {activeModalSlot.distanceFromEntrance}m from ramp
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <p className="text-xs font-semibold text-slate-700 mb-1">
                  Bay Availability Window
                </p>
                {slotDetailsLoading ? (
                  <p className="text-xs text-slate-500">Checking live schedule...</p>
                ) : activeModalSlot.status === 'MAINTENANCE' ? (
                  <p className="text-xs text-slate-600">
                    Locked by admin for maintenance. Reservations are disabled.
                  </p>
                ) : activeModalSlot.bookings && activeModalSlot.bookings.length > 0 ? (
                  <div className="space-y-1">
                    {activeModalSlot.bookings.map((b, i) => (
                      <p key={i} className="text-xs font-mono text-slate-700">
                        &bull; {format(new Date(b.startTime), 'MMM d, h:mm a')} &ndash;{' '}
                        {format(new Date(b.endTime), 'h:mm a')} ({b.status})
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-emerald-700 font-medium">
                    Open for immediate 1–8 hour reservation.
                  </p>
                )}
              </div>

              {vehicles.length === 0 ? (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2.5">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <div>
                    Add a vehicle in{' '}
                    <Link to="/vehicles" className="font-semibold underline">
                      My Vehicles
                    </Link>{' '}
                    before reserving a bay.
                  </div>
                </div>
              ) : selectedVehicle && !isVehicleCompatible ? (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2.5">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <span>
                    {selectedVehicle.registrationNumber} ({selectedVehicle.vehicleType}) is not
                    compatible with {activeModalSlot.vehicleType} bay{' '}
                    {activeModalSlot.slotNumber}.
                  </span>
                </div>
              ) : selectedVehicle ? (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 size={16} className="shrink-0" />
                  <span>
                    Compatible with{' '}
                    <span className="font-mono font-semibold">
                      {selectedVehicle.registrationNumber}
                    </span>
                  </span>
                </div>
              ) : null}
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setActiveModalSlot(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Close
              </button>

              {activeModalSlot.status === 'AVAILABLE' ? (
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/book?slotId=${activeModalSlot.id}&zoneId=${activeModalSlot.zoneId}${
                        selectedVehicleId ? `&vehicleId=${selectedVehicleId}` : ''
                      }`
                    )
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-xs"
                >
                  <span>Reserve Bay (₹{activeModalSlot.hourlyRate}/hr)</span>
                  <ArrowRight size={16} />
                </button>
              ) : (
                <span className="text-xs font-medium text-slate-500 px-2">
                  Bay is {activeModalSlot.status.toLowerCase()}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
