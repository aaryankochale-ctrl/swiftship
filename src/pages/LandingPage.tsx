import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Layers,
  MapPin,
  Menu,
  Package,
  Pause,
  Play,
  Printer,
  Route as RouteIcon,
  ScanLine,
  Search,
  ShieldCheck,
  Ship,
  Truck,
  Users,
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
  tag: string;
  summary: string;
  icon: React.ComponentType<{ className?: string }>;
}

const TOP_ROW_MODULES: ModuleHighlight[] = [
  {
    code: '01',
    name: 'Customers',
    tag: 'Directory',
    summary: 'Sender & consignee profiles with complete relational dispatch history.',
    icon: Users,
  },
  {
    code: '02',
    name: 'Couriers',
    tag: 'Bookings',
    summary: 'Airway bill ledger with parcel weight, dates, and instant thermal receipts.',
    icon: Package,
  },
  {
    code: '03',
    name: 'Shipments',
    tag: 'Corridors',
    summary: 'Origin-to-destination schedules mapped across Maharashtra hubs.',
    icon: Ship,
  },
  {
    code: '04',
    name: 'Live Tracking',
    tag: 'Telemetry',
    summary: '6-stage checkpoint progression from Booking Confirmed to Delivered.',
    icon: MapPin,
  },
];

const BOTTOM_ROW_MODULES: ModuleHighlight[] = [
  {
    code: '05',
    name: 'Vehicles & Fleet',
    tag: 'Capacity',
    summary: 'Trucks, cargo vans & EVs with live payload capacity bars and fuel mix.',
    icon: Truck,
  },
  {
    code: '06',
    name: 'Routes & Hubs',
    tag: 'Highways',
    summary: 'Inter-city corridor distances linking Mumbai, Pune, Nashik, Thane & Panvel.',
    icon: RouteIcon,
  },
  {
    code: '07',
    name: 'Payments',
    tag: 'Settlements',
    summary: 'UPI, Credit Card, Cash on Delivery & Corporate freight ledger.',
    icon: CreditCard,
  },
  {
    code: '08',
    name: 'Insurance & Care',
    tag: 'Protection',
    summary: 'Cargo shield coverage, 5-star customer ratings & ticket resolution.',
    icon: ShieldCheck,
  },
];

const SHOWCASE_HIGHLIGHTS = [
  {
    num: '01',
    title: '3D Packaging Auth & Inspection',
    description: 'Articulated 3D cardboard boxes for Login/Sign Up and interactive parcel unsealing with invoices.',
    icon: Package,
  },
  {
    num: '02',
    title: 'Barcode Scanner & Thermal Receipts',
    description: 'Airway-bill barcode scanner simulation and animated packing flow that prints dispatch receipts.',
    icon: ScanLine,
  },
  {
    num: '03',
    title: 'Warehouse Conveyor & Smart Sorting',
    description: 'Animated sorting conveyor belt, bay staging counters, and one-click DELIVERED ink stamping.',
    icon: Printer,
  },
  {
    num: '04',
    title: 'Executive Analytics & CSV Export',
    description: 'Recharts revenue breakdowns, CSAT ratings, JSON database backups, and instant CSV exports.',
    icon: BarChart3,
  },
];

const CORRIDOR_PREVIEWS = [
  { id: 'mum-pun', label: 'Mumbai → Pune', km: '150.5 km', eta: '2h 45m', stageIdx: 2, hub: 'Lonavala Express Plaza' },
  { id: 'pun-nsk', label: 'Pune → Nashik', km: '210.0 km', eta: '4h 10m', stageIdx: 3, hub: 'Chakan MIDC Relay' },
  { id: 'nsk-thn', label: 'Nashik → Thane', km: '175.5 km', eta: '3h 20m', stageIdx: 4, hub: 'Kasara Highway Terminal' },
  { id: 'thn-pnv', label: 'Thane → Panvel', km: '45.0 km', eta: '55m', stageIdx: 5, hub: 'Vashi Freight Hub' },
];

const MARQUEE_ITEMS = [
  'MUMBAI ↔ PUNE · 150.5 KM',
  'PUNE ↔ NASHIK · 210.0 KM',
  'NASHIK ↔ THANE · 175.5 KM',
  'THANE ↔ PANVEL · 45.0 KM',
  '8 CORE MODULES',
  '6-STAGE LIVE TRACKING',
  'THERMAL RECEIPT PRINTER',
  '3D PARCEL INSPECTION',
];

const TECH_STACK = [
  { name: 'React 19 + TypeScript', detail: 'Type-safe relational state & modular architecture' },
  { name: 'Tailwind CSS v4', detail: 'Mobile-first CSS media queries & dark/light themes' },
  { name: 'Motion Spring Engine', detail: '3D mouse tilt, scroll parallax, layoutId tabs & dual marquees' },
  { name: 'Recharts + LocalStorage', detail: 'Real-time analytics & persistent logistics store' },
];

const AnimatedNumber: React.FC<{ value: number; suffix?: string }> = ({ value, suffix = '' }) => {
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(prefersReducedMotion ? value : 0);

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplay(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const duration = 900;
    const step = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(value * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, prefersReducedMotion]);

  return (
    <span className="tabular-nums">
      {display}
      {suffix}
    </span>
  );
};

