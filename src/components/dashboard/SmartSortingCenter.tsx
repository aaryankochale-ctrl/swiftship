import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, CheckCircle2, Package } from 'lucide-react';
import { DatabaseState, TrackingStage } from '../../types/courier';
import { DeliveryStamp } from './DeliveryStamp';

export type SortingStage =
  | 'Booking Confirmed'
  | 'Picked Up'
  | 'Sorting Center'
  | 'Dispatched'
  | 'Out for Delivery'
  | 'Delivered';

const SORTING_STAGES: SortingStage[] = [
  'Booking Confirmed',
  'Picked Up',
  'Sorting Center',
  'Dispatched',
  'Out for Delivery',
  'Delivered',
];

function mapTrackingToSortingStage(status?: string): SortingStage {
  if (!status) return 'Booking Confirmed';
  if (status === 'Arrived at Destination') return 'Dispatched';
  if (status === 'In Transit') return 'Sorting Center';
  const found = SORTING_STAGES.find((s) => s === status);
  return found || 'Booking Confirmed';
}

function mapSortingStageToTracking(stage: SortingStage): TrackingStage {
  if (stage === 'Sorting Center') return 'In Transit';
  if (stage === 'Dispatched') return 'Arrived at Destination';
  return stage;
}

interface SmartSortingCenterProps {
  db: DatabaseState;
  onUpdateStage: (courierId: string, nextTrackingStatus: TrackingStage) => void;
}

