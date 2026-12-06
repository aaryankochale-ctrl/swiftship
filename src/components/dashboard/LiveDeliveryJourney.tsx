import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Calendar, MapPin, Navigation, Package, Truck, UserCheck, X } from 'lucide-react';
import { DatabaseState } from '../../types/courier';
import { formatDisplayDate } from '../../utils/formatters';
import { StatusText } from '../ui/StatusText';

interface RoutePreset {
  id: 'mumbai-pune' | 'pune-nashik' | 'thane-panvel';
  label: string;
  sourceCity: string;
  destinationCity: string;
  waypoint: string;
  distanceKm: number;
  etaText: string;
  fallbackCourierId: string;
  fallbackCurrentLocation: string;
  fallbackStatus: string;
  fallbackDate: string;
  p0: { x: number; y: number };
  p1: { x: number; y: number };
  p2: { x: number; y: number };
}

const ROUTE_PRESETS: RoutePreset[] = [
  {
    id: 'mumbai-pune',
    label: 'Mumbai to Pune',
    sourceCity: 'Mumbai',
    destinationCity: 'Pune',
    waypoint: 'Lonavala Express Plaza',
    distanceKm: 148,
    etaText: '2h 45m',
    fallbackCourierId: 'SWF-8001',
    fallbackCurrentLocation: 'Khandala Ghat Expressway Checkpoint',
    fallbackStatus: 'In Transit',
    fallbackDate: '2026-12-06',
    p0: { x: 105, y: 158 },
    p1: { x: 350, y: 42 },
    p2: { x: 615, y: 132 },
  },
  {
    id: 'pune-nashik',
    label: 'Pune to Nashik',
    sourceCity: 'Pune',
    destinationCity: 'Nashik',
    waypoint: 'Sangamner Logistics Relay',
    distanceKm: 211,
    etaText: '4h 10m',
    fallbackCourierId: 'SWF-8006',
    fallbackCurrentLocation: 'Chakan MIDC Highway Corridor',
    fallbackStatus: 'Out for Delivery',
    fallbackDate: '2026-12-07',
    p0: { x: 115, y: 168 },
    p1: { x: 375, y: 64 },
    p2: { x: 605, y: 74 },
  },
  {
    id: 'thane-panvel',
    label: 'Thane to Panvel',
    sourceCity: 'Thane',
    destinationCity: 'Panvel',
    waypoint: 'Vashi Freight Terminal',
    distanceKm: 42,
    etaText: '55m',
    fallbackCourierId: 'SWF-8009',
    fallbackCurrentLocation: 'Kalamboli Sion–Panvel Express Link',
    fallbackStatus: 'In Transit',
    fallbackDate: '2026-12-06',
    p0: { x: 120, y: 92 },
    p1: { x: 360, y: 185 },
    p2: { x: 605, y: 124 },
  },
];

function evalQuadBezier(
  t: number,
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number }
) {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
  };
}

interface LiveDeliveryJourneyProps {
  db: DatabaseState;
}

