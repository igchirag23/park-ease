import { format } from 'date-fns';
import {
  AlertCircle,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  IndianRupee,
  MapPin,
  ParkingSquare,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { HsrpPlateBadge } from '../../components/HsrpPlateBadge';
import { SlotStatusBadge, VehicleTypeBadge } from '../../components/StatusBadge';
import { api, getApiErrorMessage } from '../../services/api';
import { ParkingSlot, ParkingZone, Vehicle } from '../../types';

function toLocalDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function BookingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialZoneId = searchParams.get('zoneId') || '';
  const initialSlotId = searchParams.get('slotId') || '';
  const initialVehicleId = searchParams.get('vehicleId') || '';

  const [zones, setZones] = useState<ParkingZone[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [availableSlots, setAvailableSlots] = useState<ParkingSlot[]>([]);

  const [zoneId, setZoneId] = useState(initialZoneId);
  const [slotId, setSlotId] = useState(initialSlotId);
  const [vehicleId, setVehicleId] = useState(initialVehicleId);

  const now = new Date();
  const defaultStartHour = Math.min(20, now.getHours() + 1);

  const [bookingDate, setBookingDate] = useState(toLocalDateInput(now));
  const [startTimeStr, setStartTimeStr] = useState(
    `${String(defaultStartHour).padStart(2, '0')}:00`
  );
  const [durationHours, setDurationHours] = useState<number>(2);
  const [notes, setNotes] = useState('');

  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadBasics() {
      try {
        const [zRes, vRes] = await Promise.all([
          api.get<{ success: boolean; data: ParkingZone[] }>('/zones'),
          api.get<{ success: boolean; data: Vehicle[] }>('/vehicles'),
        ]);
        const loadedZones = zRes.data.data;
        const loadedVehicles = vRes.data.data;
        setZones(loadedZones);
        setVehicles(loadedVehicles);

        if (!initialZoneId && loadedZones.length > 0) {
          setZoneId(loadedZones[0].id);
        }
        if (!initialVehicleId && loadedVehicles.length > 0) {
          const def = loadedVehicles.find((v) => v.isDefault) || loadedVehicles[0];
          setVehicleId(def.id);
        }
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load booking options'));
      } finally {
        setLoadingInit(false);
      }
    }
    loadBasics();
  }, [initialZoneId, initialVehicleId]);

  const startIso = useMemo(() => {
    const d = new Date(`${bookingDate}T${startTimeStr}:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  }, [bookingDate, startTimeStr]);

  const endIso = useMemo(() => {
    if (!startIso) return null;
    return new Date(startIso.getTime() + durationHours * 60 * 60 * 1000);
  }, [startIso, durationHours]);

  const selectedVehicle = vehicles.find((v) => v.id === vehicleId);

  useEffect(() => {
    if (!startIso || !endIso) {
      setAvailableSlots([]);
      return;
    }

    let active = true;
    async function fetchWindowSlots() {
      setLoadingSlots(true);
      try {
        const params: Record<string, string> = {
          startTime: startIso!.toISOString(),
          endTime: endIso!.toISOString(),
        };
        if (zoneId) params.zoneId = zoneId;
        if (selectedVehicle) params.vehicleType = selectedVehicle.vehicleType;

        const res = await api.get<{ success: boolean; data: ParkingSlot[] }>(
          '/slots/available',
          { params }
        );
        if (!active) return;
        const fetched = res.data.data;
        setAvailableSlots(fetched);
        if (fetched.length > 0 && !fetched.some((s) => s.id === slotId)) {
          setSlotId(fetched[0].id);
        } else if (fetched.length === 0) {
          setSlotId('');
        }
      } catch {
        if (active) setAvailableSlots([]);
      } finally {
        if (active) setLoadingSlots(false);
      }
    }

    fetchWindowSlots();
    return () => {
      active = false;
    };
  }, [zoneId, selectedVehicle, startIso, endIso]);

  const selectedSlot = availableSlots.find((s) => s.id === slotId);
  const selectedZone = zones.find((z) => z.id === zoneId);
  const estimatedTotal = (selectedSlot?.hourlyRate ?? 0) * durationHours;

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!vehicleId || !slotId || !startIso || !endIso) {
      setError('Select a vehicle, compatible bay, and valid schedule.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post<{ success: boolean; data: { id: string } }>(
        '/bookings',
        {
          slotId,
          vehicleId,
          startTime: startIso.toISOString(),
          endTime: endIso.toISOString(),
          durationHours,
          notes: notes.trim() || undefined,
        }
      );
      toast.success('Bay reserved! Smart QR & Gate PIN generated.');
      navigate(`/bookings/${res.data.data.id}/confirmation`, { replace: true });
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Could not complete reservation');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInit) {
    return (
      <div className="h-96 rounded-2xl bg-white border border-slate-200 animate-pulse" />
    );
  }

  if (vehicles.length === 0) {
    return (
      <EmptyState
        icon={Car}
        title="Add a vehicle before reserving"
        description="Register a Car, Bike, or EV plate to enable conflict-free reservation."
        action={
          <Link
            to="/vehicles"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
          >
            Add My Vehicle
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Reserve Underground Bay
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Conflict-free booking engine with duplicate plate prevention and dynamic ₹ INR pricing (1–8 hours).
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2.5">
          <AlertCircle size={18} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleConfirmBooking} className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-5">
          {/* 1. Vehicle & Level */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Car size={18} className="text-blue-600" />
              <span>1. Vehicle &amp; Underground Deck</span>
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Select Vehicle
                </label>
                <select
                  value={vehicleId}
                  onChange={(e) => setVehicleId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.registrationNumber} &bull; {v.brand} {v.model} ({v.vehicleType})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Underground Level
                </label>
                <select
                  value={zoneId}
                  onChange={(e) => setZoneId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 2. Date & 1–8h Duration */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Calendar size={18} className="text-blue-600" />
              <span>2. Arrival &amp; Duration (1–8 Hours)</span>
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Date
                </label>
                <input
                  type="date"
                  value={bookingDate}
                  min={toLocalDateInput(now)}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Arrival Time
                </label>
                <input
                  type="time"
                  value={startTimeStr}
                  onChange={(e) => setStartTimeStr(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-2">
                Select Duration ({durationHours} hr{durationHours === 1 ? '' : 's'})
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((hrs) => (
                  <button
                    key={hrs}
                    type="button"
                    onClick={() => setDurationHours(hrs)}
                    className={`py-2 rounded-xl font-mono text-xs font-bold border transition-all ${
                      durationHours === hrs
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    {hrs}h
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 3. Available Compatible Bays */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <ParkingSquare size={18} className="text-blue-600" />
                <span>3. Select Compatible Bay</span>
              </h2>
              {selectedVehicle && <VehicleTypeBadge type={selectedVehicle.vehicleType} />}
            </div>

            {loadingSlots ? (
              <p className="text-sm text-slate-500 py-4">Checking live availability...</p>
            ) : availableSlots.length === 0 ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                No compatible {selectedVehicle?.vehicleType} bays are free on{' '}
                <span className="font-semibold">{selectedZone?.name}</span>. Try switching to{' '}
                {selectedVehicle?.vehicleType === 'EV' ? 'Level B2 (EV Hub)' : 'another level'}.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {availableSlots.map((slot) => {
                  const active = slot.id === slotId;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setSlotId(slot.id)}
                      className={`p-3 rounded-xl border-2 text-left transition-all ${
                        active
                          ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                          : 'border-slate-200 hover:border-emerald-400 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm font-bold text-slate-900">
                          {slot.slotNumber}
                        </span>
                        {active && <CheckCircle2 size={15} className="text-blue-600" />}
                      </div>
                      <p className="text-[11px] font-semibold text-blue-700 mt-1">
                        ₹{slot.hourlyRate}/hr
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {slot.wing} &bull; {slot.distanceFromEntrance}m
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Optional Note
              </label>
              <input
                type="text"
                maxLength={200}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Afternoon seminar parking"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Summary & Dynamic ₹ INR Pricing Card */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sticky top-24 space-y-5">
            <h2 className="text-base font-semibold text-slate-900">
              Pricing &amp; Pass Summary
            </h2>

            {selectedVehicle && (
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-500">Vehicle Plate</span>
                <HsrpPlateBadge
                  size="sm"
                  registrationNumber={selectedVehicle.registrationNumber}
                  vehicleType={selectedVehicle.vehicleType}
                />
              </div>
            )}

            <div className="space-y-3 text-sm border-y border-slate-100 py-4">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <MapPin size={14} /> Deck &amp; Wing
                </span>
                <span className="font-medium text-slate-900 text-right">
                  {selectedSlot ? `${selectedSlot.slotNumber} (${selectedSlot.wing})` : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Clock size={14} /> Schedule
                </span>
                <span className="font-medium text-slate-900 text-right text-xs">
                  {startIso && endIso
                    ? `${format(startIso, 'MMM d, h:mm a')} – ${format(endIso, 'h:mm a')}`
                    : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <IndianRupee size={14} /> Rate &times; Duration
                </span>
                <span className="font-mono text-xs font-semibold text-slate-800">
                  ₹{selectedSlot?.hourlyRate ?? 0}/hr &times; {durationHours}h
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="font-semibold text-slate-900">Total Payable (INR)</span>
                <span className="font-mono text-xl font-bold text-blue-700">
                  ₹{estimatedTotal}
                </span>
              </div>
              {selectedSlot && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Bay Status</span>
                  <SlotStatusBadge status={selectedSlot.status} />
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
              <p className="font-semibold text-slate-800">Included in Smart Pass</p>
              <p>&bull; Deterministic 4-digit Gate Entry PIN &amp; SVG QR Matrix</p>
              <p>&bull; 15-minute grace window &amp; free pre-arrival cancellation</p>
            </div>

            <button
              type="submit"
              disabled={submitting || !slotId || !vehicleId || !startIso || !endIso}
              className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-sm transition-colors disabled:opacity-50"
            >
              {submitting
                ? 'Issuing Smart Pass...'
                : `Confirm Reservation • ₹${estimatedTotal}`}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
