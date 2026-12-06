import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  Calendar,
  Package,
  User,
  CheckCircle2,
  Circle,
  ArrowRight,
  Truck,
  ShieldCheck,
  Navigation,
  Table2,
  FastForward,
  ScanLine,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { TRACKING_STAGES, TrackingStage } from '../types/courier';
import { formatDisplayDate, formatINR } from '../utils/formatters';
import { StatusText } from '../components/ui/StatusText';
import { EntityManager } from '../components/crud/EntityManager';
import { DeliveryStamp } from '../components/dashboard/DeliveryStamp';
import { BarcodeScannerModal } from '../components/courier/BarcodeScannerModal';
import { TRACKING_CONFIG } from './tableConfigs';

export const TrackingPage: React.FC = () => {
  const { db, updateRecord, addToast } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const prefersReducedMotion = useReducedMotion();

  const [viewMode, setViewMode] = useState<'tracker' | 'table'>('tracker');
  const [scannerOpen, setScannerOpen] = useState(false);
  const initialQuery = searchParams.get('courier') || db.couriers[4]?.id || db.couriers[0]?.id || 'SWF-8005';
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [activeCourierId, setActiveCourierId] = useState(initialQuery);

  useEffect(() => {
    const paramCourier = searchParams.get('courier');
    if (paramCourier) {
      setQueryInput(paramCourier);
      setActiveCourierId(paramCourier);
      setViewMode('tracker');
    }
  }, [searchParams]);

  const shipmentBundle = useMemo(() => {
    const target = activeCourierId.trim().toUpperCase();
    const courier = db.couriers.find((c) => c.id.toUpperCase() === target);
    if (!courier) return null;

    const sender = db.customers.find((c) => c.id === courier.senderId);
    const receiver = db.customers.find((c) => c.id === courier.receiverId);
    const shipment = db.shipments.find((s) => s.courierId === courier.id);
    const tracking = db.tracking.find((t) => t.courierId === courier.id);
    const delivery = db.deliveries.find((d) => d.courierId === courier.id);
    const staff = delivery ? db.deliveryStaff.find((s) => s.id === delivery.staffId) : undefined;
    const route = db.routes.find((r) => r.courierId === courier.id);
    const insurance = db.insurance.find((i) => i.courierId === courier.id);

    const currentStage: TrackingStage = tracking?.status || 'Booking Confirmed';
    const stageIndex = TRACKING_STAGES.indexOf(currentStage);

    return {
      courier,
      sender,
      receiver,
      shipment,
      tracking,
      delivery,
      staff,
      route,
      insurance,
      currentStage,
      stageIndex: stageIndex >= 0 ? stageIndex : 0,
    };
  }, [activeCourierId, db]);

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = queryInput.trim().toUpperCase();
    if (!cleaned) return;
    setActiveCourierId(cleaned);
    setSearchParams({ courier: cleaned });
  };

  const selectQuickCourier = (id: string) => {
    setQueryInput(id);
    setActiveCourierId(id);
    setSearchParams({ courier: id });
  };

  const handleAdvanceStage = () => {
    if (!shipmentBundle || !shipmentBundle.tracking) {
      addToast('No Tracking Record', 'Add a tracking entry for this courier first.', 'info');
      return;
    }
    const nextIdx = shipmentBundle.stageIndex + 1;
    if (nextIdx >= TRACKING_STAGES.length) return;

    const nextStage = TRACKING_STAGES[nextIdx];
    const destCity = shipmentBundle.shipment?.destinationCity || 'Destination City';
    const srcCity = shipmentBundle.shipment?.sourceCity || 'Origin City';

    const locationMap: Record<TrackingStage, string> = {
      'Booking Confirmed': `${srcCity} Dispatch Hub`,
      'Picked Up': `${srcCity} Pickup Facility`,
      'In Transit': `Express Highway Transit Hub (${srcCity} → ${destCity})`,
      'Arrived at Destination': `${destCity} Regional Sorting Center`,
      'Out for Delivery': `${destCity} Last-Mile Delivery Van`,
      Delivered: shipmentBundle.receiver?.address || `${destCity} Consignee Address`,
    };

    const now = new Date();
    const timeStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    updateRecord(
      'tracking',
      shipmentBundle.tracking.id,
      {
        ...shipmentBundle.tracking,
        status: nextStage,
        currentLocation: locationMap[nextStage],
        updateTime: timeStr,
      },
      `Advanced ${shipmentBundle.courier.id} to ${nextStage}`
    );

    if (shipmentBundle.delivery && (nextStage === 'Out for Delivery' || nextStage === 'Delivered')) {
      updateRecord(
        'deliveries',
        shipmentBundle.delivery.id,
        {
          ...shipmentBundle.delivery,
          deliveryStatus: nextStage === 'Delivered' ? 'Delivered' : 'Out for Delivery',
        },
        `Synced delivery ${shipmentBundle.delivery.id} to ${nextStage}`
      );
    }
  };

  const stageDescriptions = useMemo(() => {
    const src = shipmentBundle?.shipment?.sourceCity || 'Origin Hub';
    const dst = shipmentBundle?.shipment?.destinationCity || 'Destination Hub';
    return {
      'Booking Confirmed': `Consignment logged and airway bill generated at ${src}.`,
      'Picked Up': `Package collected from sender and scanned into origin dispatch bay.`,
      'In Transit': `Line-haul freight vehicle en route along ${src}–${dst} corridor.`,
      'Arrived at Destination': `Received at ${dst} distribution hub and cleared sorting.`,
      'Out for Delivery': `Assigned to local delivery executive for doorstep handover.`,
      Delivered: `Consignment signed and delivered to recipient at ${dst}.`,
    };
  }, [shipmentBundle]);

  return (
    <div className="space-y-6">
      {/* Header + View Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#1C1917] dark:text-white">
            Courier Tracking
          </h2>
          <p className="text-sm text-stone-500 dark:text-slate-400 mt-0.5">
            Track live consignment milestones by Courier ID, scan barcodes, or manage checkpoint records.
          </p>
        </div>

        <div className="swiftship-scroll-tabs inline-flex items-center gap-1 rounded-lg bg-stone-200/70 dark:bg-slate-800 p-1 self-stretch sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('tracker')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              viewMode === 'tracker'
                ? 'bg-white dark:bg-slate-900 text-[#1C1917] dark:text-white shadow-sm'
                : 'text-stone-600 dark:text-slate-400 hover:text-[#1C1917] dark:hover:text-white'
            }`}
          >
            <Navigation className="h-3.5 w-3.5" />
            Live Tracker
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              viewMode === 'table'
                ? 'bg-white dark:bg-slate-900 text-[#1C1917] dark:text-white shadow-sm'
                : 'text-stone-600 dark:text-slate-400 hover:text-[#1C1917] dark:hover:text-white'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            Tracking Records ({db.tracking.length})
          </button>
        </div>
      </div>

      {viewMode === 'table' ? (
        <EntityManager config={TRACKING_CONFIG} embedded />
      ) : (
        <>
          {/* Search Bar Card */}
          <div className="rounded-xl border border-stone-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
            <form onSubmit={handleTrackSubmit} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                <input
                  type="text"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder="Enter Courier ID (e.g., SWF-8005, SWF-8008, SWF-8010)"
                  className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800/70 pl-10 pr-4 py-2.5 font-mono text-sm text-[#1C1917] dark:text-slate-100 placeholder:font-sans placeholder:text-stone-400 focus:border-[#C96B2B] focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#C96B2B]/15"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1C1917] dark:bg-[#C96B2B] px-6 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 transition-colors shadow-xs whitespace-nowrap shrink-0"
              >
                Track Package
              </button>
              <button
                type="button"
                onClick={() => setScannerOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-[#1C1917] dark:text-slate-100 hover:border-[#C96B2B] hover:text-[#C96B2B] transition-colors whitespace-nowrap shrink-0"
              >
                <ScanLine className="h-4 w-4 text-[#C96B2B]" />
                Scan Barcode
              </button>
            </form>

            {/* Quick Sample Courier Switcher */}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-stone-500 dark:text-slate-400 font-medium mr-1">
                Quick lookup:
              </span>
              {db.couriers.slice(0, 8).map((c) => {
                const isSelected = c.id.toUpperCase() === activeCourierId.toUpperCase();
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => selectQuickCourier(c.id)}
                    className={`rounded-md px-2.5 py-1 font-mono font-medium transition-colors ${
                      isSelected
                        ? 'bg-[#1C1917] dark:bg-[#C96B2B] text-white'
                        : 'bg-[#FAF9F6] dark:bg-slate-800 text-stone-600 dark:text-slate-300 hover:bg-stone-200/70 dark:hover:bg-slate-700'
                    }`}
                  >
                    {c.id}
                  </button>
                );
              })}
            </div>
          </div>

          {!shipmentBundle ? (
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-16 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#F5F7FB] dark:bg-slate-800 text-slate-400">
                <Package className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-[#101B35] dark:text-white">
                Courier ID &ldquo;{activeCourierId}&rdquo; not found
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Verify the consignment ID or select one of the active courier codes listed above.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Shipment Summary, Route & Sender/Receiver */}
              <div className="lg:col-span-7 space-y-6">
                {/* Active Consignment Overview Card */}
                <div className="rounded-xl border border-stone-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                  <div className="bg-[#1C1917] px-6 py-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-stone-300">Consignment Airway Bill</p>
                      <div className="mt-1 flex items-center gap-3">
                        <span className="font-mono text-2xl font-bold tracking-tight">
                          {shipmentBundle.courier.id}
                        </span>
                        {shipmentBundle.tracking && (
                          <span className="font-mono text-xs text-[#DFC7A7]">
                            {shipmentBundle.tracking.id}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 sm:text-right">
                      {shipmentBundle.currentStage === 'Delivered' ? (
                        <DeliveryStamp label="DELIVERED" size="lg" />
                      ) : (
                        <div>
                          <p className="text-xs text-stone-300">Current Stage</p>
                          <p className="mt-1 text-sm font-semibold text-[#DFC7A7]">
                            {shipmentBundle.currentStage}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Animated Route Line + Moving Parcel/Truck Marker */}
                  <div className="px-4 sm:px-6 py-6 bg-[#FAF9F6] dark:bg-slate-800/40 border-b border-stone-200/80 dark:border-slate-800">
                    <div className="swiftship-route-cities flex items-center justify-between gap-4">
                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-stone-500 dark:text-slate-400">
                          Origin
                        </p>
                        <p className="swiftship-route-city-name font-display text-lg font-bold text-[#1C1917] dark:text-white mt-0.5">
                          {shipmentBundle.shipment?.sourceCity || 'Mumbai'}
                        </p>
                      </div>

                      <div className="flex-1 px-2 sm:px-6">
                        <div className="relative h-2 rounded-full bg-stone-200 dark:bg-slate-700">
                          <motion.div
                            initial={false}
                            animate={{
                              width: `${(shipmentBundle.stageIndex / (TRACKING_STAGES.length - 1)) * 100}%`,
                            }}
                            transition={{
                              duration: prefersReducedMotion ? 0 : 0.5,
                              ease: 'easeOut',
                            }}
                            className="h-full rounded-full bg-[#C96B2B]"
                          />
                          <motion.div
                            initial={false}
                            animate={{
                              left: `${(shipmentBundle.stageIndex / (TRACKING_STAGES.length - 1)) * 100}%`,
                            }}
                            transition={{
                              type: prefersReducedMotion ? 'tween' : 'spring',
                              stiffness: 180,
                              damping: 22,
                            }}
                            className="absolute -top-3.5 -translate-x-1/2 flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#C96B2B] bg-white dark:bg-slate-900 text-[#C96B2B] shadow-sm"
                          >
                            <Truck className="h-4 w-4" />
                          </motion.div>
                        </div>
                        <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] font-mono text-stone-500 dark:text-slate-400">
                          <span>
                            {shipmentBundle.route ? `${shipmentBundle.route.distance} km corridor` : 'Express Route'}
                          </span>
                          <ArrowRight className="h-3 w-3" />
                          <span>
                            {Math.round((shipmentBundle.stageIndex / (TRACKING_STAGES.length - 1)) * 100)}% complete
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-[11px] uppercase tracking-wider text-stone-500 dark:text-slate-400">
                          Destination
                        </p>
                        <p className="swiftship-route-city-name font-display text-lg font-bold text-[#1C1917] dark:text-white mt-0.5">
                          {shipmentBundle.shipment?.destinationCity || 'Pune'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Key Metadata Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800 text-sm">
                    <div className="p-4">
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#3563E9]" />
                        Current Location
                      </p>
                      <p className="mt-1.5 font-semibold text-xs text-[#101B35] dark:text-slate-100 leading-snug">
                        {shipmentBundle.tracking?.currentLocation || 'Origin Hub'}
                      </p>
                    </div>
                    <div className="p-4">
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#3563E9]" />
                        Est. Delivery
                      </p>
                      <p className="mt-1.5 font-mono font-semibold text-xs text-[#101B35] dark:text-slate-100 tabular-nums">
                        {formatDisplayDate(shipmentBundle.shipment?.deliveryDate || '')}
                      </p>
                    </div>
                    <div className="p-4">
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Package className="h-3.5 w-3.5 text-[#3563E9]" />
                        Weight
                      </p>
                      <p className="mt-1.5 font-mono font-semibold text-xs text-[#101B35] dark:text-slate-100 tabular-nums">
                        {shipmentBundle.courier.weight} kg
                      </p>
                    </div>
                    <div className="p-4">
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#3563E9]" />
                        Delivery Status
                      </p>
                      <div className="mt-1.5">
                        <StatusText status={shipmentBundle.delivery?.deliveryStatus || shipmentBundle.currentStage} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sender & Receiver Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-3">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#101B35] dark:text-slate-200">
                        <User className="h-3.5 w-3.5 text-[#3563E9]" />
                        Sender Information
                      </span>
                      <span className="font-mono">{shipmentBundle.courier.senderId}</span>
                    </div>
                    <p className="font-display text-base font-bold text-[#101B35] dark:text-white">
                      {shipmentBundle.sender?.name || 'Registered Sender'}
                    </p>
                    <p className="text-xs font-mono text-slate-600 dark:text-slate-300 mt-1">
                      {shipmentBundle.sender?.phone || '—'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {shipmentBundle.sender?.email || '—'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 leading-relaxed">
                      {shipmentBundle.sender?.address || '—'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-3">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#101B35] dark:text-slate-200">
                        <User className="h-3.5 w-3.5 text-[#21C8D5]" />
                        Receiver Information
                      </span>
                      <span className="font-mono">{shipmentBundle.courier.receiverId}</span>
                    </div>
                    <p className="font-display text-base font-bold text-[#101B35] dark:text-white">
                      {shipmentBundle.receiver?.name || 'Registered Receiver'}
                    </p>
                    <p className="text-xs font-mono text-slate-600 dark:text-slate-300 mt-1">
                      {shipmentBundle.receiver?.phone || '—'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {shipmentBundle.receiver?.email || '—'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 leading-relaxed">
                      {shipmentBundle.receiver?.address || '—'}
                    </p>
                  </div>
                </div>

                {/* Linked Assignment & Cargo Insurance Row */}
                <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Assigned Delivery Executive</p>
                    <p className="mt-1 font-semibold text-[#101B35] dark:text-white text-sm">
                      {shipmentBundle.staff ? shipmentBundle.staff.name : 'Pending Hub Dispatch'}
                    </p>
                    {shipmentBundle.staff && (
                      <p className="font-mono text-slate-500 mt-0.5">{shipmentBundle.staff.phone}</p>
                    )}
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Cargo Insurance</p>
                    <p className="mt-1 font-semibold text-[#101B35] dark:text-white text-sm tabular-nums">
                      {shipmentBundle.insurance
                        ? formatINR(shipmentBundle.insurance.insuranceAmount)
                        : 'Standard Carrier Cover'}
                    </p>
                    {shipmentBundle.insurance && (
                      <p className="text-slate-500 mt-0.5">
                        {shipmentBundle.insurance.insuranceCompany}
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Last Scan Timestamp</p>
                    <p className="mt-1 font-mono font-semibold text-[#101B35] dark:text-white text-sm tabular-nums">
                      {shipmentBundle.tracking?.updateTime || '—'}
                    </p>
                    <p className="text-slate-500 mt-0.5">
                      Booked {formatDisplayDate(shipmentBundle.courier.bookingDate)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: Vertical Shipment Progress Timeline */}
              <div className="lg:col-span-5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                <div className="flex items-start justify-between gap-3 mb-6">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#101B35] dark:text-white">
                      Shipment Progress Timeline
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Stage {shipmentBundle.stageIndex + 1} of {TRACKING_STAGES.length} completed
                    </p>
                  </div>

                  {shipmentBundle.stageIndex < TRACKING_STAGES.length - 1 && (
                    <button
                      type="button"
                      onClick={handleAdvanceStage}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFF7ED] dark:bg-orange-950/40 border border-[#C96B2B]/30 px-3 py-1.5 text-xs font-semibold text-[#C96B2B] hover:bg-[#C96B2B] hover:text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <FastForward className="h-3.5 w-3.5" />
                      Advance Stage
                    </button>
                  )}
                </div>

                {/* Progress Bar */}
                <div className="mb-6">
                  <div className="h-2 w-full rounded-full bg-stone-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#C96B2B] transition-all duration-300"
                      style={{
                        width: `${((shipmentBundle.stageIndex + 1) / TRACKING_STAGES.length) * 100}%`,
                      }}
                    />
                  </div>
                </div>

                {/* 6-Stage Vertical Timeline */}
                <ol className="relative space-y-6">
                  {TRACKING_STAGES.map((stage, idx) => {
                    const isCompleted = idx < shipmentBundle.stageIndex;
                    const isCurrent = idx === shipmentBundle.stageIndex;
                    const isLast = idx === TRACKING_STAGES.length - 1;

                    return (
                      <li key={stage} className="relative flex gap-4">
                        {!isLast && (
                          <span
                            className={`absolute left-[11px] top-6 bottom-[-24px] w-0.5 ${
                              isCompleted
                                ? 'bg-[#C96B2B]'
                                : 'bg-stone-200 dark:bg-slate-800'
                            }`}
                            aria-hidden="true"
                          />
                        )}

                        <div className="relative z-10 mt-0.5 shrink-0">
                          {isCompleted ? (
                            <CheckCircle2 className="h-6 w-6 text-[#C96B2B] fill-[#FFF7ED] dark:fill-orange-950" />
                          ) : isCurrent ? (
                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#C96B2B] text-white ring-4 ring-[#C96B2B]/15">
                              <CheckCircle2 className="h-4 w-4" />
                            </div>
                          ) : (
                            <Circle className="h-6 w-6 text-stone-300 dark:text-slate-700 fill-white dark:fill-slate-900" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0 pb-1">
                          <div className="flex items-center justify-between gap-2">
                            <p
                              className={`text-sm font-semibold ${
                                isCompleted || isCurrent
                                  ? 'text-[#1C1917] dark:text-white'
                                  : 'text-stone-400 dark:text-slate-500'
                              }`}
                            >
                              {stage}
                            </p>
                            {isCurrent && (
                              <span className="text-[11px] font-mono font-semibold text-[#C96B2B] whitespace-nowrap">
                                Current
                              </span>
                            )}
                          </div>
                          <p
                            className={`text-xs mt-1 leading-relaxed ${
                              isCompleted || isCurrent
                                ? 'text-slate-600 dark:text-slate-300'
                                : 'text-slate-400 dark:text-slate-600'
                            }`}
                          >
                            {stageDescriptions[stage]}
                          </p>
                          {isCurrent && shipmentBundle.tracking && (
                            <p className="mt-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              {shipmentBundle.tracking.currentLocation} ·{' '}
                              {shipmentBundle.tracking.updateTime}
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          )}
        </>
      )}

      <BarcodeScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        db={db}
        initialCourierId={activeCourierId}
        onScanSuccess={(scannedId) => {
          setQueryInput(scannedId);
          setActiveCourierId(scannedId);
          setSearchParams({ courier: scannedId });
        }}
      />
    </div>
  );
};
