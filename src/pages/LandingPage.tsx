import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Layers,
  MapPin,
  Menu,
  MessageSquareWarning,
  Package,
  Printer,
  Route as RouteIcon,
  ScanLine,
  Search,
  ShieldCheck,
  Ship,
  Sparkles,
  Star,
  Truck,
  Users,
  UserCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TRACKING_STAGES, TrackingStage } from '../types/courier';
import { formatDisplayDate, formatINR } from '../utils/formatters';
import { SwiftShipLogo } from '../components/auth/SwiftShipLogo';
import { ToastContainer } from '../components/ui/ToastContainer';

interface ModuleHighlight {
  code: string;
  name: string;
  summary: string;
  icon: React.ComponentType<{ className?: string }>;
  category: 'Operations' | 'Logistics' | 'Finance' | 'Care';
}

const SYSTEM_MODULES: ModuleHighlight[] = [
  { code: '01', name: 'Customers', summary: 'Sender & receiver directory with relational history.', icon: Users, category: 'Operations' },
  { code: '02', name: 'Employees', summary: 'Hub managers, billing leads & payroll tracking.', icon: Briefcase, category: 'Operations' },
  { code: '03', name: 'Branches', summary: 'Regional sorting hubs across 5 Maharashtra cities.', icon: Building2, category: 'Logistics' },
  { code: '04', name: 'Couriers', summary: 'Parcel booking ledger with weight & date tracking.', icon: Package, category: 'Operations' },
  { code: '05', name: 'Shipments', summary: 'Inter-city dispatch schedules & delivery dates.', icon: Ship, category: 'Logistics' },
  { code: '06', name: 'Payments', summary: 'UPI, Card, Cash & Corporate freight settlements.', icon: CreditCard, category: 'Finance' },
  { code: '07', name: 'Vehicles', summary: 'Trucks, vans & bikes with payload capacity bars.', icon: Truck, category: 'Logistics' },
  { code: '08', name: 'Delivery Staff', summary: 'Last-mile executives & live branch availability.', icon: UserCheck, category: 'Operations' },
  { code: '09', name: 'Live Tracking', summary: '6-stage checkpoint progression & hub scans.', icon: MapPin, category: 'Logistics' },
  { code: '10', name: 'Delivery', summary: 'Staff assignments & proof-of-delivery status.', icon: ClipboardCheck, category: 'Logistics' },
  { code: '11', name: 'Complaints', summary: 'Customer issue tickets linked to consignments.', icon: MessageSquareWarning, category: 'Care' },
  { code: '12', name: 'Feedback', summary: 'Verified 5-star ratings & delivery reviews.', icon: Star, category: 'Care' },
  { code: '13', name: 'Routes', summary: 'Highway corridor distances across regional hubs.', icon: RouteIcon, category: 'Logistics' },
  { code: '14', name: 'Insurance', summary: 'Cargo shield policies, underwriters & claims.', icon: ShieldCheck, category: 'Finance' },
];

const SHOWCASE_HIGHLIGHTS = [
  {
    title: 'Interactive 3D Packaging UI',
    description: 'Articulated 3D cardboard boxes for Login/Sign Up and live parcel unsealing inspection.',
    icon: Package,
  },
  {
    title: 'Barcode Scanner & Thermal Receipts',
    description: 'Simulated airway-bill barcode scanner and animated packing flow that prints dispatch receipts.',
    icon: ScanLine,
  },
  {
    title: 'Warehouse Conveyor & Smart Sorting',
    description: 'Real-time animated conveyor belt, bay staging counters, and one-click DELIVERED ink stamping.',
    icon: Printer,
  },
  {
    title: 'Executive Analytics & CSV Export',
    description: 'Recharts revenue breakdowns, CSAT ratings, JSON database backups, and instant CSV downloads.',
    icon: BarChart3,
  },
];

