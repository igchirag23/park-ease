import { zodResolver } from '@hookform/resolvers/zod';
import {
  Car,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { BlueprintLoginCanvas } from '../components/BlueprintLoginCanvas';
import { Logo } from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../services/api';
import { PortalMode } from '../types';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [portal, setPortal] = useState<PortalMode>('driver');
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const switchPortal = (nextPortal: PortalMode) => {
    setPortal(nextPortal);
    setServerError(null);
  };

  const handleOneClickDemo = (targetPortal: PortalMode) => {
    setPortal(targetPortal);
    setServerError(null);
    if (targetPortal === 'admin') {
      setValue('email', 'admin@parkease.com', { shouldValidate: true });
      setValue('password', 'Admin@123', { shouldValidate: true });
    } else {
      setValue('email', 'user@parkease.com', { shouldValidate: true });
      setValue('password', 'User@123', { shouldValidate: true });
    }
  };

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const loggedInUser = await login(values.email, values.password, portal);
      toast.success(
        portal === 'admin'
          ? `Gate Control ready — ${loggedInUser.name}`
          : `Welcome back, ${loggedInUser.name}!`
      );
      navigate(
        portal === 'admin' && loggedInUser.role === 'ADMIN' ? '/admin' : '/dashboard',
        { replace: true }
      );
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Invalid credentials');
      setServerError(msg);
      toast.error(msg);
    }
  };

  return (
    <BlueprintLoginCanvas>
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-block">
          <Logo variant="light" size="lg" />
        </Link>
        <h1 className="mt-4 text-2xl font-bold text-white tracking-tight">
          Dual-Portal Sign-In Gate
        </h1>
        <p className="mt-1.5 text-sm text-slate-300">
          Select your workspace to access Driver Parking or Gate Control
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white/95 backdrop-blur-md py-7 px-6 sm:px-8 rounded-2xl border border-cyan-400/25 shadow-[0_20px_60px_rgba(0,0,0,0.55)]">
          {/* Dual-Portal Switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200 mb-6">
            <button
              type="button"
              onClick={() => switchPortal('driver')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition-all ${
                portal === 'driver'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Car size={15} />
              <span>Driver Portal</span>
            </button>
            <button
              type="button"
              onClick={() => switchPortal('admin')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition-all ${
                portal === 'admin'
                  ? 'bg-[#0B1220] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck size={15} />
              <span>Admin &amp; Gate</span>
            </button>
          </div>

          {serverError && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {portal === 'admin' ? 'Operator Email' : 'Driver Email'}
              </label>
              <div className="relative">
                <Mail
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="email"
                  autoComplete="email"
                  placeholder={
                    portal === 'admin' ? 'admin@parkease.com' : 'user@parkease.com'
                  }
                  {...register('email')}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  {...register('password')}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full py-2.5 px-4 rounded-xl text-white font-semibold text-sm shadow-xs transition-colors disabled:opacity-60 ${
                portal === 'admin'
                  ? 'bg-[#0B1220] hover:bg-slate-800'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {isSubmitting
                ? 'Authenticating...'
                : portal === 'admin'
                ? 'Enter Admin & Gate Control'
                : 'Enter Driver Portal'}
            </button>
          </form>

          {/* One-Click Presentation Credential Autofill */}
          <div className="mt-6 pt-5 border-t border-slate-200">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2.5 flex items-center gap-1.5">
              <Sparkles size={12} className="text-blue-600" />
              <span>One-Click Presentation Autofill</span>
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleOneClickDemo('driver')}
                className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-colors ${
                  portal === 'driver'
                    ? 'border-blue-300 bg-blue-50/70'
                    : 'border-slate-200 hover:border-blue-300 hover:bg-blue-50/40'
                }`}
              >
                <Car size={16} className="text-blue-600 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">Driver Demo</p>
                  <p className="text-[11px] text-slate-500 truncate">user@parkease.com</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => handleOneClickDemo('admin')}
                className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-colors ${
                  portal === 'admin'
                    ? 'border-emerald-300 bg-emerald-50/70'
                    : 'border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/40'
                }`}
              >
                <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">Admin &amp; Gate</p>
                  <p className="text-[11px] text-slate-500 truncate">admin@parkease.com</p>
                </div>
              </button>
            </div>
          </div>

          <p className="mt-5 text-center text-sm text-slate-600">
            New driver?{' '}
            <Link to="/register" className="font-semibold text-blue-600 hover:text-blue-700">
              Create account
            </Link>
          </p>
        </div>
      </div>
    </BlueprintLoginCanvas>
  );
}
