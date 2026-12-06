import React, { useState } from 'react';

interface RealisticTruckRoadProps {
  paused: boolean;
  onTruckClick: () => void;
}

/**
 * Renders one realistic side-view delivery truck moving continuously left-to-right
 * along a thin grey road near the bottom of the screen.
 * Clickable to open the SwiftShip feature showcase; stops cleanly while open.
 */
export const RealisticTruckRoad: React.FC<RealisticTruckRoadProps> = ({
  paused,
  onTruckClick,
}) => {
  const [hovered, setHovered] = useState(false);

  return (
    <div className="swiftship-truck-road pointer-events-none fixed inset-x-0 bottom-0 z-20 bg-[#FAF9F6] pt-2 pb-4 sm:pb-6 select-none">
      <div className="relative h-16 w-full overflow-x-clip overflow-y-visible">
        {/* Thin grey road line */}
        <div className="absolute inset-x-0 bottom-2 h-px bg-stone-300/90" />

        {/* Continuously moving clickable truck */}
        <div
          className={`swiftship-truck-lane absolute bottom-2 left-0 ${
            paused ? 'swiftship-paused' : ''
          }`}
        >
          <button
            type="button"
            onClick={onTruckClick}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocus={() => setHovered(true)}
            onBlur={() => setHovered(false)}
            aria-label="Click to Explore SwiftShip"
            aria-expanded={paused}
            className="pointer-events-auto group relative block cursor-pointer rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C96B2B] focus-visible:ring-offset-4"
          >
            {/* Hover / Focus Tooltip */}
            <span
              role="tooltip"
              className={`pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border border-stone-200 bg-[#1C1917] px-2.5 py-1 text-[11px] font-medium text-white shadow-sm transition-all duration-150 ${
                hovered || paused
                  ? 'opacity-100 translate-y-0'
                  : 'opacity-0 translate-y-1'
              }`}
            >
              {paused ? 'Exploring SwiftShip (Click to Resume)' : 'Click to Explore SwiftShip'}
            </span>

            <svg
              width="128"
              height="54"
              viewBox="0 0 136 58"
              fill="none"
              className="block overflow-visible transition-transform duration-200 group-hover:-translate-y-0.5"
            >
              {/* Subtle ground shadow directly below truck */}
              <ellipse cx="68" cy="56" rx="54" ry="2.2" fill="rgba(28, 25, 23, 0.10)" />

              {/* Rear chassis overhang & mudflap */}
              <rect x="8" y="42" width="10" height="4" rx="1" fill="#44403C" />
              <rect x="7" y="34" width="3" height="8" rx="1" fill="#C96B2B" />

              {/* Cargo Box */}
              <rect
                x="10"
                y="10"
                width="74"
                height="33"
                rx="2.5"
                fill="#FFFFFF"
                stroke="#292524"
                strokeWidth="1.4"
              />
              <line x1="32" y1="11" x2="32" y2="42" stroke="#E7E5E4" strokeWidth="1" />
              <line x1="58" y1="11" x2="58" y2="42" stroke="#E7E5E4" strokeWidth="1" />

              {/* Muted orange brand stripe & subtle stencil */}
              <rect x="16" y="29" width="60" height="2.4" rx="1.2" fill="#C96B2B" />
              <text
                x="16"
                y="24"
                fill="#1C1917"
                fontSize="7.5"
                fontWeight="700"
                fontFamily="Plus Jakarta Sans, sans-serif"
                letterSpacing="0.6"
              >
                SWIFTSHIP
              </text>

              {/* Chassis underbody bar */}
              <rect x="14" y="43" width="108" height="3.2" rx="1" fill="#1C1917" />

              {/* Delivery Van / Truck Cab */}
              <path
                d="M84 18 H106 C109 18 111.5 19.6 113 22.2 L121.5 32.5 C123 34.2 123.5 36.2 123.5 38.5 V44.5 H84 V18 Z"
                fill="#FFFFFF"
                stroke="#292524"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <path
                d="M90 21.5 H104.5 C106.5 21.5 108 22.6 109.2 24.4 L115 32 H90 V21.5 Z"
                fill="#E7E5E4"
                stroke="#57534E"
                strokeWidth="1"
                strokeLinejoin="round"
              />
              <line x1="89.5" y1="32" x2="89.5" y2="43" stroke="#D6D3D1" strokeWidth="1" />
              <rect x="92" y="34.5" width="4.2" height="1.4" rx="0.7" fill="#57534E" />
              <rect x="108.5" y="25" width="2.2" height="5" rx="0.8" fill="#1C1917" />
              <rect
                x="120.5"
                y="36.5"
                width="3.2"
                height="3.2"
                rx="1"
                fill="#F5F5F4"
                stroke="#57534E"
                strokeWidth="0.8"
              />
              <rect x="117.2" y="37.2" width="2.2" height="2" rx="0.6" fill="#C96B2B" />
              <rect x="119" y="42.5" width="7" height="3.6" rx="1.2" fill="#44403C" />

              {/* Wheel arches */}
              <path d="M24 46 A10 10 0 0 1 44 46" fill="#FAF9F6" stroke="#292524" strokeWidth="1.2" />
              <path d="M94 46 A10 10 0 0 1 114 46" fill="#FAF9F6" stroke="#292524" strokeWidth="1.2" />

              {/* Rear Wheel */}
              <g transform="translate(34, 47)">
                <circle r="8.2" fill="#1C1917" />
                <circle r="4.6" fill="#E7E5E4" />
                <g className={`swiftship-wheel-spin ${paused ? 'swiftship-paused' : ''}`}>
                  <line x1="-3.6" y1="0" x2="3.6" y2="0" stroke="#57534E" strokeWidth="1.1" />
                  <line x1="0" y1="-3.6" x2="0" y2="3.6" stroke="#57534E" strokeWidth="1.1" />
                </g>
                <circle r="1.5" fill="#1C1917" />
              </g>

              {/* Front Wheel */}
              <g transform="translate(104, 47)">
                <circle r="8.2" fill="#1C1917" />
                <circle r="4.6" fill="#E7E5E4" />
                <g className={`swiftship-wheel-spin ${paused ? 'swiftship-paused' : ''}`}>
                  <line x1="-3.6" y1="0" x2="3.6" y2="0" stroke="#57534E" strokeWidth="1.1" />
                  <line x1="0" y1="-3.6" x2="0" y2="3.6" stroke="#57534E" strokeWidth="1.1" />
                </g>
                <circle r="1.5" fill="#1C1917" />
              </g>
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};
