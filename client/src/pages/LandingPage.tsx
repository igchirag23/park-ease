import {
  ArrowRight,
  CheckCircle2,
  Cloud,
  IndianRupee,
  MapPin,
  QrCode,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { FacilityTelemetry, ParkingZone } from '../types';

export function LandingPage() {
  const { user, portal } = useAuth();
  const [zones, setZones] = useState<ParkingZone[]>([]);
  const [telemetry, setTelemetry] = useState<FacilityTelemetry | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<{ success: boolean; data: ParkingZone[] }>('/zones'),
      api.get<{ success: boolean; data: FacilityTelemetry }>('/zones/telemetry'),
    ])
      .then(([zRes, tRes]) => {
        setZones(zRes.data.data);
        setTelemetry(tRes.data.data);
      })
      .catch(() => {});
  }, []);

  const totalBays = telemetry?.totalBays ?? 16;
  const availableNow = telemetry?.availableNow ?? 9;
  const sessionRevenue = telemetry?.sessionRevenue ?? 0;

  const dashboardPath =
    user?.role === 'ADMIN' && portal === 'admin' ? '/admin' : '/dashboard';

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/">
            <Logo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-slate-900 transition-colors">
              Features
            </a>
            <a href="#levels" className="hover:text-slate-900 transition-colors">
              Levels B1 &amp; B2
            </a>
            <a href="#how-it-works" className="hover:text-slate-900 transition-colors">
              Gate Workflow
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors shadow-xs"
              >
                <span>Open Portal</span>
                <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Portal Sign-In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors shadow-xs"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#060d1b] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-26">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-xs font-semibold">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Smart Underground Facility &bull; Level B1 &amp; Level B2
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1]">
                Smart Digital Parking with Instant QR &amp; FASTag Passes.
              </h1>

              <p className="text-lg text-slate-300 max-w-2xl leading-relaxed">
                Reserve underground bays across Level B1 Standard &amp; North Wing (₹40–₹50/hr)
                or Level B2 EV Fast-Charging &amp; Compact Eco Zone (₹30–₹80/hr). Verified at
                gates with deterministic PINs, HSRP plates, and real-time telemetry.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to={user ? '/availability' : '/login'}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm shadow-lg shadow-blue-600/25 transition-all"
                >
                  <span>Find Parking Bay</span>
                  <ArrowRight size={17} />
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-slate-100 font-semibold text-sm transition-all"
                >
                  <span>Driver Registration</span>
                </Link>
              </div>
            </div>

            {/* Live Blueprint Telemetry Preview */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-slate-900/90 border border-cyan-500/25 p-6 shadow-2xl">
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <div>
                    <p className="text-[11px] font-mono text-cyan-400 uppercase tracking-wider">
                      Live Telemetry Strip
                    </p>
                    <h2 className="text-lg font-semibold text-white mt-0.5">
                      Underground Decks B1–B2
                    </h2>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-semibold border border-emerald-500/25">
                    {availableNow} / {totalBays} Free
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2.5 my-5">
                  {['B1-01', 'B1-02', 'B1-03', 'B1-05', 'B2-01', 'B2-02', 'B2-03', 'B2-08'].map(
                    (code, idx) => {
                      const state =
                        idx === 1 || idx === 4
                          ? 'bg-red-500/20 border-red-500/40 text-red-300'
                          : idx === 2 || idx === 5
                          ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                          : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300';
                      return (
                        <div
                          key={code}
                          className={`rounded-xl border p-2.5 text-center font-mono text-xs font-bold ${state}`}
                        >
                          {code}
                        </div>
                      );
                    }
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800">
                  <span>Session Revenue</span>
                  <span className="font-mono font-bold text-white">
                    ₹{sessionRevenue.toLocaleString('en-IN')} INR
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Telemetry Strip */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Total Managed Bays', value: `${totalBays}`, sub: 'Level B1 (8) & Level B2 (8)' },
            { label: 'Available Now', value: `${availableNow}`, sub: 'Instant conflict-free booking' },
            { label: 'Dynamic Tariffs', value: '₹30–₹80/hr', sub: 'Eco, Standard, Wing & EV Fast' },
            { label: 'Session Revenue', value: `₹${sessionRevenue.toLocaleString('en-IN')}`, sub: 'Real-time INR telemetry' },
          ].map((stat) => (
            <div key={stat.label} className="bg-white rounded-xl border border-slate-200 p-5">
              <p className="text-xs font-medium text-slate-500">{stat.label}</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{stat.value}</p>
              <p className="text-xs text-slate-400 mt-1">{stat.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Reworked Agile Architecture
          </p>
          <h2 className="text-3xl font-bold text-slate-900 mt-2">
            Six Core Subsystems Built for Live Operations
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-12">
          {[
            {
              icon: ShieldCheck,
              title: 'Dual-Portal Blueprint Gate',
              desc: 'Separated Driver & Admin workspaces with cursor-reactive glowing blueprint canvas and sessionStorage persistence.',
            },
            {
              icon: MapPin,
              title: 'Multi-Level Underground Map',
              desc: 'Level B1 Standard & North Wing plus Level B2 EV Fast-Charging & Compact Eco bays with instant category filters.',
            },
            {
              icon: IndianRupee,
              title: 'Dynamic ₹ INR Pricing Engine',
              desc: 'Prevents duplicate plate bookings and calculates exact ₹30–₹80/hr totals across 1–8 hour durations.',
            },
            {
              icon: QrCode,
              title: 'Smart QR + FASTag Ticket',
              desc: 'SVG QR matrix, deterministic 4-digit PIN, HSRP plate badge, laser scan simulation, and .txt receipt download.',
            },
            {
              icon: Zap,
              title: 'Admin Gate Terminal',
              desc: 'Verify by Booking ID or License Plate, open/close barriers, override bay maintenance, and inspect the audit feed.',
            },
            {
              icon: Cloud,
              title: 'Hybrid Cloud & Offline Sync',
              desc: 'Automatic localStorage fallback paired with optional free-tier Supabase PostgreSQL + Realtime sync.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="p-6 rounded-2xl bg-white border border-slate-200 hover:border-blue-200 hover:shadow-md transition-all"
              >
                <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                  <Icon size={20} />
                </div>
                <h3 className="text-base font-semibold text-slate-900">{feat.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Levels Overview */}
      <section id="levels" className="py-16 bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-8">
            Underground Parking Decks &amp; Hourly Tariffs
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            {zones.map((z) => (
              <div key={z.id} className="bg-white rounded-2xl border border-slate-200 p-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-xs font-bold px-3 py-1 rounded-lg bg-slate-900 text-cyan-300">
                    DECK {z.code}
                  </span>
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                    {z.stats?.available ?? 0} of {z.stats?.total ?? 8} Available
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-slate-900">{z.name}</h3>
                <p className="text-xs text-slate-500 mt-1">{z.location}</p>
                <p className="text-sm text-slate-600 mt-2">{z.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section id="how-it-works" className="py-16 bg-[#060d1b] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold">End-to-End Digital Gate Control</h2>
            <p className="text-slate-300 mt-2 text-sm leading-relaxed">
              Every reservation issues a deterministic 4-digit Gate PIN, HSRP vehicle badge,
              and scannable QR pass verifiable by gate operators in one click.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 gap-3 text-sm">
            {[
              '1. Select Driver or Admin Portal',
              '2. Filter Level B1/B2 & Reserve',
              '3. Scan Smart QR / Enter PIN',
              '4. Check-OUT & Export .txt Receipt',
            ].map((step) => (
              <div
                key={step}
                className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-900 border border-slate-800"
              >
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4">
          <Logo size="sm" />
          <p className="text-xs text-slate-500">
            ParkEase &ndash; Smart Digital Parking Slot Reservation &amp; Management System
          </p>
          <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
            <Link to="/login" className="hover:text-slate-900">
              Portal Sign-In
            </Link>
            <Link to="/register" className="hover:text-slate-900">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
