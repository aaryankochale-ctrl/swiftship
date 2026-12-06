import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Boxes, PackageCheck, Send, Truck } from 'lucide-react';
import { DatabaseState, TrackingStage } from '../../types/courier';
import { StatusText } from '../ui/StatusText';

export type WarehouseZoneKey = 'incoming' | 'sorting' | 'dispatch' | 'out';

interface WarehouseZoneConfig {
  key: WarehouseZoneKey;
  title: string;
  subtitle: string;
  stages: TrackingStage[];
  icon: React.ComponentType<{ className?: string }>;
}

const WAREHOUSE_ZONES: WarehouseZoneConfig[] = [
  {
    key: 'incoming',
    title: 'Incoming Parcels',
    subtitle: 'Booked & picked up',
    stages: ['Booking Confirmed', 'Picked Up'],
    icon: Boxes,
  },
  {
    key: 'sorting',
    title: 'Sorting',
    subtitle: 'Hub scanning & routing',
    stages: ['In Transit'],
    icon: PackageCheck,
  },
  {
    key: 'dispatch',
    title: 'Dispatch',
    subtitle: 'Bay staged at destination',
    stages: ['Arrived at Destination'],
    icon: Send,
  },
  {
    key: 'out',
    title: 'Out for Delivery',
    subtitle: 'Last-mile vans',
    stages: ['Out for Delivery'],
    icon: Truck,
  },
];

interface WarehouseConveyorProps {
  db: DatabaseState;
  onInspectParcel: (courierId: string) => void;
}

