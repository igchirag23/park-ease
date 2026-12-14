import { zodResolver } from '@hookform/resolvers/zod';
import { Edit2, Lock, Plus, Trash2, Unlock, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';
import { ConfirmModal } from '../../components/ConfirmModal';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { SlotStatusBadge, VehicleTypeBadge } from '../../components/StatusBadge';
import { api, getApiErrorMessage } from '../../services/api';
import { ParkingSlot, ParkingZone, SlotStatus } from '../../types';

const slotFormSchema = z.object({
  slotNumber: z.string().trim().min(2, 'Bay number required').max(12),
  zoneId: z.string().min(1, 'Level is required'),
  wing: z.string().trim().min(2, 'Wing required').max(50),
  hourlyRate: z.coerce.number().int().min(10).max(500),
  vehicleType: z.enum(['CAR', 'BIKE', 'EV']),
  slotCategory: z.enum([
    'REGULAR',
    'COMPACT',
    'STAFF',
    'VISITOR',
    'EV_CHARGING',
    'ACCESSIBLE',
  ]),
  status: z.enum(['AVAILABLE', 'RESERVED', 'OCCUPIED', 'MAINTENANCE']),
  distanceFromEntrance: z.coerce.number().int().min(1).max(1000),
});

type SlotFormValues = z.infer<typeof slotFormSchema>;

export function AdminSlotsPage() {
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [zones, setZones] = useState<ParkingZone[]>([]);
  const [zoneFilter, setZoneFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<ParkingSlot | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ParkingSlot | null>(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SlotFormValues>({
    resolver: zodResolver(slotFormSchema),
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, zRes] = await Promise.all([
        api.get<{ success: boolean; data: ParkingSlot[] }>('/slots'),
        api.get<{ success: boolean; data: ParkingZone[] }>('/zones'),
      ]);
      setSlots(sRes.data.data);
      setZones(zRes.data.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load bay inventory'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAddModal = () => {
    setEditingSlot(null);
    reset({
      slotNumber: '',
      zoneId: zones[0]?.id || '',
      wing: 'Main Deck',
      hourlyRate: 40,
      vehicleType: 'CAR',
      slotCategory: 'REGULAR',
      status: 'AVAILABLE',
      distanceFromEntrance: 25,
    });
    setModalOpen(true);
  };

  const openEditModal = (slot: ParkingSlot) => {
    setEditingSlot(slot);
    reset({
      slotNumber: slot.slotNumber,
      zoneId: slot.zoneId,
      wing: slot.wing,
      hourlyRate: slot.hourlyRate,
      vehicleType: slot.vehicleType,
      slotCategory: slot.slotCategory,
      status: slot.status,
      distanceFromEntrance: slot.distanceFromEntrance,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: SlotFormValues) => {
    try {
      if (editingSlot) {
        await api.put(`/admin/slots/${editingSlot.id}`, values);
        toast.success(`Bay ${values.slotNumber} updated.`);
      } else {
        await api.post('/admin/slots', values);
        toast.success(`Bay ${values.slotNumber} created.`);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save bay'));
    }
  };

  const handleToggleMaintenance = async (slot: ParkingSlot) => {
    const nextStatus: SlotStatus =
      slot.status === 'MAINTENANCE' ? 'AVAILABLE' : 'MAINTENANCE';
    try {
      await api.put(`/admin/slots/${slot.id}`, { status: nextStatus });
      toast.success(
        nextStatus === 'MAINTENANCE'
          ? `Bay ${slot.slotNumber} blocked for maintenance.`
          : `Bay ${slot.slotNumber} unblocked and set to Available.`
      );
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not change bay status'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/slots/${deleteTarget.id}`);
      toast.success(`Bay ${deleteTarget.slotNumber} deleted.`);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not delete bay'));
    } finally {
      setDeleting(false);
    }
  };

  const filtered = slots.filter((s) => {
    if (zoneFilter !== 'ALL' && s.zoneId !== zoneFilter) return false;
    if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Bay Inventory &amp; Maintenance Overrides
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Monitor all bays across Level B1 &amp; B2 and apply one-click Block Bay / Unblock Bay maintenance controls.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-xs"
        >
          <Plus size={16} />
          <span>Add Bay</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3">
        <select
          value={zoneFilter}
          onChange={(e) => setZoneFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="ALL">All Levels (B1 &amp; B2)</option>
          {zones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="ALL">All Statuses</option>
          <option value="AVAILABLE">Available</option>
          <option value="RESERVED">Reserved</option>
          <option value="OCCUPIED">Occupied</option>
          <option value="MAINTENANCE">Maintenance (Blocked)</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={8} />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3 font-semibold">Bay</th>
                  <th className="px-5 py-3 font-semibold">Deck &amp; Wing</th>
                  <th className="px-5 py-3 font-semibold">Tariff</th>
                  <th className="px-5 py-3 font-semibold">Type</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">
                    Maintenance &amp; Controls
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((slot) => (
                  <tr key={slot.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                      {slot.slotNumber}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-medium text-slate-900">{slot.wing}</span>
                      <span className="text-xs text-slate-500 block">
                        Deck {slot.zone?.code}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-blue-700">
                      ₹{slot.hourlyRate}/hr
                    </td>
                    <td className="px-5 py-3.5">
                      <VehicleTypeBadge type={slot.vehicleType} />
                    </td>
                    <td className="px-5 py-3.5">
                      <SlotStatusBadge status={slot.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => handleToggleMaintenance(slot)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                            slot.status === 'MAINTENANCE'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                              : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                          }`}
                        >
                          {slot.status === 'MAINTENANCE' ? (
                            <>
                              <Unlock size={13} /> Unblock Bay
                            </>
                          ) : (
                            <>
                              <Lock size={13} /> Block Bay
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => openEditModal(slot)}
                          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          title="Edit bay"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(slot)}
                          className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                          title="Delete bay"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {editingSlot ? `Edit Bay ${editingSlot.slotNumber}` : 'Add Parking Bay'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Bay Number
                  </label>
                  <input
                    type="text"
                    placeholder="B1-09"
                    {...register('slotNumber')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono uppercase"
                  />
                  {errors.slotNumber && (
                    <p className="text-xs text-red-600 mt-1">{errors.slotNumber.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Hourly Rate (₹)
                  </label>
                  <input
                    type="number"
                    {...register('hourlyRate')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Deck
                  </label>
                  <select
                    {...register('zoneId')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        Level {z.code}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Wing
                  </label>
                  <input
                    type="text"
                    {...register('wing')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Vehicle Type
                  </label>
                  <select
                    {...register('vehicleType')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="CAR">Car</option>
                    <option value="BIKE">Bike</option>
                    <option value="EV">EV</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Category
                  </label>
                  <select
                    {...register('slotCategory')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="REGULAR">Regular</option>
                    <option value="COMPACT">Compact</option>
                    <option value="STAFF">Staff</option>
                    <option value="VISITOR">Visitor</option>
                    <option value="EV_CHARGING">EV Charging</option>
                    <option value="ACCESSIBLE">Accessible</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Status
                  </label>
                  <select
                    {...register('status')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="AVAILABLE">Available</option>
                    <option value="RESERVED">Reserved</option>
                    <option value="OCCUPIED">Occupied</option>
                    <option value="MAINTENANCE">Maintenance</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Distance (m)
                  </label>
                  <input
                    type="number"
                    {...register('distanceFromEntrance')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-60"
                >
                  {isSubmitting ? 'Saving...' : 'Save Bay'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Parking Bay?"
        description={`Permanently delete bay ${deleteTarget?.slotNumber}? Bays with active or upcoming reservations cannot be deleted.`}
        confirmLabel="Delete Bay"
        isLoading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
