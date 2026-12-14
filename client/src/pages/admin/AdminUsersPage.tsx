import { format } from 'date-fns';
import { Ban, CheckCircle, Eye, Search, Shield, Users, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ConfirmModal } from '../../components/ConfirmModal';
import { EmptyState } from '../../components/EmptyState';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { BookingStatusBadge } from '../../components/StatusBadge';
import { api, getApiErrorMessage } from '../../services/api';
import { BookingStatus, User } from '../../types';

interface AdminUserRow extends User {
  bookings: Array<{
    id: string;
    bookingCode: string;
    status: BookingStatus;
    startTime: string;
    endTime: string;
    slot: { slotNumber: string };
  }>;
}

export function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<AdminUserRow | null>(null);
  const [blockTarget, setBlockTarget] = useState<AdminUserRow | null>(null);
  const [toggling, setToggling] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ success: boolean; data: AdminUserRow[] }>(
        '/admin/users',
        { params: search.trim() ? { search: search.trim() } : undefined }
      );
      setUsers(res.data.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load users'));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleConfirmToggleBlock = async () => {
    if (!blockTarget) return;
    setToggling(true);
    try {
      await api.put(`/admin/users/${blockTarget.id}/block`);
      toast.success(
        blockTarget.isBlocked
          ? `${blockTarget.name} unblocked.`
          : `${blockTarget.name} blocked.`
      );
      setBlockTarget(null);
      await loadUsers();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update user status'));
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
          <p className="text-sm text-slate-500 mt-1">
            Inspect registered drivers, review recent reservations, and manage account access.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="relative max-w-md">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users found"
          description="Try adjusting your search query."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3 font-semibold">User</th>
                  <th className="px-5 py-3 font-semibold">Phone</th>
                  <th className="px-5 py-3 font-semibold">Role</th>
                  <th className="px-5 py-3 font-semibold">Vehicles / Bookings</th>
                  <th className="px-5 py-3 font-semibold">Account Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{u.phone}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold ${
                          u.role === 'ADMIN'
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {u.role === 'ADMIN' && <Shield size={11} />}
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {u._count?.vehicles ?? 0} vehicles &bull; {u._count?.bookings ?? 0}{' '}
                      bookings
                    </td>
                    <td className="px-5 py-3.5">
                      {u.isBlocked ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200">
                          Blocked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setSelectedUser(u)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                        >
                          <Eye size={13} /> Bookings
                        </button>
                        {u.role !== 'ADMIN' && (
                          <button
                            onClick={() => setBlockTarget(u)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                              u.isBlocked
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                : 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                            }`}
                          >
                            {u.isBlocked ? (
                              <>
                                <CheckCircle size={13} /> Unblock
                              </>
                            ) : (
                              <>
                                <Ban size={13} /> Block
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* User Bookings Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {selectedUser.name}&apos;s Recent Bookings
                </h3>
                <p className="text-xs text-slate-500">{selectedUser.email}</p>
              </div>
              <button
                onClick={() => setSelectedUser(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            {selectedUser.bookings.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                No reservations recorded for this user.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto">
                {selectedUser.bookings.map((b) => (
                  <div
                    key={b.id}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-mono text-xs font-bold text-slate-900">
                        {b.bookingCode} &bull; Slot {b.slot.slotNumber}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {format(new Date(b.startTime), 'MMM d, h:mm a')} &ndash;{' '}
                        {format(new Date(b.endTime), 'h:mm a')}
                      </p>
                    </div>
                    <BookingStatusBadge status={b.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!blockTarget}
        title={blockTarget?.isBlocked ? 'Unblock User Account?' : 'Block User Account?'}
        description={
          blockTarget?.isBlocked
            ? `Restore ParkEase access for ${blockTarget?.name} (${blockTarget?.email})?`
            : `Prevent ${blockTarget?.name} (${blockTarget?.email}) from logging in or reserving slots?`
        }
        confirmLabel={blockTarget?.isBlocked ? 'Unblock Account' : 'Block Account'}
        variant={blockTarget?.isBlocked ? 'primary' : 'danger'}
        isLoading={toggling}
        onConfirm={handleConfirmToggleBlock}
        onCancel={() => setBlockTarget(null)}
      />
    </div>
  );
}