export const SmartSortingCenter: React.FC<SmartSortingCenterProps> = ({
  db,
  onUpdateStage,
}) => {
  const prefersReducedMotion = useReducedMotion();

  const courierOptions = useMemo(() => {
    return db.couriers.slice(0, 8).map((c) => {
      const shp = db.shipments.find((s) => s.courierId === c.id);
      const trk = db.tracking.find((t) => t.courierId === c.id);
      return {
        courierId: c.id,
        route: shp ? `${shp.sourceCity} → ${shp.destinationCity}` : 'Regional Hub',
        weight: c.weight,
        trackingStatus: trk?.status || 'Booking Confirmed',
        location: trk?.currentLocation || 'Central Sorting Facility',
      };
    });
  }, [db.couriers, db.shipments, db.tracking]);

  const [selectedCourierId, setSelectedCourierId] = useState<string>(
    () =>
      courierOptions.find((c) => c.trackingStatus !== 'Delivered')?.courierId ||
      courierOptions[0]?.courierId ||
      'SWF-8001'
  );

  const activeCourier = useMemo(
    () =>
      courierOptions.find((c) => c.courierId === selectedCourierId) ||
      courierOptions[0],
    [courierOptions, selectedCourierId]
  );

  const activeStage = mapTrackingToSortingStage(activeCourier?.trackingStatus);
  const activeIndex = Math.max(0, SORTING_STAGES.indexOf(activeStage));
  const progressPct = (activeIndex / (SORTING_STAGES.length - 1)) * 100;
  const isDelivered = activeStage === 'Delivered';

  const handleStageSelect = (stage: SortingStage) => {
    if (!activeCourier) return;
    onUpdateStage(activeCourier.courierId, mapSortingStageToTracking(stage));
  };

  const handleAdvanceNext = () => {
    if (!activeCourier || activeIndex >= SORTING_STAGES.length - 1) return;
    const nextStage = SORTING_STAGES[activeIndex + 1];
    onUpdateStage(activeCourier.courierId, mapSortingStageToTracking(nextStage));
  };

  return (
    <section
      aria-label="Smart Sorting Center"
      className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,25,23,0.03)]"
    >
      {/* Top Bar: Title + Courier Selector + Advance Stage */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between mb-6">
        <div>
          <h3 className="font-display text-base sm:text-lg font-bold text-[#1C1917] dark:text-white">
            Smart Sorting Center
          </h3>
          <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
            Track parcel movement across sorting milestones or click a stage to update status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select courier for sorting center"
            value={activeCourier?.courierId || ''}
            onChange={(e) => setSelectedCourierId(e.target.value)}
            className="rounded-lg border border-stone-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-[#1C1917] dark:text-slate-100 focus:border-[#C96B2B] focus:outline-none"
          >
            {courierOptions.map((c) => (
              <option key={c.courierId} value={c.courierId}>
                {c.courierId} · {c.route}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleAdvanceNext}
            disabled={isDelivered}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C1917] dark:bg-[#C96B2B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            {isDelivered ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Delivered</span>
              </>
            ) : (
              <>
                <span>Advance Stage</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Horizontal Conveyor Progress Track + Moving Parcel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
        <div className="xl:col-span-8">
          <div className="relative pt-10 pb-2">
            {/* Background track line (desktop/tablet horizontal) */}
            <div className="hidden md:block relative mx-6 h-1.5 rounded-full bg-stone-200 dark:bg-slate-800">
              <motion.div
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: 'easeOut' }}
                className="h-full rounded-full bg-[#C96B2B]"
              />

              {/* Moving Realistic Small Parcel Box riding along the track */}
              <motion.div
                animate={{ left: `${progressPct}%` }}
                transition={{
                  type: prefersReducedMotion ? 'tween' : 'spring',
                  stiffness: 180,
                  damping: 22,
                }}
                className="pointer-events-none absolute -top-9 -translate-x-1/2"
              >
                <svg
                  width="36"
                  height="34"
                  viewBox="0 0 74 68"
                  fill="none"
                  aria-hidden="true"
                  className="drop-shadow-[0_3px_4px_rgba(28,25,23,0.16)]"
                >
                  <polygon
                    points="37,6 66,18 37,30 8,18"
                    fill="#DFC29B"
                    stroke="#8C643B"
                    strokeWidth="2"
                  />
                  <polygon
                    points="8,18 37,30 37,60 8,48"
                    fill="#C79D6E"
                    stroke="#8C643B"
                    strokeWidth="2"
                  />
                  <polygon
                    points="37,30 66,18 66,48 37,60"
                    fill="#AD8255"
                    stroke="#8C643B"
                    strokeWidth="2"
                  />
                  <polygon
                    points="21,12 29,9 53,19 45,22"
                    fill="#D9B786"
                    stroke="#9E7548"
                    strokeWidth="1.2"
                  />
                </svg>
              </motion.div>
            </div>

            {/* 6 Stage Nodes */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 md:gap-2 md:-mt-3">
              {SORTING_STAGES.map((stage, idx) => {
                const completed = idx < activeIndex;
                const current = idx === activeIndex;
                return (
                  <button
                    key={stage}
                    type="button"
                    onClick={() => handleStageSelect(stage)}
                    className="group flex flex-col items-center text-center focus:outline-none"
                  >
                    <span
                      className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 text-[10px] font-bold transition-all ${
                        current
                          ? 'border-[#C96B2B] bg-[#C96B2B] text-white scale-110 shadow-sm'
                          : completed
                            ? 'border-[#1C1917] bg-[#1C1917] text-white dark:border-[#C96B2B] dark:bg-[#C96B2B]'
                            : 'border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-400 group-hover:border-[#C96B2B]'
                      }`}
                    >
                      {completed || (current && isDelivered) ? '✓' : idx + 1}
                    </span>
                    <span
                      className={`mt-2 text-[11px] leading-tight transition-colors ${
                        current
                          ? 'font-bold text-[#1C1917] dark:text-white'
                          : completed
                            ? 'font-medium text-stone-700 dark:text-slate-300'
                            : 'text-stone-500 dark:text-slate-400 group-hover:text-[#1C1917] dark:group-hover:text-white'
                      }`}
                    >
                      {stage}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Active Parcel Shipping Label Preview + DELIVERED Stamp Effect */}
        <div className="xl:col-span-4">
          <div className="relative rounded-xl border border-stone-200 dark:border-slate-700 bg-[#FDFCF9] dark:bg-slate-800/70 p-4 shadow-xs">
            <div className="flex items-start justify-between gap-2 border-b border-dashed border-stone-300 dark:border-slate-700 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#1C1917] text-white">
                  <Package className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="font-mono text-xs font-bold text-[#1C1917] dark:text-white">
                    {activeCourier?.courierId}
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-slate-400">
                    {activeCourier?.route}
                  </p>
                </div>
              </div>
              <span className="font-mono text-[11px] font-semibold text-stone-500 dark:text-slate-400 tabular-nums">
                {activeCourier?.weight} kg
              </span>
            </div>

            <div className="mt-3 space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-stone-500 dark:text-slate-400">Current Stage</span>
                <span className="font-semibold text-[#1C1917] dark:text-white">
                  {activeStage}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-500 dark:text-slate-400 shrink-0">Facility</span>
                <span className="truncate font-medium text-stone-700 dark:text-slate-300">
                  {activeCourier?.location}
                </span>
              </div>
            </div>

            {/* Realistic Animated DELIVERED Ink Stamp on the Parcel Label */}
            {isDelivered && (
              <div className="mt-3 flex justify-end">
                <DeliveryStamp label="DELIVERED" size="md" />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
