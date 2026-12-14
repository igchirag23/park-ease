import { zodResolver } from '@hookform/resolvers/zod';
import { Car, Edit2, Plus, Star, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';
import { ConfirmModal } from '../../components/ConfirmModal';
import { EmptyState } from '../../components/EmptyState';
import { CardSkeleton } from '../../components/LoadingSkeleton';
import { VehicleTypeBadge } from '../../components/StatusBadge';
import { api, getApiErrorMessage } from '../../services/api';
import { Vehicle } from '../../types';

const vehicleFormSchema = z.object({
  registrationNumber: z.string().trim().min(3, 'Enter a valid registration plate'),
  vehicleType: z.enum(['CAR', 'BIKE', 'EV']),
  brand: z.string().trim().min(1, 'Brand is required'),
  model: z.string().trim().min(1, 'Model is required'),
  color: z.string().trim().min(1, 'Color is required'),
  isDefault: z.boolean().optional(),
});

type VehicleFormValues = z.infer<typeof vehicleFormSchema>;

export function MyVehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues: {
      vehicleType: 'CAR',
      isDefault: false,
    },
  });

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ success: boolean; data: Vehicle[] }>('/vehicles');
      setVehicles(res.data.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load vehicles'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const openAddModal = () => {
    setEditingVehicle(null);
    reset({
      registrationNumber: '',
      vehicleType: 'CAR',
      brand: '',
      model: '',
      color: '',
      isDefault: vehicles.length === 0,
    });
    setModalOpen(true);
  };

  const openEditModal = (v: Vehicle) => {
    setEditingVehicle(v);
    reset({
      registrationNumber: v.registrationNumber,
      vehicleType: v.vehicleType,
      brand: v.brand,
      model: v.model,
      color: v.color,
      isDefault: v.isDefault,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: VehicleFormValues) => {
    try {
      if (editingVehicle) {
        await api.put(`/vehicles/${editingVehicle.id}`, values);
        toast.success('Vehicle updated!');
      } else {
        await api.post('/vehicles', values);
        toast.success('Vehicle added!');
      }
      setModalOpen(false);
      await loadVehicles();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not save vehicle'));
    }
  };

  const handleSetDefault = async (v: Vehicle) => {
    try {
      await api.put(`/vehicles/${v.id}`, { isDefault: true });
      toast.success(`${v.registrationNumber} set as default vehicle.`);
      await loadVehicles();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update default vehicle'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/vehicles/${deleteTarget.id}`);
      toast.success('Vehicle removed.');
      setDeleteTarget(null);
      await loadVehicles();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Cannot delete vehicle'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Vehicles</h1>
          <p className="text-sm text-slate-500 mt-1">
            Register your cars, two-wheelers, and EVs for fast slot compatibility matching.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-xs"
        >
          <Plus size={16} />
          <span>Add Vehicle</span>
        </button>
      </div>

      {loading ? (
        <CardSkeleton count={3} />
      ) : vehicles.length === 0 ? (
        <EmptyState
          icon={Car}
          title="No vehicles registered"
          description="Add a vehicle so ParkEase can match you with compatible parking bays."
          action={
            <button
              onClick={openAddModal}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
            >
              Add First Vehicle
            </button>
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {vehicles.map((v) => (
            <div
              key={v.id}
              className={`bg-white rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                v.isDefault ? 'border-blue-300 ring-1 ring-blue-500/20' : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-base font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                    {v.registrationNumber}
                  </span>
                  <VehicleTypeBadge type={v.vehicleType} />
                </div>

                <h3 className="text-base font-semibold text-slate-900 mt-4">
                  {v.brand} {v.model}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Color: {v.color}</p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                {v.isDefault ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                    <Star size={14} className="fill-blue-600" /> Default
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSetDefault(v)}
                    className="text-xs font-medium text-slate-600 hover:text-blue-600"
                  >
                    Set as default
                  </button>
                )}

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(v)}
                    className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                    aria-label="Edit vehicle"
                  >
                    <Edit2 size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(v)}
                    className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
                    aria-label="Delete vehicle"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {editingVehicle ? 'Edit Vehicle' : 'Add New Vehicle'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Registration Number
                </label>
                <input
                  type="text"
                  placeholder="MH-12-AB-1042"
                  {...register('registrationNumber')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
                {errors.registrationNumber && (
                  <p className="text-xs text-red-600 mt-1">
                    {errors.registrationNumber.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Vehicle Type
                </label>
                <select
                  {...register('vehicleType')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                >
                  <option value="CAR">Car</option>
                  <option value="BIKE">Bike / Two-Wheeler</option>
                  <option value="EV">Electric Vehicle (EV)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Brand
                  </label>
                  <input
                    type="text"
                    placeholder="Hyundai"
                    {...register('brand')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                  {errors.brand && (
                    <p className="text-xs text-red-600 mt-1">{errors.brand.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Model
                  </label>
                  <input
                    type="text"
                    placeholder="i20 Sportz"
                    {...register('model')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                  {errors.model && (
                    <p className="text-xs text-red-600 mt-1">{errors.model.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Color
                </label>
                <input
                  type="text"
                  placeholder="Silver"
                  {...register('color')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
                {errors.color && (
                  <p className="text-xs text-red-600 mt-1">{errors.color.message}</p>
                )}
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  {...register('isDefault')}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Set as default vehicle</span>
              </label>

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
                  {isSubmitting ? 'Saving...' : 'Save Vehicle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Vehicle?"
        description={`Remove ${deleteTarget?.registrationNumber} (${deleteTarget?.brand} ${deleteTarget?.model}) from your account?`}
        confirmLabel="Delete Vehicle"
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