const ModuleCard: React.FC<{ mod: ModuleHighlight; direction: 'ltr' | 'rtl' }> = ({
  mod,
  direction,
}) => {
  const Icon = mod.icon;
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.article
      whileHover={prefersReducedMotion ? undefined : { y: -8, scale: 1.03 }}
      transition={{ type: 'spring', stiffness: 280, damping: 20 }}
      className="group relative mr-5 w-[265px] sm:w-[305px] shrink-0 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_4px_18px_rgba(20,20,19,0.05)] hover:border-[#C96B2B] hover:shadow-[0_18px_36px_rgba(201,107,43,0.12)] transition-colors"
    >
      <div className="flex items-start justify-between gap-3 mb-3.5">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-[#FAF9F6] text-[#C96B2B] group-hover:bg-[#141413] group-hover:text-white transition-colors">
            <Icon className="h-5 w-5" />
          </span>
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#3563E9]">
              MODULE {mod.code} · {mod.tag}
            </span>
            <h3 className="font-display text-base font-bold text-[#141413]">{mod.name}</h3>
          </div>
        </div>
        <span className="text-stone-300 group-hover:text-[#C96B2B] transition-colors">
          {direction === 'ltr' ? (
            <ArrowRight className="h-4 w-4" />
          ) : (
            <ArrowLeft className="h-4 w-4" />
          )}
        </span>
      </div>
      <p className="text-xs leading-relaxed text-stone-600">{mod.summary}</p>
    </motion.article>
  );
};

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { db, auth, addToast } = useApp();
  const prefersReducedMotion = useReducedMotion();

  const heroRef = useRef<HTMLElement>(null);
  const modulesSectionRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });

  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroCardY = useTransform(heroProgress, [0, 1], [0, 54]);
  const heroBgY = useTransform(heroProgress, [0, 1], [0, 110]);
  const heroRotateBadge = useTransform(heroProgress, [0, 1], [0, 18]);

  const { scrollYProgress: modulesProgress } = useScroll({
    target: modulesSectionRef,
    offset: ['start end', 'end start'],
  });
  const topScrollNudge = useTransform(modulesProgress, [0, 1], [-36, 36]);
  const bottomScrollNudge = useTransform(modulesProgress, [0, 1], [36, -36]);

  // Mouse-reactive 3D tilt for the Hero Quick-Track Card
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const tiltX = useSpring(useTransform(mouseY, [-0.5, 0.5], [7, -7]), {
    stiffness: 220,
    damping: 24,
  });
  const tiltY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-8, 8]), {
    stiffness: 220,
    damping: 24,
  });

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [trackInput, setTrackInput] = useState(db.couriers[0]?.id || 'SWF-8001');
  const [selectedCourierId, setSelectedCourierId] = useState(db.couriers[0]?.id || 'SWF-8001');
  const [activeCorridorId, setActiveCorridorId] = useState(CORRIDOR_PREVIEWS[0].id);
  const [previewStageIdx, setPreviewStageIdx] = useState(CORRIDOR_PREVIEWS[0].stageIdx);
  const [autoPlayPipeline, setAutoPlayPipeline] = useState(true);
  const [boxHovered, setBoxHovered] = useState(false);
  const [topPaused, setTopPaused] = useState(false);
  const [bottomPaused, setBottomPaused] = useState(false);

  // Auto-advance the 6-stage pipeline when autoPlayPipeline is active
  useEffect(() => {
    if (prefersReducedMotion || !autoPlayPipeline) return;
    const timer = window.setInterval(() => {
      setPreviewStageIdx((prev) => (prev + 1) % TRACKING_STAGES.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [autoPlayPipeline, prefersReducedMotion]);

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

    const stage: TrackingStage = tracking?.status || 'Booking Confirmed';
    const stageIdx = Math.max(0, TRACKING_STAGES.indexOf(stage));

    return {
      courier,
      sender,
      receiver,
      shipment,
      tracking,
      payment,
      stage,
      stageIdx,
    };
  }, [db, selectedCourierId]);

  const activeCorridor = useMemo(
    () => CORRIDOR_PREVIEWS.find((c) => c.id === activeCorridorId) || CORRIDOR_PREVIEWS[0],
    [activeCorridorId]
  );

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(px);
    mouseY.set(py);
  };

  const handleHeroMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const handleTrackSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = trackInput.trim().toUpperCase();
    if (!cleaned) return;
    const found = db.couriers.find((c) => c.id.toUpperCase() === cleaned);
    if (!found) {
      addToast(
        'Consignment Not Found',
        `Try one of the sample IDs like ${db.couriers[0]?.id || 'SWF-8001'}.`,
        'info'
      );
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

  const stageProgressPct = ((previewStageIdx + 1) / TRACKING_STAGES.length) * 100;
  const topLoopItems = [...TOP_ROW_MODULES, ...TOP_ROW_MODULES, ...TOP_ROW_MODULES, ...TOP_ROW_MODULES];
  const bottomLoopItems = [
    ...BOTTOM_ROW_MODULES,
    ...BOTTOM_ROW_MODULES,
    ...BOTTOM_ROW_MODULES,
    ...BOTTOM_ROW_MODULES,
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div
        id="landing-top"
        className="min-h-screen bg-[#FAF9F6] text-[#141413] selection:bg-[#C96B2B]/20 selection:text-[#C96B2B] overflow-x-clip"
      >
        {/* Scroll Progress Hairline */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX, transformOrigin: '0% 50%' }}
          className="fixed inset-x-0 top-0 z-50 h-[3px] bg-gradient-to-r from-[#C96B2B] via-[#3563E9] to-[#C96B2B]"
        />

        {/* Sticky Editorial Header */}
        <header className="sticky top-0 z-40 border-b border-stone-200/90 bg-[#FAF9F6]/90 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => scrollToSection('landing-top')}
              className="text-left focus:outline-none"
            >
              <SwiftShipLogo />
            </button>

            <nav
              className="hidden md:flex items-center gap-7 text-xs font-mono uppercase tracking-wider text-stone-600"
              aria-label="Landing sections"
            >
              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="hover:text-[#141413] transition-colors"
              >
                Capabilities
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('pipeline')}
                className="hover:text-[#141413] transition-colors"
              >
                Live Corridor
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('architecture')}
                className="hover:text-[#141413] transition-colors"
              >
                8 Modules
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('tech-stack')}
                className="hover:text-[#141413] transition-colors"
              >
                Stack
              </button>
            </nav>

            <div className="hidden sm:flex items-center gap-2.5">
              {!auth.isAuthenticated && (
                <motion.button
                  type="button"
                  whileHover={prefersReducedMotion ? undefined : { y: -1 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                  onClick={() => navigate('/signup')}
                  className="rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-[#141413] hover:border-[#141413] transition-colors"
                >
                  Sign Up
                </motion.button>
              )}
              <motion.button
                type="button"
                whileHover={prefersReducedMotion ? undefined : { scale: 1.04, y: -1 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                onClick={handleOpenPortal}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#141413] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C96B2B] transition-colors shadow-xs"
              >
                <span>{auth.isAuthenticated ? 'Open Dashboard' : 'Sign In'}</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#DFC7A7]" />
              </motion.button>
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

          <AnimatePresence>
            {mobileNavOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22 }}
                className="md:hidden overflow-hidden border-t border-stone-200 bg-white"
              >
                <div className="px-4 py-4 space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono uppercase tracking-wider text-stone-700">
                    <button
                      type="button"
                      onClick={() => scrollToSection('features')}
                      className="rounded-lg bg-[#FAF9F6] px-3 py-2.5 text-left"
                    >
                      Capabilities
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('pipeline')}
                      className="rounded-lg bg-[#FAF9F6] px-3 py-2.5 text-left"
                    >
                      Live Corridor
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('architecture')}
                      className="rounded-lg bg-[#FAF9F6] px-3 py-2.5 text-left"
                    >
                      8 Modules
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('tech-stack')}
                      className="rounded-lg bg-[#FAF9F6] px-3 py-2.5 text-left"
                    >
                      Stack
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenPortal}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#141413] px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    <span>{auth.isAuthenticated ? 'Open Dashboard' : 'Sign In / Sign Up'}</span>
                    <ArrowRight className="h-4 w-4 text-[#DFC7A7]" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </header>

        {/* Hero Section */}
        <section ref={heroRef} className="relative overflow-hidden border-b border-stone-200/90">
          {/* Parallax Engineering Grid */}
          <motion.div
            aria-hidden="true"
            style={{
              y: prefersReducedMotion ? 0 : heroBgY,
              backgroundImage:
                'linear-gradient(to right, rgba(168,162,158,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(168,162,158,0.16) 1px, transparent 1px)',
              backgroundSize: '52px 52px',
            }}
            className="pointer-events-none absolute inset-0 opacity-60"
          />

          {/* Ambient Floating Glow Orb */}
          <motion.div
            aria-hidden="true"
            animate={
              prefersReducedMotion
                ? undefined
                : { x: [0, 32, -18, 0], y: [0, -24, 14, 0], scale: [1, 1.08, 0.96, 1] }
            }
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -top-24 right-[8%] h-80 w-80 rounded-full bg-[#C96B2B]/12 blur-3xl"
          />
          <motion.div
            aria-hidden="true"
            animate={
              prefersReducedMotion
                ? undefined
                : { x: [0, -24, 18, 0], y: [0, 20, -16, 0] }
            }
            transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -bottom-24 left-[4%] h-72 w-72 rounded-full bg-[#3563E9]/10 blur-3xl"
          />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Editorial Pitch */}
              <div className="lg:col-span-6 space-y-6">
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.45, type: 'spring', stiffness: 160 }}
                  className="inline-flex items-center gap-2 rounded-full border border-[#C96B2B]/35 bg-white px-3.5 py-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#C96B2B] shadow-xs"
                >
                  <span className="h-2 w-2 rounded-full bg-[#C96B2B] animate-ping" />
                  <span>Built in Motion · Courier Operations Lab</span>
                </motion.div>

                <div className="space-y-1">
                  {[
                    { text: 'PRECISION DISPATCH.', accent: false, delay: 0.05 },
                    { text: 'REAL-TIME TRACKING.', accent: true, delay: 0.16 },
                    { text: 'FLEET COMMAND.', accent: false, delay: 0.27 },
                  ].map((line) => (
                    <div key={line.text} className="overflow-hidden">
                      <motion.h1
                        initial={prefersReducedMotion ? false : { y: '105%', rotateZ: 1.5, opacity: 0 }}
                        animate={{ y: 0, rotateZ: 0, opacity: 1 }}
                        transition={{
                          duration: 0.6,
                          delay: line.delay,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className={`font-display text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight leading-[1.03] ${
                          line.accent ? 'text-[#C96B2B]' : 'text-[#141413]'
                        }`}
                      >
                        {line.text}
                      </motion.h1>
                    </div>
                  ))}
                </div>

                {/* Animated Accent Underline Sweep */}
                <motion.div
                  initial={prefersReducedMotion ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.7, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: '0% 50%' }}
                  className="h-1 w-28 rounded-full bg-gradient-to-r from-[#C96B2B] to-[#3563E9]"
                />

                <motion.p
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.34 }}
                  className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-xl"
                >
                  SwiftShip unifies parcel bookings, 3D package unsealing, warehouse sorting bays,
                  barcode scanning, billing, and multi-hub telemetry inside one kinetic command
                  center.
                </motion.p>

                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.4 }}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1"
                >
                  <motion.button
                    type="button"
                    whileHover={prefersReducedMotion ? undefined : { scale: 1.04, y: -2 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                    onClick={handleOpenPortal}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#141413] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#C96B2B] transition-colors shadow-sm"
                  >
                    <Package className="h-4 w-4 text-[#DFC7A7]" />
                    <span>
                      {auth.isAuthenticated ? 'Enter Dispatch Dashboard' : 'Get Started (Sign In / Sign Up)'}
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#DFC7A7]" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={prefersReducedMotion ? undefined : { scale: 1.03, y: -2 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                    onClick={() => scrollToSection('architecture')}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-stone-300 bg-white px-6 py-3.5 text-sm font-semibold text-[#141413] hover:border-[#141413] transition-colors"
                  >
                    <span>Explore Moving Modules</span>
                  </motion.button>
                </motion.div>

                {/* Animated Count-Up Metrics Strip */}
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.46 }}
                  className="grid grid-cols-3 gap-4 pt-6 border-t border-stone-200/90 max-w-lg"
                >
                  <div>
                    <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#141413]">
                      <AnimatedNumber value={8} />
                    </p>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mt-0.5">
                      Core Modules
                    </p>
                  </div>
                  <div>
                    <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#C96B2B]">
                      <AnimatedNumber value={totalRecords} suffix="+" />
                    </p>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mt-0.5">
                      Live Records
                    </p>
                  </div>
                  <div>
                    <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#3563E9]">
                      <AnimatedNumber value={db.branches.length} />
                    </p>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mt-0.5">
                      Hubs Active
                    </p>
                  </div>
                </motion.div>
              </div>

              {/* Right Interactive 3D Mouse-Tilt & Scroll-Parallax Stage */}
              <motion.div
                style={{ y: prefersReducedMotion ? 0 : heroCardY, perspective: 1100 }}
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92, y: 24 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                onMouseMove={handleHeroMouseMove}
                onMouseLeave={handleHeroMouseLeave}
                className="lg:col-span-6 relative space-y-3.5"
              >
                {/* Top Live Corridor Telemetry Strip */}
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white/90 px-4 py-2.5 shadow-xs backdrop-blur-xs">
                  <div className="flex items-center gap-2 font-mono text-[11px] font-bold text-[#141413]">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>MUM</span>
                  </div>
                  <div className="relative flex-1 h-5 flex items-center">
                    <svg viewBox="0 0 220 24" className="w-full h-5 overflow-visible" aria-hidden="true">
                      <path
                        d="M 4 18 Q 110 2 216 18"
                        fill="none"
                        stroke="#D6D3D1"
                        strokeWidth="2"
                        strokeDasharray="4 4"
                      />
                      <motion.circle
                        r="4"
                        fill="#C96B2B"
                        animate={
                          prefersReducedMotion
                            ? { cx: 110, cy: 10 }
                            : {
                                cx: [4, 57, 110, 163, 216],
                                cy: [18, 12, 10, 12, 18],
                              }
                        }
                        transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                      />
                    </svg>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-mono text-[11px] font-bold text-[#C96B2B]">PUN</span>
                    <span className="hidden sm:inline-flex rounded-full bg-[#141413] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#DFC7A7]">
                      98.4% ON-TIME
                    </span>
                  </div>
                </div>

                {/* Floating Orbiting Telemetry Pill */}
                <motion.div
                  aria-hidden="true"
                  style={{ rotate: prefersReducedMotion ? 0 : heroRotateBadge }}
                  animate={prefersReducedMotion ? undefined : { y: [0, -7, 0] }}
                  transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="hidden sm:flex absolute top-9 -right-3 z-20 items-center gap-2 rounded-full border border-stone-200 bg-[#141413] px-3.5 py-1.5 text-[11px] font-mono font-semibold text-white shadow-lg"
                >
                  <Truck className="h-3.5 w-3.5 text-[#DFC7A7]" />
                  <span>LIVE EXPRESS</span>
                </motion.div>

                <motion.div
                  style={
                    prefersReducedMotion
                      ? undefined
                      : { rotateX: tiltX, rotateY: tiltY, transformStyle: 'preserve-3d' }
                  }
                  className="relative rounded-3xl border border-stone-200 bg-white p-5 sm:p-6 shadow-[0_24px_60px_rgba(20,20,19,0.10)]"
                >
                  {/* Top Header + Hover-Interactive Isometric Box */}
                  <div className="flex items-center justify-between gap-3 pb-4 border-b border-stone-100">
                    <div className="flex items-center gap-3">
                      <motion.div
                        onMouseEnter={() => setBoxHovered(true)}
                        onMouseLeave={() => setBoxHovered(false)}
                        animate={
                          prefersReducedMotion
                            ? undefined
                            : boxHovered
                              ? { rotateY: -18, rotateX: 12, y: -6, scale: 1.12 }
                              : { rotateY: [0, 8, -8, 0], rotateX: 0, y: [0, -4, 0], scale: 1 }
                        }
                        transition={
                          boxHovered
                            ? { type: 'spring', stiffness: 280, damping: 16 }
                            : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
                        }
                        className="cursor-pointer shrink-0"
                      >
                        <svg width="48" height="44" viewBox="0 0 74 68" fill="none" aria-hidden="true">
                          <polygon points="37,6 66,18 37,30 8,18" fill="#DFC29B" stroke="#8C643B" strokeWidth="1.6" />
                          <polygon points="8,18 37,30 37,60 8,48" fill="#C79D6E" stroke="#8C643B" strokeWidth="1.6" />
                          <polygon points="37,30 66,18 66,48 37,60" fill="#AD8255" stroke="#8C643B" strokeWidth="1.6" />
                          <polygon points="21,12 29,9 53,19 45,22" fill="#D9B786" stroke="#9E7548" strokeWidth="1" />
                        </svg>
                      </motion.div>
                      <div>
                        <p className="font-display text-sm sm:text-base font-bold text-[#141413]">
                          Live Airway Bill Lookup
                        </p>
                        <p className="text-[11px] text-stone-500">
                          Move cursor over card for 3D tilt · Track any ID
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 font-mono text-[10px] font-semibold text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                      LIVE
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
                        className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] pl-9 pr-3 py-2.5 font-mono text-xs sm:text-sm text-[#141413] focus:border-[#C96B2B] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <motion.button
                      type="submit"
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                      className="rounded-xl bg-[#C96B2B] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#B2591D] transition-colors whitespace-nowrap"
                    >
                      Track Parcel
                    </motion.button>
                  </form>

                  {/* Quick Sample Pills */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-stone-400 mr-1">
                      Samples:
                    </span>
                    {db.couriers.slice(0, 5).map((c) => {
                      const active = trackedBundle?.courier.id === c.id;
                      return (
                        <motion.button
                          key={c.id}
                          type="button"
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.92 }}
                          onClick={() => {
                            setTrackInput(c.id);
                            setSelectedCourierId(c.id);
                          }}
                          className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                            active
                              ? 'bg-[#141413] text-white'
                              : 'bg-[#FAF9F6] text-stone-600 hover:bg-stone-200/70'
                          }`}
                        >
                          {c.id}
                        </motion.button>
                      );
                    })}
                  </div>

                  {/* Animated Tracked Consignment Snapshot */}
                  {trackedBundle && (
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={trackedBundle.courier.id}
                        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
                        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                        className="mt-4 rounded-2xl border border-stone-200 bg-[#FAF9F6] p-4 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-mono text-xs font-bold text-[#C96B2B]">
                              {trackedBundle.courier.id}
                            </span>
                            <h2 className="font-display text-base sm:text-lg font-bold text-[#141413]">
                              {trackedBundle.shipment?.sourceCity || 'Mumbai'} →{' '}
                              {trackedBundle.shipment?.destinationCity || 'Pune'}
                            </h2>
                          </div>
                          <span className="rounded-full bg-white border border-stone-200 px-3 py-1 text-xs font-semibold text-[#141413]">
                            {trackedBundle.stage}
                          </span>
                        </div>

                        <div>
                          <div className="h-2 w-full rounded-full bg-stone-200 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{
                                width: `${((trackedBundle.stageIdx + 1) / TRACKING_STAGES.length) * 100}%`,
                              }}
                              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                              className="h-full rounded-full bg-[#C96B2B]"
                            />
                          </div>
                          <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-stone-500">
                            <span className="truncate pr-2">
                              {trackedBundle.tracking?.currentLocation || 'Origin Hub'}
                            </span>
                            <span className="shrink-0">
                              Stage {trackedBundle.stageIdx + 1}/{TRACKING_STAGES.length}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-stone-200/80 text-xs">
                          <div className="min-w-0">
                            <p className="font-mono text-[10px] uppercase tracking-wider text-stone-400">
                              Parties
                            </p>
                            <p className="mt-0.5 font-semibold text-[#141413] truncate">
                              {trackedBundle.sender?.name.split(' ')[0]} →{' '}
                              {trackedBundle.receiver?.name.split(' ')[0]}
                            </p>
                          </div>
                          <div>
                            <p className="font-mono text-[10px] uppercase tracking-wider text-stone-400">
                              Weight &amp; Fee
                            </p>
                            <p className="mt-0.5 font-mono font-semibold text-[#141413] tabular-nums">
                              {trackedBundle.courier.weight}kg ·{' '}
                              {trackedBundle.payment ? formatINR(trackedBundle.payment.amount) : '₹640'}
                            </p>
                          </div>
                          <div>
                            <p className="font-mono text-[10px] uppercase tracking-wider text-stone-400">
                              ETA Date
                            </p>
                            <p className="mt-0.5 font-mono font-semibold text-[#141413] tabular-nums">
                              {formatDisplayDate(
                                trackedBundle.shipment?.deliveryDate || trackedBundle.courier.bookingDate
                              )}
                            </p>
                          </div>
                        </div>

                        {/* Animated Laser Barcode Strip + Ink Stamp */}
                        <div className="flex items-center justify-between gap-3 pt-3 border-t border-dashed border-stone-300">
                          <div className="relative flex-1 max-w-[190px] rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 overflow-hidden">
                            <svg viewBox="0 0 160 18" className="h-4 w-full" aria-hidden="true">
                              <g fill="#141413">
                                <rect x="0" y="0" width="2" height="18" />
                                <rect x="4" y="0" width="1" height="18" />
                                <rect x="7" y="0" width="3" height="18" />
                                <rect x="12" y="0" width="1.5" height="18" />
                                <rect x="16" y="0" width="2.5" height="18" />
                                <rect x="21" y="0" width="1" height="18" />
                                <rect x="25" y="0" width="3" height="18" />
                                <rect x="30" y="0" width="1.5" height="18" />
                                <rect x="34" y="0" width="2.5" height="18" />
                                <rect x="39" y="0" width="1" height="18" />
                                <rect x="43" y="0" width="3" height="18" />
                                <rect x="48" y="0" width="1.5" height="18" />
                                <rect x="53" y="0" width="2" height="18" />
                                <rect x="57" y="0" width="3.5" height="18" />
                                <rect x="63" y="0" width="1" height="18" />
                                <rect x="67" y="0" width="2.5" height="18" />
                                <rect x="72" y="0" width="1.5" height="18" />
                                <rect x="76" y="0" width="3" height="18" />
                                <rect x="82" y="0" width="1" height="18" />
                                <rect x="86" y="0" width="2" height="18" />
                                <rect x="91" y="0" width="3" height="18" />
                                <rect x="96" y="0" width="1.5" height="18" />
                                <rect x="101" y="0" width="2.5" height="18" />
                                <rect x="106" y="0" width="1" height="18" />
                                <rect x="110" y="0" width="3" height="18" />
                                <rect x="116" y="0" width="1.5" height="18" />
                                <rect x="120" y="0" width="2" height="18" />
                                <rect x="125" y="0" width="3.5" height="18" />
                                <rect x="131" y="0" width="1" height="18" />
                                <rect x="135" y="0" width="2.5" height="18" />
                                <rect x="141" y="0" width="1.5" height="18" />
                                <rect x="145" y="0" width="3" height="18" />
                                <rect x="151" y="0" width="1" height="18" />
                                <rect x="155" y="0" width="3" height="18" />
                              </g>
                            </svg>
                            <motion.div
                              aria-hidden="true"
                              animate={prefersReducedMotion ? undefined : { left: ['0%', '98%', '0%'] }}
                              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                              className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-[#C96B2B] shadow-[0_0_8px_#C96B2B]"
                            />
                          </div>

                          <span className="inline-block -rotate-3 rounded border-2 border-[#C2410C]/80 bg-[#FFF7ED] px-2.5 py-0.5 font-mono text-[10px] font-extrabold tracking-widest text-[#C2410C]">
                            SCAN READY
                          </span>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  )}
                </motion.div>

                {/* Animated Mini Parcel Conveyor Belt Under Hero Card */}
                <div className="rounded-2xl border border-stone-200 bg-white/95 px-4 pt-3 pb-2.5 shadow-xs overflow-hidden">
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-stone-400 mb-1.5">
                    <span>Sorting Conveyor Live</span>
                    <span className="text-[#C96B2B] font-semibold">50–1,500 KG Fleet</span>
                  </div>
                  <div className="relative h-9 w-full overflow-hidden">
                    {[0, 1, 2].map((idx) => (
                      <motion.div
                        key={idx}
                        initial={prefersReducedMotion ? { left: `${15 + idx * 30}%` } : { left: '-14%' }}
                        animate={
                          prefersReducedMotion
                            ? undefined
                            : { left: ['-14%', '108%'] }
                        }
                        transition={
                          prefersReducedMotion
                            ? undefined
                            : {
                                duration: 9,
                                delay: -(idx * 3),
                                repeat: Infinity,
                                ease: 'linear',
                              }
                        }
                        style={prefersReducedMotion ? { left: `${15 + idx * 30}%` } : undefined}
                        className="absolute bottom-0.5 flex items-center gap-1"
                      >
                        <svg width="28" height="24" viewBox="0 0 74 68" fill="none" aria-hidden="true">
                          <polygon points="37,6 66,18 37,30 8,18" fill="#DFC29B" stroke="#8C643B" strokeWidth="2" />
                          <polygon points="8,18 37,30 37,60 8,48" fill="#C79D6E" stroke="#8C643B" strokeWidth="2" />
                          <polygon points="37,30 66,18 66,48 37,60" fill="#AD8255" stroke="#8C643B" strokeWidth="2" />
                        </svg>
                      </motion.div>
                    ))}
                  </div>
                  <div className="h-2 w-full rounded-full border border-stone-700 swiftship-conveyor-tread" />
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Continuous Kinetic Logistics Marquee */}
        <div className="border-b border-stone-800 bg-[#141413] py-3.5 text-white overflow-hidden select-none">
          <motion.div
            animate={prefersReducedMotion ? undefined : { x: ['0%', '-50%'] }}
            transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
            className="flex w-max items-center gap-8 whitespace-nowrap font-mono text-xs tracking-widest text-stone-300"
          >
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <span key={`${item}-${idx}`} className="inline-flex items-center gap-3">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C96B2B]" />
                <span>{item}</span>
              </span>
            ))}
          </motion.div>
        </div>

        {/* Staggered 3D Capabilities Grid */}
        <section id="features" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.45 }}
            className="max-w-2xl mb-10"
          >
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#C96B2B]">
              Interactive Operations Lab
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141413]">
              Engineered Beyond Static Tables
            </h2>
            <p className="mt-2 text-sm sm:text-base text-stone-600">
              Tactile 3D packaging interactions, animated sorting bays, and live reporting built for speed.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pkg-perspective">
            {SHOWCASE_HIGHLIGHTS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.article
                  key={item.title}
                  initial={
                    prefersReducedMotion
                      ? false
                      : { opacity: 0, y: 32, rotateX: 12, scale: 0.94 }
                  }
                  whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    type: 'spring',
                    stiffness: 190,
                    damping: 20,
                    delay: prefersReducedMotion ? 0 : idx * 0.09,
                  }}
                  whileHover={prefersReducedMotion ? undefined : { y: -8, rotateY: -4, scale: 1.02 }}
                  className="group relative rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_14px_rgba(20,20,19,0.04)] transition-colors hover:border-[#C96B2B]"
                >
                  <div className="flex items-center justify-between mb-5">
                    <motion.span
                      whileHover={prefersReducedMotion ? undefined : { rotate: [0, -10, 10, 0] }}
                      transition={{ duration: 0.4 }}
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-stone-200 bg-[#FAF9F6] text-[#C96B2B] group-hover:bg-[#141413] group-hover:text-white transition-colors"
                    >
                      <Icon className="h-5 w-5" />
                    </motion.span>
                    <span className="font-mono text-xs font-bold text-stone-300 group-hover:text-[#C96B2B] transition-colors">
                      {item.num}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#141413]">{item.title}</h3>
                  <p className="mt-2 text-xs sm:text-sm leading-relaxed text-stone-600">
                    {item.description}
                  </p>
                </motion.article>
              );
            })}
          </div>
        </section>

        {/* Dark Iron Industrial Showcase: Auto-Cycling Animated Corridor + 6-Stage Pipeline */}
        <section id="pipeline" className="bg-[#141413] text-white py-16 sm:py-20 border-y border-white/10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45 }}
              className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10"
            >
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#C96B2B]">
                  Live Corridor Telemetry
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
                  6-Stage Dispatch Pipeline
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setAutoPlayPipeline((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[#DFC7A7] hover:border-[#C96B2B] transition-colors"
                >
                  {autoPlayPipeline ? (
                    <>
                      <Pause className="h-3 w-3" />
                      <span>Auto Cycle On</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3" />
                      <span>Auto Cycle Paused</span>
                    </>
                  )}
                </button>

                {/* Animated LayoutId Corridor Switcher */}
                <div className="swiftship-scroll-tabs flex flex-wrap items-center gap-1.5 rounded-full border border-white/15 bg-white/5 p-1.5">
                  {CORRIDOR_PREVIEWS.map((corridor) => {
                    const active = corridor.id === activeCorridorId;
                    return (
                      <button
                        key={corridor.id}
                        type="button"
                        onClick={() => {
                          setActiveCorridorId(corridor.id);
                          setPreviewStageIdx(corridor.stageIdx);
                          setAutoPlayPipeline(false);
                        }}
                        className={`relative rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors whitespace-nowrap ${
                          active ? 'text-[#141413]' : 'text-stone-300 hover:text-white'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="landing-corridor-pill"
                            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                            className="absolute inset-0 rounded-full bg-white"
                          />
                        )}
                        <span className="relative z-10">{corridor.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>

            {/* Animated Corridor Route Bar + Traveling Truck */}
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-8 space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#DFC7A7]">
                    Active Corridor · {activeCorridor.hub}
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-bold mt-1">
                    {activeCorridor.label}
                  </h3>
                </div>
                <div className="flex items-center gap-3 font-mono text-xs">
                  <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-stone-200">
                    {activeCorridor.km}
                  </span>
                  <span className="rounded-full border border-[#C96B2B]/50 bg-[#C96B2B]/15 px-3 py-1.5 text-[#DFC7A7]">
                    ETA {activeCorridor.eta}
                  </span>
                </div>
              </div>

              {/* Animated Highway Track + Moving Truck + Pulsing Radar */}
              <div className="relative pt-8 pb-2">
                <div className="relative h-2.5 w-full rounded-full bg-white/10">
                  <motion.div
                    animate={{ width: `${stageProgressPct}%` }}
                    transition={{ type: 'spring', stiffness: 130, damping: 20 }}
                    className="h-full rounded-full bg-gradient-to-r from-[#C96B2B] via-[#E58A4A] to-[#3563E9]"
                  />
                  <motion.div
                    animate={{ left: `${stageProgressPct}%` }}
                    transition={{ type: 'spring', stiffness: 130, damping: 20 }}
                    className="absolute -top-5 -translate-x-1/2 flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#C96B2B] bg-[#141413] text-[#DFC7A7] shadow-[0_0_24px_rgba(201,107,43,0.65)]"
                  >
                    <span className="absolute inset-0 rounded-full border border-[#C96B2B] animate-ping opacity-40" />
                    <Truck className="h-4.5 w-4.5 relative z-10" />
                  </motion.div>
                </div>
              </div>

              {/* 6 Interactive Stage Nodes */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {TRACKING_STAGES.map((stageName, idx) => {
                  const completed = idx < previewStageIdx;
                  const current = idx === previewStageIdx;
                  return (
                    <motion.button
                      key={stageName}
                      type="button"
                      animate={
                        prefersReducedMotion
                          ? undefined
                          : current
                            ? { y: -4, scale: 1.03 }
                            : { y: 0, scale: 1 }
                      }
                      whileHover={prefersReducedMotion ? undefined : { y: -4 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                      onClick={() => {
                        setAutoPlayPipeline(false);
                        setPreviewStageIdx(idx);
                      }}
                      className={`rounded-2xl border p-4 text-left transition-colors ${
                        current
                          ? 'border-[#C96B2B] bg-[#C96B2B]/20 text-white shadow-[0_8px_24px_rgba(201,107,43,0.22)]'
                          : completed
                            ? 'border-white/25 bg-white/[0.06] text-stone-200'
                            : 'border-white/10 bg-white/[0.02] text-stone-400 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-[10px] font-bold text-[#DFC7A7]">
                          STAGE 0{idx + 1}
                        </span>
                        {(completed || current) && (
                          <CheckCircle2
                            className={`h-4 w-4 ${current ? 'text-[#C96B2B]' : 'text-emerald-400'}`}
                          />
                        )}
                      </div>
                      <p className="font-display text-xs sm:text-sm font-bold leading-snug">
                        {stageName}
                      </p>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 8 Core Modules: 4 Top Gliding Left-to-Right + 4 Bottom Gliding Right-to-Left */}
        <section
          id="architecture"
          ref={modulesSectionRef}
          className="relative py-16 sm:py-24 overflow-hidden"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mb-10">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.45 }}
              className="flex flex-col md:flex-row md:items-end justify-between gap-4"
            >
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#3563E9]">
                  Kinetic System Architecture
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141413]">
                  8 Core Logistics Modules
                </h2>
                <p className="mt-1.5 text-sm text-stone-600">
                  Dual-conveyor motion stream — hover any row to pause and inspect.
                </p>
              </div>
              <span className="inline-flex items-center gap-2 self-start md:self-auto rounded-full border border-stone-200 bg-white px-4 py-1.5 font-mono text-xs font-semibold text-stone-700 shadow-xs">
                <Layers className="h-3.5 w-3.5 text-[#C96B2B]" />
                <span>4 Top (L → R) · 4 Bottom (R → L)</span>
              </span>
            </motion.div>
          </div>

          <div className="space-y-6">
            {/* Row 1: 4 Modules Gliding LEFT -> RIGHT */}
            <motion.div
              style={{ x: prefersReducedMotion ? 0 : topScrollNudge }}
              onMouseEnter={() => setTopPaused(true)}
              onMouseLeave={() => setTopPaused(false)}
              className="w-full overflow-hidden py-2"
            >
              <motion.div
                animate={
                  prefersReducedMotion || topPaused
                    ? undefined
                    : { x: ['-50%', '0%'] }
                }
                transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
                className="flex w-max items-stretch"
              >
                {topLoopItems.map((mod, idx) => (
                  <ModuleCard key={`top-${mod.code}-${idx}`} mod={mod} direction="ltr" />
                ))}
              </motion.div>
            </motion.div>

            {/* Row 2: 4 Modules Gliding RIGHT -> LEFT */}
            <motion.div
              style={{ x: prefersReducedMotion ? 0 : bottomScrollNudge }}
              onMouseEnter={() => setBottomPaused(true)}
              onMouseLeave={() => setBottomPaused(false)}
              className="w-full overflow-hidden py-2"
            >
              <motion.div
                animate={
                  prefersReducedMotion || bottomPaused
                    ? undefined
                    : { x: ['0%', '-50%'] }
                }
                transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
                className="flex w-max items-stretch"
              >
                {bottomLoopItems.map((mod, idx) => (
                  <ModuleCard key={`bottom-${mod.code}-${idx}`} mod={mod} direction="rtl" />
                ))}
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* Tech Stack & Closing CTA */}
        <section id="tech-stack" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 28, scale: 0.98 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden rounded-3xl bg-[#141413] text-white p-6 sm:p-10 lg:p-12 shadow-2xl border border-white/10"
          >
            {/* Subtle Animated Radial Highlight */}
            <motion.div
              aria-hidden="true"
              animate={prefersReducedMotion ? undefined : { opacity: [0.35, 0.65, 0.35] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#C96B2B]/25 blur-3xl"
            />

            <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 font-mono text-[11px] uppercase tracking-wider text-[#DFC7A7]">
                  <Layers className="h-3.5 w-3.5" />
                  <span>Built for Submission &amp; Scale</span>
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
                  Ready to Unseal SwiftShip?
                </h2>
                <p className="text-sm sm:text-base text-stone-300 max-w-xl leading-relaxed">
                  Enter our interactive 3D cardboard login &amp; sign-up experience to access the
                  full Courier Management System, live tracking, and analytics.
                </p>

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <motion.button
                    type="button"
                    whileHover={prefersReducedMotion ? undefined : { scale: 1.04, y: -2 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                    onClick={handleOpenPortal}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#C96B2B] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#B2591D] transition-colors shadow-lg"
                  >
                    <span>{auth.isAuthenticated ? 'Open Dashboard' : 'Open Login / Sign Up'}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </motion.button>
                </div>
              </div>

              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                {TECH_STACK.map((tech, idx) => (
                  <motion.div
                    key={tech.name}
                    initial={prefersReducedMotion ? false : { opacity: 0, x: 24 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.4, delay: prefersReducedMotion ? 0 : idx * 0.08 }}
                    whileHover={prefersReducedMotion ? undefined : { x: 4 }}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5 transition-colors hover:border-[#C96B2B]/50"
                  >
                    <p className="font-display text-sm font-bold text-white">{tech.name}</p>
                    <p className="text-xs text-stone-400 mt-0.5">{tech.detail}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        </section>

        {/* Footer */}
        <footer className="border-t border-stone-200 bg-white py-6">
          <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-xs text-stone-500">
            <div className="flex items-center gap-3">
              <span className="font-display font-bold text-[#141413]">SwiftShip</span>
              <span>·</span>
              <span>Courier Management System</span>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="hover:text-[#141413] transition-colors"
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
    </MotionConfig>
  );
};