const TECH_STACK = [
  { name: 'React 19 + TypeScript', detail: 'Type-safe relational state & modular UI components' },
  { name: 'Tailwind CSS v4', detail: 'Responsive mobile-first styling, media queries & dark mode' },
  { name: 'Motion Animations', detail: 'Spring physics with full prefers-reduced-motion support' },
  { name: 'Recharts + LocalStorage', detail: 'Interactive logistics charts & persistent 14-table store' },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { db, auth, addToast } = useApp();
  const prefersReducedMotion = useReducedMotion();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [trackInput, setTrackInput] = useState(db.couriers[0]?.id || 'SWF-8001');
  const [selectedCourierId, setSelectedCourierId] = useState(db.couriers[0]?.id || 'SWF-8001');
  const [previewStageIdx, setPreviewStageIdx] = useState(3);

  const totalRecords = useMemo(() => {
    return (
      db.customers.length +
      db.employees.length +
      db.branches.length +
      db.couriers.length +
      db.shipments.length +
      db.payments.length +
      db.vehicles.length +
      db.deliveryStaff.length +
      db.tracking.length +
      db.deliveries.length +
      db.complaints.length +
      db.feedback.length +
      db.routes.length +
      db.insurance.length
    );
  }, [db]);

  const trackedBundle = useMemo(() => {
    const target = selectedCourierId.trim().toUpperCase();
    const courier = db.couriers.find((c) => c.id.toUpperCase() === target) || db.couriers[0];
    if (!courier) return null;

    const sender = db.customers.find((c) => c.id === courier.senderId);
    const receiver = db.customers.find((c) => c.id === courier.receiverId);
    const shipment = db.shipments.find((s) => s.courierId === courier.id);
    const tracking = db.tracking.find((t) => t.courierId === courier.id);
    const payment = db.payments.find((p) => p.courierId === courier.id);
    const route = db.routes.find((r) => r.courierId === courier.id);
    const insurance = db.insurance.find((i) => i.courierId === courier.id);

    const stage: TrackingStage = tracking?.status || 'Booking Confirmed';
    const stageIdx = Math.max(0, TRACKING_STAGES.indexOf(stage));

    return {
      courier,
      sender,
      receiver,
      shipment,
      tracking,
      payment,
      route,
      insurance,
      stage,
      stageIdx,
    };
  }, [db, selectedCourierId]);

  const handleTrackSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = trackInput.trim().toUpperCase();
    if (!cleaned) return;
    const found = db.couriers.find((c) => c.id.toUpperCase() === cleaned);
    if (!found) {
      addToast('Consignment Not Found', `Try one of the sample IDs like ${db.couriers[0]?.id || 'SWF-8001'}.`, 'info');
      return;
    }
    setSelectedCourierId(found.id);
  };

  const handleOpenPortal = () => {
    navigate(auth.isAuthenticated ? '/' : '/login');
  };

  const scrollToSection = (id: string) => {
    setMobileNavOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  };

  return (
    <div id="landing-top" className="min-h-screen bg-[#FAF9F6] text-[#1C1917] selection:bg-[#C96B2B]/15 selection:text-[#C96B2B]">
      {/* Sticky Navigation */}
      <header className="sticky top-0 z-40 border-b border-stone-200/90 bg-[#FAF9F6]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => scrollToSection('landing-top')}
            className="text-left focus:outline-none"
          >
            <SwiftShipLogo />
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600" aria-label="Landing sections">
            <button type="button" onClick={() => scrollToSection('features')} className="hover:text-[#1C1917] transition-colors">
              Features
            </button>
            <button type="button" onClick={() => scrollToSection('pipeline')} className="hover:text-[#1C1917] transition-colors">
              Live Pipeline
            </button>
            <button type="button" onClick={() => scrollToSection('architecture')} className="hover:text-[#1C1917] transition-colors">
              14 Modules
            </button>
            <button type="button" onClick={() => scrollToSection('tech-stack')} className="hover:text-[#1C1917] transition-colors">
              Tech Stack
            </button>
          </nav>

          <div className="hidden sm:flex items-center gap-2.5">
            {!auth.isAuthenticated && (
              <button
                type="button"
                onClick={() => navigate('/signup')}
                className="rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#1C1917] hover:border-stone-400 hover:bg-stone-50 transition-colors"
              >
                Sign Up
              </button>
            )}
            <button
              type="button"
              onClick={handleOpenPortal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C1917] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-stone-800 transition-colors shadow-xs"
            >
              <span>{auth.isAuthenticated ? 'Open Dashboard' : 'Sign In'}</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#DFC7A7]" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileNavOpen}
          >
            {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileNavOpen && (
          <div className="md:hidden border-t border-stone-200 bg-white px-4 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2 text-sm font-medium text-stone-700">
              <button type="button" onClick={() => scrollToSection('features')} className="rounded-lg bg-[#FAF9F6] px-3 py-2 text-left">
                Features
              </button>
              <button type="button" onClick={() => scrollToSection('pipeline')} className="rounded-lg bg-[#FAF9F6] px-3 py-2 text-left">
                Live Pipeline
              </button>
              <button type="button" onClick={() => scrollToSection('architecture')} className="rounded-lg bg-[#FAF9F6] px-3 py-2 text-left">
                14 Modules
              </button>
              <button type="button" onClick={() => scrollToSection('tech-stack')} className="rounded-lg bg-[#FAF9F6] px-3 py-2 text-left">
                Tech Stack
              </button>
            </div>
            <div className="flex flex-col gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={handleOpenPortal}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#C96B2B] px-4 py-2.5 text-sm font-semibold text-white"
              >
                <span>{auth.isAuthenticated ? 'Open Dashboard' : 'Sign In / Sign Up'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-stone-200/80">
        {/* Subtle grid background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(168,162,158,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(168,162,158,0.14) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#C96B2B]/30 bg-white px-3.5 py-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#C96B2B] shadow-xs">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Courier Management System · Full-Stack Simulation</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-[#1C1917] leading-[1.05]">
                Precision Courier Dispatch,{' '}
                <span className="text-[#C96B2B]">Live Tracking</span> &amp; Fleet Control.
              </h1>

              <p className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-xl">
                SwiftShip unifies parcel bookings, warehouse sorting bays, multi-city freight
                corridors, barcode verification, billing, and real-time analytics inside one clean
                operations workspace.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleOpenPortal}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1C1917] px-6 py-3.5 text-sm font-semibold text-white hover:bg-stone-800 transition-all shadow-sm"
                >
                  <Package className="h-4 w-4 text-[#DFC7A7]" />
                  <span>{auth.isAuthenticated ? 'Enter Dispatch Dashboard' : 'Get Started (Sign In / Sign Up)'}</span>
                  <ArrowRight className="h-4 w-4 text-[#DFC7A7]" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('features')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-6 py-3.5 text-sm font-semibold text-[#1C1917] hover:border-[#C96B2B] hover:text-[#C96B2B] transition-colors"
                >
                  <span>Explore Features</span>
                </button>
              </div>

              {/* Compact Metrics Strip */}
              <div className="grid grid-cols-3 gap-4 pt-5 border-t border-stone-200/90 max-w-lg">
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-[#1C1917] tabular-nums">
                    14
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">Relational Tables</p>
                </div>
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-[#C96B2B] tabular-nums">
                    {totalRecords}+
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">Live Records</p>
                </div>
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-[#3563E9] tabular-nums">
                    {db.branches.length}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">Regional Hubs</p>
                </div>
              </div>
            </motion.div>

            {/* Right Interactive Quick-Track Preview Card */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08, ease: 'easeOut' }}
              className="lg:col-span-6"
            >
              <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 shadow-[0_20px_50px_rgba(28,25,23,0.08)]">
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-stone-100">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1C1917] text-white">
                      <MapPin className="h-4 w-4 text-[#DFC7A7]" />
                    </span>
                    <div>
                      <p className="font-display text-sm font-bold text-[#1C1917]">
                        Interactive Consignment Lookup
                      </p>
                      <p className="text-[11px] text-stone-500">
                        Test live parcel tracking directly from the landing page
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700">
                    LIVE DATA
                  </span>
                </div>

                {/* Quick Search */}
                <form onSubmit={handleTrackSearch} className="mt-4 flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                    <input
                      type="text"
                      value={trackInput}
                      onChange={(e) => setTrackInput(e.target.value)}
                      placeholder="Enter Courier ID (e.g., SWF-8001)"
                      className="w-full rounded-lg border border-stone-200 bg-[#FAF9F6] pl-9 pr-3 py-2 font-mono text-xs sm:text-sm text-[#1C1917] focus:border-[#C96B2B] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#C96B2B] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#B2591D] transition-colors whitespace-nowrap"
                  >
                    Track Parcel
                  </button>
                </form>

                {/* Quick Chips */}
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-stone-400 mr-1">Samples:</span>
                  {db.couriers.slice(0, 5).map((c) => {
                    const active = trackedBundle?.courier.id === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setTrackInput(c.id);
                          setSelectedCourierId(c.id);
                        }}
                        className={`rounded-md px-2 py-1 font-mono text-[11px] font-semibold transition-colors ${
                          active
                            ? 'bg-[#1C1917] text-white'
                            : 'bg-[#FAF9F6] text-stone-600 hover:bg-stone-200/70'
                        }`}
                      >
                        {c.id}
                      </button>
                    );
                  })}
                </div>

                {/* Tracked Consignment Snapshot */}
                {trackedBundle && (
                  <div className="mt-4 rounded-xl border border-stone-200 bg-[#FAF9F6] p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-[#C96B2B]">
                          {trackedBundle.courier.id}
                        </span>
                        <h2 className="font-display text-base sm:text-lg font-bold text-[#1C1917]">
                          {trackedBundle.shipment?.sourceCity || 'Mumbai'} →{' '}
                          {trackedBundle.shipment?.destinationCity || 'Pune'}
                        </h2>
                      </div>
                      <span className="rounded-full bg-white border border-stone-200 px-3 py-1 text-xs font-semibold text-[#1C1917]">
                        {trackedBundle.stage}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div>
                      <div className="h-2 w-full rounded-full bg-stone-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#C96B2B] transition-all duration-300"
                          style={{
                            width: `${((trackedBundle.stageIdx + 1) / TRACKING_STAGES.length) * 100}%`,
                          }}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-stone-500">
                        <span>{trackedBundle.tracking?.currentLocation || 'Origin Hub'}</span>
                        <span>
                          Stage {trackedBundle.stageIdx + 1}/{TRACKING_STAGES.length}
                        </span>
                      </div>
                    </div>

                    {/* 3-Column Metadata */}
                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-stone-200/80 text-xs">
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider text-stone-400">Parties</p>
                        <p className="mt-0.5 font-semibold text-[#1C1917] truncate">
                          {trackedBundle.sender?.name.split(' ')[0]} →{' '}
                          {trackedBundle.receiver?.name.split(' ')[0]}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-stone-400">Weight &amp; Fee</p>
                        <p className="mt-0.5 font-mono font-semibold text-[#1C1917] tabular-nums">
                          {trackedBundle.courier.weight}kg ·{' '}
                          {trackedBundle.payment ? formatINR(trackedBundle.payment.amount) : '₹640'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-stone-400">ETA Date</p>
                        <p className="mt-0.5 font-mono font-semibold text-[#1C1917] tabular-nums">
                          {formatDisplayDate(trackedBundle.shipment?.deliveryDate || trackedBundle.courier.bookingDate)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section id="features" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="max-w-2xl mb-10">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#C96B2B]">
            Interactive Logistics Experience
          </p>
          <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917]">
            Built Beyond Static CRUD Tables
          </h2>
          <p className="mt-2 text-sm sm:text-base text-stone-600">
            Every core logistics workflow features tactile, interactive components tailored for dispatch operators.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SHOWCASE_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="group rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_10px_rgba(28,25,23,0.03)] transition-all duration-200 hover:-translate-y-1 hover:border-[#C96B2B]/50 hover:shadow-md"
              >
                <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-stone-200 bg-[#FAF9F6] text-[#C96B2B] group-hover:bg-[#FFF7ED]">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="font-display text-base font-bold text-[#1C1917]">{item.title}</h3>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-stone-600">
                  {item.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Interactive 6-Stage Delivery Pipeline */}
      <section id="pipeline" className="border-y border-stone-200/80 bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#3563E9]">
                End-to-End Consignment Lifecycle
              </p>
              <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917]">
                6-Stage Real-Time Dispatch Pipeline
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-stone-500">
              Click any stage below to inspect checkpoint transitions.
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-5 sm:p-7">
            <div className="h-2 w-full rounded-full bg-stone-200 overflow-hidden mb-6">
              <div
                className="h-full rounded-full bg-[#3563E9] transition-all duration-300"
                style={{
                  width: `${((previewStageIdx + 1) / TRACKING_STAGES.length) * 100}%`,
                }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {TRACKING_STAGES.map((stageName, idx) => {
                const completed = idx < previewStageIdx;
                const current = idx === previewStageIdx;
                return (
                  <button
                    key={stageName}
                    type="button"
                    onClick={() => setPreviewStageIdx(idx)}
                    className={`rounded-xl border p-3.5 text-left transition-all ${
                      current
                        ? 'border-[#3563E9] bg-white shadow-sm ring-2 ring-[#3563E9]/15'
                        : completed
                          ? 'border-stone-300 bg-white/80'
                          : 'border-stone-200/80 bg-white/40 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-[10px] font-bold text-[#3563E9]">
                        0{idx + 1}
                      </span>
                      {(completed || current) && (
                        <CheckCircle2
                          className={`h-4 w-4 ${
                            current ? 'text-[#3563E9]' : 'text-emerald-600'
                          }`}
                        />
                      )}
                    </div>
                    <p className="font-display text-xs sm:text-sm font-bold text-[#1C1917] leading-snug">
                      {stageName}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 14 Relational Modules Architecture */}
      <section id="architecture" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#C96B2B]">
              Modular Relational Schema
            </p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917]">
              14 Integrated Management Modules
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-full border border-stone-200 bg-white px-3.5 py-1.5 font-mono text-xs font-semibold text-stone-600">
            <Layers className="h-3.5 w-3.5 text-[#3563E9]" />
            Full CRUD · Search · CSV Export
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {SYSTEM_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.code}
                className="flex items-start gap-3.5 rounded-xl border border-stone-200/90 bg-white p-4 shadow-[0_1px_4px_rgba(28,25,23,0.03)]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FAF9F6] border border-stone-200 text-[#1C1917]">
                  <Icon className="h-4 w-4 text-[#C96B2B]" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-[#3563E9]">
                      {mod.code}
                    </span>
                    <h3 className="font-display text-sm font-bold text-[#1C1917] truncate">
                      {mod.name}
                    </h3>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-stone-500">{mod.summary}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tech Stack & Project CTA */}
      <section id="tech-stack" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16">
        <div className="rounded-3xl bg-[#1C1917] text-white p-6 sm:p-10 lg:p-12 shadow-xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-[#DFC7A7]">
                Ready for Project Evaluation
              </span>
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
                Experience SwiftShip Live in Seconds.
              </h2>
              <p className="text-sm sm:text-base text-stone-300 max-w-xl leading-relaxed">
                Sign in or register through our interactive 3D packaging portal to explore the full
                14-table Courier Management System, live tracking, and analytics.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleOpenPortal}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C96B2B] px-6 py-3 text-sm font-semibold text-white hover:bg-[#B2591D] transition-colors"
                >
                  <span>{auth.isAuthenticated ? 'Open Dashboard' : 'Open Login / Sign Up'}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              {TECH_STACK.map((tech) => (
                <div
                  key={tech.name}
                  className="rounded-xl border border-white/10 bg-white/5 px-4 py-3"
                >
                  <p className="font-display text-sm font-bold text-white">{tech.name}</p>
                  <p className="text-xs text-stone-400 mt-0.5">{tech.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-stone-200 bg-white py-6">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-xs text-stone-500">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-[#1C1917]">SwiftShip</span>
            <span>·</span>
            <span>Courier Management System</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="hover:text-[#1C1917] transition-colors"
            >
              Portal Auth
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('landing-top')}
              className="font-semibold text-[#C96B2B] hover:underline"
            >
              Back to top ↑
            </button>
          </div>
        </div>
      </footer>
      <ToastContainer />
    </div>
  );
};