export const WarehouseConveyor: React.FC<WarehouseConveyorProps> = ({
  db,
  onInspectParcel,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [selectedZone, setSelectedZone] = useState<WarehouseZoneKey>('incoming');
  const [beltPaused, setBeltPaused] = useState(false);

  const enrichedParcels = useMemo(() => {
    return db.couriers.map((c) => {
      const trk = db.tracking.find((t) => t.courierId === c.id);
      const shp = db.shipments.find((s) => s.courierId === c.id);
      const sender = db.customers.find((u) => u.id === c.senderId);
      const receiver = db.customers.find((u) => u.id === c.receiverId);
      const status: TrackingStage = trk?.status || 'Booking Confirmed';
      return {
        courierId: c.id,
        weight: c.weight,
        status,
        location: trk?.currentLocation || `${shp?.sourceCity || 'Mumbai'} Hub`,
        route: shp ? `${shp.sourceCity} → ${shp.destinationCity}` : 'Mumbai → Pune',
        senderName: sender?.name || c.senderId,
        receiverName: receiver?.name || c.receiverId,
      };
    });
  }, [db]);

  const activeParcelsInWarehouse = useMemo(
    () => enrichedParcels.filter((p) => p.status !== 'Delivered'),
    [enrichedParcels]
  );

  // Conveyor belt shows up to 5 active parcels moving across the sorting belt
  const beltParcels = useMemo(() => {
    const list =
      activeParcelsInWarehouse.length > 0
        ? activeParcelsInWarehouse.slice(0, 5)
        : enrichedParcels.slice(0, 5);
    return list;
  }, [activeParcelsInWarehouse, enrichedParcels]);

  const activeZoneCfg =
    WAREHOUSE_ZONES.find((z) => z.key === selectedZone) || WAREHOUSE_ZONES[0];

  const zoneParcels = useMemo(() => {
    return enrichedParcels.filter((p) => activeZoneCfg.stages.includes(p.status));
  }, [activeZoneCfg.stages, enrichedParcels]);

  return (
    <section
      aria-label="Interactive Warehouse and Conveyor Belt"
      className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,25,23,0.03)]"
    >
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-5">
        <div>
          <h3 className="font-display text-base sm:text-lg font-bold text-[#1C1917] dark:text-white">
            Interactive Warehouse &amp; Sorting Conveyor
          </h3>
          <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
            Click a moving cardboard parcel on the belt to inspect it, or select a warehouse bay below.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setBeltPaused((p) => !p)}
          className="self-start sm:self-auto rounded-lg border border-stone-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-[#1C1917] dark:text-slate-200 hover:border-[#C96B2B] transition-colors"
        >
          {beltPaused ? 'Resume Conveyor' : 'Pause Conveyor'}
        </button>
      </div>

      {/* === ANIMATED CONVEYOR BELT === */}
      <div
        onMouseEnter={() => setBeltPaused(true)}
        onMouseLeave={() => setBeltPaused(false)}
        className="relative overflow-hidden rounded-xl border border-stone-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800/50 pt-7 pb-4 px-4"
      >
        {/* Overhead Sorting Stage Markers */}
        <div className="swiftship-conveyor-markers mb-4 grid grid-cols-4 gap-2 text-center">
          {WAREHOUSE_ZONES.map((z) => (
            <div
              key={z.key}
              className="rounded-md border border-stone-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400 truncate"
            >
              {z.title}
            </div>
          ))}
        </div>

        {/* Moving Parcels Track */}
        <div className="relative h-20 w-full overflow-hidden">
          {beltParcels.map((parcel, idx) => {
            const spacingDelay = idx * 3.2;
            return (
              <motion.button
                key={parcel.courierId}
                type="button"
                onClick={() => onInspectParcel(parcel.courierId)}
                initial={
                  prefersReducedMotion
                    ? { left: `${10 + idx * 19}%` }
                    : { left: '-18%' }
                }
                animate={
                  prefersReducedMotion || beltPaused
                    ? undefined
                    : { left: ['-16%', '108%'] }
                }
                transition={
                  prefersReducedMotion || beltPaused
                    ? undefined
                    : {
                        duration: 16,
                        delay: -spacingDelay,
                        repeat: Infinity,
                        ease: 'linear',
                      }
                }
                style={prefersReducedMotion ? { left: `${8 + idx * 19}%` } : undefined}
                aria-label={`Inspect parcel ${parcel.courierId} on conveyor belt`}
                className="group absolute bottom-1 flex flex-col items-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C96B2B] rounded-md"
              >
                {/* Hover Label Pill */}
                <span className="mb-1 rounded bg-[#1C1917] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white opacity-90 group-hover:bg-[#C96B2B] transition-colors whitespace-nowrap">
                  {parcel.courierId}
                </span>

                {/* Realistic Mini Cardboard Package */}
                <svg
                  width="54"
                  height="46"
                  viewBox="0 0 74 68"
                  fill="none"
                  className="transition-transform duration-150 group-hover:-translate-y-1 group-hover:scale-105"
                >
                  <polygon
                    points="37,6 66,18 37,30 8,18"
                    fill="#DFC29B"
                    stroke="#8C643B"
                    strokeWidth="1.5"
                  />
                  <polygon
                    points="8,18 37,30 37,60 8,48"
                    fill="#C79D6E"
                    stroke="#8C643B"
                    strokeWidth="1.5"
                  />
                  <polygon
                    points="37,30 66,18 66,48 37,60"
                    fill="#AD8255"
                    stroke="#8C643B"
                    strokeWidth="1.5"
                  />
                  <polygon
                    points="21,12 29,9 53,19 45,22"
                    fill="#D9B786"
                    stroke="#9E7548"
                    strokeWidth="1"
                  />
                  <polygon
                    points="13,27 32,35 32,50 13,42"
                    fill="#FDFCF9"
                    stroke="#D6D3CD"
                    strokeWidth="0.9"
                  />
                </svg>
              </motion.button>
            );
          })}
        </div>

        {/* Mechanical Conveyor Belt & Steel Rollers */}
        <div className="relative">
          <div
            className={`h-3 w-full rounded-full border border-stone-700 swiftship-conveyor-tread ${
              beltPaused ? 'swiftship-paused' : ''
            }`}
          />
          <div className="mt-1 flex justify-between px-3">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((r) => (
              <span
                key={r}
                className="h-2.5 w-2.5 rounded-full border border-stone-400 bg-stone-200 dark:bg-slate-600"
              />
            ))}
          </div>
        </div>
      </div>

      {/* === 4 INTERACTIVE WAREHOUSE ZONES === */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {WAREHOUSE_ZONES.map((zone) => {
          const Icon = zone.icon;
          const count = enrichedParcels.filter((p) => zone.stages.includes(p.status)).length;
          const active = selectedZone === zone.key;
          return (
            <button
              key={zone.key}
              type="button"
              onClick={() => setSelectedZone(zone.key)}
              className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all ${
                active
                  ? 'border-[#C96B2B] bg-[#FFF7ED]/70 dark:bg-orange-950/20 shadow-xs'
                  : 'border-stone-200 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-800/40 hover:border-stone-300'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                    active
                      ? 'border-[#C96B2B]/40 bg-white text-[#C96B2B]'
                      : 'border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-600 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#1C1917] dark:text-white truncate">
                    {zone.title}
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-slate-400 truncate">
                    {zone.subtitle}
                  </p>
                </div>
              </div>
              <span
                className={`font-mono text-sm font-bold tabular-nums ${
                  active ? 'text-[#C96B2B]' : 'text-[#1C1917] dark:text-slate-200'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Warehouse Bay Parcel List */}
      <div className="mt-4 rounded-xl border border-stone-200/90 dark:border-slate-800 bg-[#FAF9F6]/70 dark:bg-slate-800/30 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
            {activeZoneCfg.title} Bay ({zoneParcels.length})
          </p>
          <span className="text-[11px] text-stone-400">Click any parcel to open package</span>
        </div>

        {zoneParcels.length === 0 ? (
          <p className="py-4 text-center text-xs text-stone-500 dark:text-slate-400">
            No parcels currently staged in {activeZoneCfg.title}.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {zoneParcels.map((p) => (
              <button
                key={p.courierId}
                type="button"
                onClick={() => onInspectParcel(p.courierId)}
                className="flex items-start justify-between gap-3 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-left hover:border-[#C96B2B] hover:shadow-sm transition-all"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#C96B2B]">
                      {p.courierId}
                    </span>
                    <span className="font-mono text-[10px] text-stone-400">
                      {p.weight} kg
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#1C1917] dark:text-white truncate">
                    {p.route}
                  </p>
                  <p className="mt-0.5 text-[11px] text-stone-500 dark:text-slate-400 truncate">
                    {p.senderName} → {p.receiverName}
                  </p>
                </div>
                <StatusText status={p.status} />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
