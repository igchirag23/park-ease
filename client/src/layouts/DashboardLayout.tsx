import {
  BarChart3,
  CalendarCheck,
  Car,
  ClipboardList,
  Cloud,
  CloudOff,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  ParkingSquare,
  PlusCircle,
  QrCode,
  ShieldCheck,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { CloudDeployModal } from '../components/CloudDeployModal';
import { Logo } from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { getCloudConfig, subscribeToCloudSync } from '../services/cloudSync';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  end?: boolean;
}

const userNavItems: NavItem[] = [
  { to: '/dashboard', label: 'Driver Dashboard', icon: LayoutDashboard, end: true },
  { to: '/availability', label: 'Facility Map (B1–B2)', icon: MapPin },
  { to: '/book', label: 'Reserve Bay', icon: PlusCircle },
  { to: '/bookings', label: 'Passes & Bookings', icon: CalendarCheck },
  { to: '/vehicles', label: 'My Vehicles', icon: Car },
  { to: '/profile', label: 'Profile', icon: UserIcon },
];

const adminNavItems: NavItem[] = [
  { to: '/admin', label: 'Gate & KPI Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/verify', label: 'Gate Terminal', icon: QrCode },
  { to: '/admin/slots', label: 'Bay Maintenance', icon: ParkingSquare },
  { to: '/admin/bookings', label: 'All Reservations', icon: ClipboardList },
  { to: '/admin/users', label: 'Driver Accounts', icon: Users },
  { to: '/admin/reports', label: 'Reports & Revenue', icon: BarChart3 },
];

export function DashboardLayout({ mode }: { mode: 'USER' | 'ADMIN' }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [cloudActive, setCloudActive] = useState(() => {
    const cfg = getCloudConfig();
    return cfg.enabled && !!cfg.supabaseUrl && !!cfg.supabaseAnonKey;
  });

  const refreshCloudBadge = () => {
    const cfg = getCloudConfig();
    setCloudActive(cfg.enabled && !!cfg.supabaseUrl && !!cfg.supabaseAnonKey);
  };

  useEffect(() => {
    const unsubscribe = subscribeToCloudSync(() => {
      toast('Live facility update synced from Supabase', { icon: '☁️' });
    });
    return unsubscribe;
  }, [cloudActive]);

  const navItems = mode === 'ADMIN' ? adminNavItems : userNavItems;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#0B1220] text-slate-300">
      <div className="px-5 py-5 border-b border-slate-800/80 flex items-center justify-between">
        <Link
          to={mode === 'ADMIN' ? '/admin' : '/dashboard'}
          onClick={() => setMobileOpen(false)}
        >
          <Logo variant="light" />
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="Close menu"
        >
          <X size={18} />
        </button>
      </div>

      <div className="px-4 py-3">
        <div className="px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-blue-600/20 text-blue-400 flex items-center justify-center font-semibold text-sm shrink-0">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
            <p className="text-[11px] text-slate-400 flex items-center gap-1">
              {mode === 'ADMIN' && <ShieldCheck size={11} className="text-emerald-400" />}
              {mode === 'ADMIN' ? 'Admin & Gate Control' : 'Driver Portal'}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                }`
              }
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        {user?.role === 'ADMIN' && (
          <div className="pt-4 mt-4 border-t border-slate-800/80">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Portal Switcher
            </p>
            <Link
              to={mode === 'ADMIN' ? '/availability' : '/admin'}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
            >
              <MapPin size={16} />
              <span>{mode === 'ADMIN' ? 'Driver Facility Map' : 'Admin & Gate Console'}</span>
            </Link>
          </div>
        )}
      </nav>

      <div className="p-3 border-t border-slate-800/80 space-y-1.5">
        <button
          type="button"
          onClick={() => {
            setCloudModalOpen(true);
            setMobileOpen(false);
          }}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-colors"
        >
          <span className="flex items-center gap-2">
            {cloudActive ? (
              <Cloud size={15} className="text-emerald-400" />
            ) : (
              <CloudOff size={15} className="text-slate-400" />
            )}
            <span>Free Cloud &amp; Deploy</span>
          </span>
          <span
            className={`h-2 w-2 rounded-full ${
              cloudActive ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
          />
        </button>

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
        >
          <LogOut size={18} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-68 max-w-full h-full z-10 shadow-2xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>Underground Decks B1 &amp; B2 &bull; 16 Managed Bays</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setCloudModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
            >
              {cloudActive ? (
                <Cloud size={14} className="text-emerald-600" />
              ) : (
                <CloudOff size={14} className="text-slate-500" />
              )}
              <span>{cloudActive ? 'Supabase Sync' : 'Local Fallback'}</span>
            </button>

            {mode === 'USER' ? (
              <Link
                to="/book"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
              >
                <PlusCircle size={15} />
                <span>Reserve Bay</span>
              </Link>
            ) : (
              <Link
                to="/admin/verify"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
              >
                <QrCode size={15} />
                <span>Gate Terminal</span>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <CloudDeployModal
        open={cloudModalOpen}
        onClose={() => setCloudModalOpen(false)}
        onSyncStatusChange={refreshCloudBadge}
      />
    </div>
  );
}