export const LiveDeliveryJourney: React.FC<LiveDeliveryJourneyProps> = ({ db }) => {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const [selectedRouteId, setSelectedRouteId] = useState<RoutePreset['id']>('mumbai-pune');
  const [manifestOpen, setManifestOpen] = useState(false);
  const [progress, setProgress] = useState(0.45);
  const [truckHovered, setTruckHovered] = useState(false);

  const activeRoute = useMemo(
    () => ROUTE_PRESETS.find((r) => r.id === selectedRouteId) || ROUTE_PRESETS[0],
    [selectedRouteId]
  );

  // Resolve live courier/shipment/tracking record matching this corridor if available
  const routeShipmentInfo = useMemo(() => {
    const matchedShipment = db.shipments.find(
      (s) =>
        s.sourceCity.toLowerCase() === activeRoute.sourceCity.toLowerCase() &&
        s.destinationCity.toLowerCase() === activeRoute.destinationCity.toLowerCase()
    );
    const courierId = matchedShipment?.courierId || activeRoute.fallbackCourierId;
    const tracking = db.tracking.find((t) => t.courierId === courierId);
    const delivery = db.deliveries.find((d) => d.courierId === courierId);
    const staff = delivery
      ? db.deliveryStaff.find((st) => st.id === delivery.staffId)
      : db.deliveryStaff[0];

    return {
      courierId,
      sourceCity: matchedShipment?.sourceCity || activeRoute.sourceCity,
      destinationCity: matchedShipment?.destinationCity || activeRoute.destinationCity,
      currentLocation:
        tracking?.status === 'Delivered'
          ? activeRoute.fallbackCurrentLocation
          : tracking?.currentLocation || activeRoute.fallbackCurrentLocation,
      status:
        tracking?.status === 'Delivered'
          ? activeRoute.fallbackStatus
          : tracking?.status || activeRoute.fallbackStatus,
      expectedDate:
        delivery?.deliveryDate || matchedShipment?.deliveryDate || activeRoute.fallbackDate,
      staffName: staff?.name || 'Mahesh Pawar',
      staffPhone: staff?.phone || '+91 98207 11840',
    };
  }, [activeRoute, db.deliveries, db.deliveryStaff, db.shipments, db.tracking]);

  // Smooth continuous truck journey along selected corridor (pauses when manifest is open)
  useEffect(() => {
    if (prefersReducedMotion || manifestOpen) return;

    let rafId = 0;
    let lastTime = performance.now();
    const speed = 0.085; // ~11.8 seconds full route traverse

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      setProgress((prev) => {
        const next = prev + dt * speed;
        return next > 0.92 ? 0.08 : next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [manifestOpen, prefersReducedMotion]);

  // Reset journey progress smoothly when switching routes
  const handleSelectRoute = (id: RoutePreset['id']) => {
    setSelectedRouteId(id);
    setProgress(0.18);
  };

  const truckPoint = useMemo(
    () => evalQuadBezier(progress, activeRoute.p0, activeRoute.p1, activeRoute.p2),
    [activeRoute, progress]
  );

  const svgPath = `M ${activeRoute.p0.x} ${activeRoute.p0.y} Q ${activeRoute.p1.x} ${activeRoute.p1.y} ${activeRoute.p2.x} ${activeRoute.p2.y}`;

  return (
    <section
      aria-label="Live delivery journey"
      className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,25,23,0.03)]"
    >
      {/* Header + Route Selector Tabs */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-base sm:text-lg font-bold text-[#1C1917] dark:text-white">
              Live Delivery Journey
            </h3>
            <span className="rounded-full border border-stone-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800 px-2.5 py-0.5 font-mono text-[11px] font-medium text-stone-600 dark:text-slate-300">
              {activeRoute.distanceKm} km · {activeRoute.etaText}
            </span>
          </div>
          <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
            Select a Maharashtra freight corridor and click the delivery truck to inspect its live manifest.
          </p>
        </div>

        <div className="swiftship-scroll-tabs flex flex-wrap gap-1.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800/80 p-1">
          {ROUTE_PRESETS.map((route) => {
            const active = route.id === selectedRouteId;
            return (
              <button
                key={route.id}
                type="button"
                onClick={() => handleSelectRoute(route.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1C1917] text-white dark:bg-[#C96B2B]'
                    : 'text-stone-600 dark:text-slate-300 hover:text-[#1C1917] dark:hover:text-white'
                }`}
              >
                {route.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Clean Map-Style Canvas + Clickable Traveling Truck */}
      <div className="relative overflow-hidden rounded-xl border border-stone-200 dark:border-slate-700 bg-[#F7F5F0] dark:bg-slate-800/60">
        {/* Subtle Topographic Map Grid Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60 dark:opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(120,113,108,0.11) 1px, transparent 1px), linear-gradient(to bottom, rgba(120,113,108,0.11) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />

        {/* Map Scale & Legend Tag */}
        <div className="pointer-events-none absolute left-3.5 top-3 z-10 flex items-center gap-2 rounded-md border border-stone-200/90 dark:border-slate-700 bg-white/95 dark:bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-stone-600 dark:text-slate-300 shadow-xs">
          <Navigation className="h-3 w-3 text-[#C96B2B]" />
          <span>{routeShipmentInfo.courierId}</span>
          <span className="text-stone-300 dark:text-slate-600">|</span>
          <span>Click truck for details</span>
        </div>

        {/* Route SVG Map */}
        <div className="relative h-[230px] sm:h-[260px] w-full">
          <svg
            viewBox="0 0 720 230"
            preserveAspectRatio="none"
            className="h-full w-full"
            role="img"
            aria-label={`Route map from ${activeRoute.sourceCity} to ${activeRoute.destinationCity}`}
          >
            {/* Subtle secondary regional roads */}
            <path
              d="M 40 205 Q 240 160 440 200 T 700 185"
              fill="none"
              stroke="rgba(168, 162, 158, 0.35)"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />
            <path
              d="M 35 45 Q 230 95 430 35 T 690 52"
              fill="none"
              stroke="rgba(168, 162, 158, 0.3)"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />

            {/* Main Route Road Track */}
            <path
              d={svgPath}
              fill="none"
              stroke="#D6D3D1"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d={svgPath}
              fill="none"
              stroke="#C96B2B"
              strokeWidth="2.5"
              strokeDasharray="7 7"
              strokeLinecap="round"
            />

            {/* Intermediate Waypoint Marker */}
            <circle
              cx={activeRoute.p1.x}
              cy={(activeRoute.p0.y + 2 * activeRoute.p1.y + activeRoute.p2.y) / 4}
              r="4"
              fill="#FAF9F6"
              stroke="#78716C"
              strokeWidth="1.8"
            />

            {/* Source City Marker */}
            <g transform={`translate(${activeRoute.p0.x}, ${activeRoute.p0.y})`}>
              <circle r="7.5" fill="#1C1917" stroke="#FFFFFF" strokeWidth="2" />
              <circle r="2.5" fill="#C96B2B" />
            </g>

            {/* Destination City Marker */}
            <g transform={`translate(${activeRoute.p2.x}, ${activeRoute.p2.y})`}>
              <circle r="7.5" fill="#C96B2B" stroke="#FFFFFF" strokeWidth="2" />
              <circle r="2.5" fill="#FFFFFF" />
            </g>
          </svg>

          {/* Source City Pill Label */}
          <div
            style={{
              left: `${(activeRoute.p0.x / 720) * 100}%`,
              top: `${(activeRoute.p0.y / 230) * 100}%`,
            }}
            className="pointer-events-none absolute -translate-x-1/2 translate-y-3 rounded-md border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-[#1C1917] dark:text-white shadow-xs whitespace-nowrap"
          >
            {activeRoute.sourceCity}
          </div>

          {/* Waypoint Pill Label */}
          <div
            style={{
              left: `${(activeRoute.p1.x / 720) * 100}%`,
              top: `${((activeRoute.p0.y + 2 * activeRoute.p1.y + activeRoute.p2.y) / 4 / 230) * 100}%`,
            }}
            className="pointer-events-none hidden sm:block absolute -translate-x-1/2 translate-y-2.5 rounded border border-stone-200/80 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 px-2 py-0.5 text-[10px] font-medium text-stone-500 dark:text-slate-400 whitespace-nowrap"
          >
            {activeRoute.waypoint}
          </div>

          {/* Destination City Pill Label */}
          <div
            style={{
              left: `${(activeRoute.p2.x / 720) * 100}%`,
              top: `${(activeRoute.p2.y / 230) * 100}%`,
            }}
            className="pointer-events-none absolute -translate-x-1/2 translate-y-3 rounded-md border border-[#C96B2B]/40 bg-white dark:bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-[#C96B2B] shadow-xs whitespace-nowrap"
          >
            {activeRoute.destinationCity}
          </div>

          {/* Clickable Realistic Delivery Truck Moving Along Route */}
          <button
            type="button"
            onClick={() => setManifestOpen((prev) => !prev)}
            onMouseEnter={() => setTruckHovered(true)}
            onMouseLeave={() => setTruckHovered(false)}
            onFocus={() => setTruckHovered(true)}
            onBlur={() => setTruckHovered(false)}
            aria-label={`Inspect delivery truck ${routeShipmentInfo.courierId}`}
            aria-expanded={manifestOpen}
            style={{
              left: `${(truckPoint.x / 720) * 100}%`,
              top: `${(truckPoint.y / 230) * 100}%`,
            }}
            className="group absolute z-20 -translate-x-1/2 -translate-y-[78%] cursor-pointer rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C96B2B]"
          >
            {/* Hover Tooltip */}
            <span
              className={`pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-[#1C1917] px-2 py-0.5 text-[10px] font-medium text-white shadow-xs transition-opacity duration-150 ${
                truckHovered || manifestOpen ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {manifestOpen ? 'Hide Manifest' : 'Click Truck for Details'}
            </span>

            <svg
              width="74"
              height="36"
              viewBox="0 0 136 58"
              fill="none"
              className="block drop-shadow-[0_4px_6px_rgba(28,25,23,0.16)] transition-transform duration-150 group-hover:scale-105"
            >
              <ellipse cx="68" cy="56" rx="50" ry="2.2" fill="rgba(28,25,23,0.16)" />
              <rect
                x="10"
                y="10"
                width="74"
                height="33"
                rx="2.5"
                fill="#FFFFFF"
                stroke="#1C1917"
                strokeWidth="1.6"
              />
              <rect x="16" y="29" width="60" height="3" rx="1.5" fill="#C96B2B" />
              <text
                x="16"
                y="23"
                fill="#1C1917"
                fontSize="8.2"
                fontWeight="700"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                SWIFTSHIP
              </text>
              <rect x="14" y="43" width="108" height="3.2" rx="1" fill="#1C1917" />
              <path
                d="M84 18 H106 C109 18 111.5 19.6 113 22.2 L121.5 32.5 C123 34.2 123.5 36.2 123.5 38.5 V44.5 H84 V18 Z"
                fill="#FFFFFF"
                stroke="#1C1917"
                strokeWidth="1.6"
              />
              <path
                d="M90 21.5 H104.5 C106.5 21.5 108 22.6 109.2 24.4 L115 32 H90 V21.5 Z"
                fill="#E7E5E4"
                stroke="#44403C"
                strokeWidth="1.1"
              />
              <rect x="117" y="37" width="3" height="2.4" rx="0.6" fill="#C96B2B" />

              <g transform="translate(34, 47)">
                <circle r="8.2" fill="#1C1917" />
                <circle r="4.4" fill="#E7E5E4" />
                <g
                  className={
                    manifestOpen || prefersReducedMotion ? '' : 'swiftship-wheel-spin'
                  }
                >
                  <line x1="-3.4" y1="0" x2="3.4" y2="0" stroke="#44403C" strokeWidth="1.2" />
                  <line x1="0" y1="-3.4" x2="0" y2="3.4" stroke="#44403C" strokeWidth="1.2" />
                </g>
              </g>
              <g transform="translate(104, 47)">
                <circle r="8.2" fill="#1C1917" />
                <circle r="4.4" fill="#E7E5E4" />
                <g
                  className={
                    manifestOpen || prefersReducedMotion ? '' : 'swiftship-wheel-spin'
                  }
                >
                  <line x1="-3.4" y1="0" x2="3.4" y2="0" stroke="#44403C" strokeWidth="1.2" />
                  <line x1="0" y1="-3.4" x2="0" y2="3.4" stroke="#44403C" strokeWidth="1.2" />
                </g>
              </g>
            </svg>
          </button>
        </div>

        {/* Interactive Manifest Card shown when clicking the Truck */}
        <AnimatePresence>
          {manifestOpen && (
            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="m-3 mt-0 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-[0_12px_30px_rgba(28,25,23,0.09)]"
            >
              <div className="flex items-start justify-between gap-3 border-b border-stone-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FAF9F6] dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-[#C96B2B]">
                    <Truck className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="font-mono text-xs font-bold text-[#1C1917] dark:text-white">
                      {routeShipmentInfo.courierId}
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-slate-400">
                      Active Corridor Dispatch Manifest
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/tracking?courier=${encodeURIComponent(routeShipmentInfo.courierId)}`)
                    }
                    className="rounded-lg bg-[#1C1917] dark:bg-[#C96B2B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 transition-colors"
                  >
                    Track Shipment
                  </button>
                  <button
                    type="button"
                    onClick={() => setManifestOpen(false)}
                    aria-label="Close truck manifest"
                    className="rounded-lg border border-stone-200 dark:border-slate-700 p-1.5 text-stone-500 hover:text-[#1C1917] dark:hover:text-white transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                <div>
                  <span className="block text-[11px] text-stone-400">Courier &amp; Route</span>
                  <span className="mt-0.5 block font-mono font-semibold text-[#1C1917] dark:text-white">
                    {routeShipmentInfo.courierId}
                  </span>
                  <span className="text-[11px] text-stone-500">
                    {routeShipmentInfo.sourceCity} → {routeShipmentInfo.destinationCity}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-stone-400">Assigned Delivery Staff</span>
                  <span className="mt-0.5 flex items-center gap-1 font-semibold text-[#1C1917] dark:text-slate-100">
                    <UserCheck className="h-3 w-3 shrink-0 text-[#C96B2B]" />
                    <span className="truncate">{routeShipmentInfo.staffName}</span>
                  </span>
                  <span className="font-mono text-[10px] text-stone-400">
                    {routeShipmentInfo.staffPhone}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-stone-400">Source → Destination</span>
                  <span className="mt-0.5 block font-semibold text-[#1C1917] dark:text-slate-100">
                    {routeShipmentInfo.sourceCity} to {routeShipmentInfo.destinationCity}
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-1 lg:col-span-1">
                  <span className="block text-[11px] text-stone-400">Current Location</span>
                  <span className="mt-0.5 flex items-center gap-1 font-medium text-[#1C1917] dark:text-slate-200">
                    <MapPin className="h-3 w-3 shrink-0 text-[#C96B2B]" />
                    <span className="truncate">{routeShipmentInfo.currentLocation}</span>
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-stone-400">Delivery Status</span>
                  <span className="mt-0.5 block">
                    <StatusText status={routeShipmentInfo.status} />
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-stone-400">Expected Delivery</span>
                  <span className="mt-0.5 flex items-center gap-1 font-medium text-[#1C1917] dark:text-slate-200 tabular-nums">
                    <Calendar className="h-3 w-3 shrink-0 text-stone-400" />
                    {formatDisplayDate(routeShipmentInfo.expectedDate)}
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom quick hint row */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <Package className="h-3.5 w-3.5 text-[#C96B2B]" />
          Active Courier: <strong className="font-mono text-[#1C1917] dark:text-slate-200">{routeShipmentInfo.courierId}</strong>
        </span>
        <button
          type="button"
          onClick={() => setManifestOpen((prev) => !prev)}
          className="font-semibold text-[#C96B2B] hover:underline"
        >
          {manifestOpen ? 'Resume Live Journey' : 'Inspect Truck Manifest'}
        </button>
      </div>
    </section>
  );
};
