import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { formatIndianNumber } from '../../utils/formatters';

export interface ParcelMetricItem {
  id: 'bookings' | 'transit' | 'delivered' | 'pending';
  title: string;
  value: number;
  subtitle: string;
  badgeText: string;
  actionLabel: string;
  targetPath: string;
}

interface ParcelKpiCardsProps {
  items: ParcelMetricItem[];
  onCardClick: (item: ParcelMetricItem) => void;
}

const MiniCardboardBox: React.FC<{
  kind: ParcelMetricItem['id'];
  badgeText: string;
  hovered: boolean;
}> = ({ kind, badgeText, hovered }) => {
  const prefersReducedMotion = useReducedMotion();

  const stripeColor =
    kind === 'delivered'
      ? '#C2410C'
      : kind === 'transit'
        ? '#C96B2B'
        : kind === 'pending'
          ? '#78716C'
          : '#1C1917';

  return (
    <div className="relative flex flex-col items-center justify-center shrink-0 pt-1">
      <motion.div
        animate={
          prefersReducedMotion
            ? undefined
            : hovered
              ? { y: -6, rotateY: -12, rotateX: 6, rotateZ: -2, scale: 1.05 }
              : { y: 0, rotateY: 0, rotateX: 0, rotateZ: 0, scale: 1 }
        }
        transition={{ type: 'spring', stiffness: 240, damping: 18 }}
        style={{ transformStyle: 'preserve-3d', perspective: 600 }}
        className="relative"
      >
        <svg
          width="74"
          height="68"
          viewBox="0 0 74 68"
          fill="none"
          aria-hidden="true"
          className="block overflow-visible"
        >
          {/* Top Isometric Flap Face */}
          <polygon
            points="37,6 66,18 37,30 8,18"
            fill="#DFC29B"
            stroke="#8C643B"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Left Front Cardboard Face */}
          <polygon
            points="8,18 37,30 37,60 8,48"
            fill="#C79D6E"
            stroke="#8C643B"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Right Side Cardboard Face */}
          <polygon
            points="37,30 66,18 66,48 37,60"
            fill="#AD8255"
            stroke="#8C643B"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Packing Tape across top seam & front lip */}
          <polygon
            points="21,12 29,9 53,19 45,22"
            fill="#D9B786"
            fillOpacity="0.9"
            stroke="#9E7548"
            strokeWidth="0.8"
          />
          <polygon
            points="45,22 53,19 53,31 45,34"
            fill="#CFA974"
            fillOpacity="0.9"
            stroke="#9E7548"
            strokeWidth="0.8"
          />

          {/* Miniature Thermal Shipping Label on Front Face */}
          <polygon
            points="13,27 32,35 32,50 13,42"
            fill="#FDFCF9"
            stroke="#D6D3CD"
            strokeWidth="0.8"
          />
          {/* Label accent bar */}
          <line
            x1="15.5"
            y1="31.5"
            x2="29"
            y2="37.2"
            stroke={stripeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Barcode micro lines */}
          <line x1="15.5" y1="36.5" x2="27" y2="41.2" stroke="#292524" strokeWidth="1" />
          <line x1="15.5" y1="39.5" x2="24" y2="43" stroke="#78716C" strokeWidth="0.9" />

          {/* Tiny DELIVERED stamp corner mark on Delivered card */}
          {kind === 'delivered' && (
            <g transform="translate(41, 36) rotate(-14)">
              <rect
                x="0"
                y="0"
                width="21"
                height="9"
                rx="1.5"
                fill="#FFF7ED"
                fillOpacity="0.92"
                stroke="#C2410C"
                strokeWidth="1"
              />
              <text
                x="10.5"
                y="6.4"
                textAnchor="middle"
                fill="#C2410C"
                fontSize="4.6"
                fontWeight="800"
                fontFamily="IBM Plex Mono, monospace"
              >
                DONE
              </text>
            </g>
          )}
        </svg>

        {/* Mini Badge Pill */}
        <span
          className="mt-0.5 block text-center font-mono text-[9px] font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400"
        >
          {badgeText}
        </span>
      </motion.div>

      {/* Natural Contact Shadow */}
      <motion.div
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : hovered
              ? { scaleX: 0.84, opacity: 0.12 }
              : { scaleX: 1, opacity: 0.2 }
        }
        transition={{ duration: 0.22 }}
        className="-mt-4 h-2.5 w-14 rounded-full bg-[#1C1917] blur-[5px]"
      />
    </div>
  );
};

export const ParcelKpiCards: React.FC<ParcelKpiCardsProps> = ({ items, onCardClick }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <section
      aria-label="Courier parcel statistics"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
    >
      {items.map((item) => {
        const isHovered = hoveredId === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onCardClick(item)}
            onMouseEnter={() => setHoveredId(item.id)}
            onMouseLeave={() => setHoveredId(null)}
            onFocus={() => setHoveredId(item.id)}
            onBlur={() => setHoveredId(null)}
            className="group relative flex items-center justify-between gap-3 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-left shadow-[0_2px_10px_rgba(28,25,23,0.03)] transition-all duration-200 hover:border-stone-300 dark:hover:border-slate-700 hover:shadow-[0_12px_28px_rgba(28,25,23,0.07)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C96B2B]"
          >
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                {item.title}
              </p>
              <p className="swiftship-kpi-value mt-2 font-display text-3xl font-bold tracking-tight text-[#1C1917] dark:text-white tabular-nums">
                {formatIndianNumber(item.value)}
              </p>
              <p className="mt-1 text-xs text-stone-500 dark:text-slate-400 truncate">
                {item.subtitle}
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#C96B2B] group-hover:underline">
                {item.actionLabel}
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </div>

            <MiniCardboardBox
              kind={item.id}
              badgeText={item.badgeText}
              hovered={isHovered}
            />
          </button>
        );
      })}
    </section>
  );
};
