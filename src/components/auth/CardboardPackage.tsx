import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export type PackageKind = 'login' | 'signup';

interface CardboardPackageProps {
  kind: PackageKind;
  isOpen: boolean;
  isActive: boolean;
  isDimmed: boolean;
  disabled?: boolean;
  bobDelay?: number;
  onSelect: () => void;
}

export const CardboardPackage: React.FC<CardboardPackageProps> = ({
  kind,
  isOpen,
  isActive,
  isDimmed,
  disabled = false,
  bobDelay = 0,
  onSelect,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  const isLogin = kind === 'login';
  const labelTitle = isLogin ? 'LOGIN' : 'SIGN UP';
  const trackingCode = isLogin ? 'SWF-8841-IN' : 'SWF-8842-NEW';
  const routeText = isLogin ? 'HUB-01 → PORTAL' : 'HUB-01 → ONBOARD';

  // Resting angle faces slightly inward so both boxes feel composed together
  const restRotateY = isLogin ? 16 : -16;
  const activeRotateY = isLogin ? 12 : -12;

  const boxRotateX = isActive ? -16 : hovered ? -10 : -13;
  const boxRotateY = isActive ? activeRotateY : hovered ? restRotateY * 0.65 : restRotateY;
  const boxScale = isActive ? 1.04 : hovered && !isDimmed ? 1.03 : isDimmed ? 0.9 : 1;

  return (
    <div className="swiftship-pkg-scale relative flex flex-col items-center select-none">
      {/* Hover "Open/Close Package" Pill Tooltip */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{
          opacity: hovered && !isDimmed && !disabled ? 1 : 0,
          y: hovered && !isDimmed && !disabled ? -4 : 4,
        }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="pointer-events-none mb-2 rounded-full border border-stone-200 bg-[#1C1917] px-3 py-1 text-[11px] font-medium tracking-wide text-white shadow-sm"
      >
        {isActive ? 'Close Package' : 'Open Package'}
      </motion.div>

      <button
        type="button"
        onClick={onSelect}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        disabled={disabled}
        aria-label={
          isActive
            ? `Close ${labelTitle} package and go back`
            : `Open ${labelTitle} package`
        }
        aria-expanded={isOpen}
        className={`group relative pkg-perspective focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C96B2B] focus-visible:ring-offset-8 rounded-xl ${
          disabled ? 'cursor-wait' : 'cursor-pointer'
        }`}
      >
        {/* Continuous Gentle Floating Bobbing Container (pauses when active/open) */}
        <motion.div
          animate={
            prefersReducedMotion || isActive
              ? { y: 0 }
              : { y: [0, -7, 0] }
          }
          transition={
            prefersReducedMotion || isActive
              ? { duration: 0.35 }
              : {
                  duration: 3.8,
                  delay: bobDelay,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
          }
          className="relative py-4 px-5"
        >
          {/* 3D Cardboard Box Assembly (240w x 190h x 170d) */}
          <motion.div
            animate={{
              rotateX: boxRotateX,
              rotateY: boxRotateY,
              scale: boxScale,
            }}
            transition={{
              type: 'spring',
              stiffness: 170,
              damping: 20,
            }}
            className="pkg-preserve-3d relative h-[190px] w-[240px]"
          >
            {/* === DARK RECESSED BOX INTERIOR CAVITY === */}
            {/* Inner Floor */}
            <div
              style={{
                width: 236,
                height: 166,
                left: 2,
                top: 12,
                transform: 'rotateX(90deg) translateZ(-78px)',
              }}
              className="absolute bg-[#4D341E]"
            />
            {/* Inner Back Wall */}
            <div
              style={{
                width: 238,
                height: 186,
                left: 1,
                top: 2,
                transform: 'translateZ(-83px)',
              }}
              className="absolute bg-gradient-to-b from-[#3B2614] via-[#533820] to-[#69482B]"
            />
            {/* Inner Left Wall */}
            <div
              style={{
                width: 166,
                height: 186,
                left: 37,
                top: 2,
                transform: 'rotateY(-90deg) translateZ(118px)',
              }}
              className="absolute bg-[#5A3D24]"
            />
            {/* Inner Right Wall */}
            <div
              style={{
                width: 166,
                height: 186,
                left: 37,
                top: 2,
                transform: 'rotateY(90deg) translateZ(118px)',
              }}
              className="absolute bg-[#48301B]"
            />

            {/* === EXTERIOR BOX WALLS === */}
            {/* Back Face */}
            <div
              style={{ transform: 'translateZ(-85px) rotateY(180deg)' }}
              className="pkg-kraft-side absolute inset-0 rounded-[2px] border border-[#8A633C]"
            />

            {/* Left Side Face */}
            <div
              style={{
                width: 170,
                height: 190,
                left: 35,
                transform: 'rotateY(-90deg) translateZ(120px)',
              }}
              className="pkg-kraft-side absolute top-0 rounded-[2px] border border-[#8A633C]"
            >
              {/* Fold-down tape tail on left side */}
              <div className="pkg-tape-texture mx-auto h-7 w-10 border-x border-b border-[#AE8653]/50" />
            </div>

            {/* Right Side Face */}
            <div
              style={{
                width: 170,
                height: 190,
                left: 35,
                transform: 'rotateY(90deg) translateZ(120px)',
              }}
              className="pkg-kraft-side absolute top-0 flex flex-col justify-between rounded-[2px] border border-[#8A633C] p-3 brightness-95"
            >
              <div className="pkg-tape-texture mx-auto -mt-3 h-7 w-10 border-x border-b border-[#AE8653]/50" />
              <div className="flex items-end justify-between text-[9px] font-mono font-semibold text-[#3D2916]/70">
                <span>2.4 KG</span>
                <span className="rounded border border-[#3D2916]/40 px-1 py-0.5 text-[8px]">
                  PRIORITY
                </span>
              </div>
            </div>

            {/* Bottom Face */}
            <div
              style={{
                width: 240,
                height: 170,
                top: 10,
                transform: 'rotateX(-90deg) translateZ(95px)',
              }}
              className="absolute left-0 bg-[#7A5634]"
            />

            {/* === FRONT FACE WITH SHIPPING LABEL & TAPE === */}
            <div
              style={{ transform: 'translateZ(85px)' }}
              className="pkg-kraft-surface absolute inset-0 flex flex-col justify-between rounded-[2px] border border-[#966E46] p-3.5 shadow-[inset_0_1px_0_rgba(255,245,230,0.35)]"
            >
              {/* Top center tape tab wrapping onto front */}
              <div
                aria-hidden="true"
                className="pkg-tape-texture pointer-events-none absolute top-0 left-1/2 h-6 w-12 -translate-x-1/2 border-x border-b border-[#B18852]/60"
              />

              {/* Subtle top-edge cardboard crease */}
              <div className="flex items-center justify-between pt-1">
                <span className="font-mono text-[8.5px] font-semibold tracking-wider text-[#4A3219]/70">
                  CORRUGATED-04
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-[#C96B2B]/80" />
              </div>

              {/* Realistic Thermal Shipping Label */}
              <div className="relative mx-auto w-[192px] rounded-[3px] border border-[#D4CFC7] bg-[#FDFCF9] p-2.5 text-left shadow-[0_2px_6px_rgba(28,25,23,0.12)]">
                {/* Label Header: SwiftShip Branding */}
                <div className="flex items-center justify-between border-b border-stone-200 pb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="flex h-4 w-4 items-center justify-center rounded-[3px] bg-[#1C1917]">
                      <svg viewBox="0 0 24 24" fill="none" className="h-2.5 w-2.5" strokeWidth="2.4">
                        <path d="M3 7h11l4 5-4 5H3l3-5-3-5Z" stroke="#FFFFFF" />
                        <path d="M16 12h5" stroke="#C96B2B" />
                      </svg>
                    </span>
                    <span className="font-display text-[10px] font-bold tracking-tight text-[#1C1917]">
                      SwiftShip
                    </span>
                  </div>
                  <span className="rounded-[2px] bg-[#C96B2B]/12 px-1.5 py-0.5 font-mono text-[8px] font-bold tracking-wider text-[#B2591D]">
                    EXPRESS
                  </span>
                </div>

                {/* Main Action Title on Label (LOGIN / SIGN UP) */}
                <div className="my-1.5 flex items-baseline justify-between">
                  <span className="font-display text-[19px] font-extrabold leading-none tracking-tight text-[#1C1917]">
                    {labelTitle}
                  </span>
                  <span className="font-mono text-[8px] font-medium text-stone-500">
                    {isLogin ? 'AUTH-01' : 'AUTH-02'}
                  </span>
                </div>

                {/* Routing & Barcode */}
                <div className="border-t border-dashed border-stone-300 pt-1.5">
                  <div className="flex items-center justify-between font-mono text-[7.5px] text-stone-500">
                    <span>{routeText}</span>
                    <span>{trackingCode}</span>
                  </div>
                  {/* Realistic Barcode SVG */}
                  <svg
                    viewBox="0 0 160 14"
                    className="mt-1 h-3 w-full"
                    aria-hidden="true"
                  >
                    <g fill="#1C1917">
                      <rect x="0" y="0" width="2" height="14" />
                      <rect x="4" y="0" width="1" height="14" />
                      <rect x="7" y="0" width="3" height="14" />
                      <rect x="12" y="0" width="1.5" height="14" />
                      <rect x="16" y="0" width="2.5" height="14" />
                      <rect x="21" y="0" width="1" height="14" />
                      <rect x="24" y="0" width="3" height="14" />
                      <rect x="29" y="0" width="1.5" height="14" />
                      <rect x="33" y="0" width="1" height="14" />
                      <rect x="36" y="0" width="3.5" height="14" />
                      <rect x="42" y="0" width="1.5" height="14" />
                      <rect x="46" y="0" width="2" height="14" />
                      <rect x="50" y="0" width="1" height="14" />
                      <rect x="54" y="0" width="3" height="14" />
                      <rect x="59" y="0" width="1.5" height="14" />
                      <rect x="63" y="0" width="2.5" height="14" />
                      <rect x="68" y="0" width="1" height="14" />
                      <rect x="72" y="0" width="2" height="14" />
                      <rect x="76" y="0" width="3.5" height="14" />
                      <rect x="82" y="0" width="1" height="14" />
                      <rect x="85" y="0" width="2.5" height="14" />
                      <rect x="90" y="0" width="1.5" height="14" />
                      <rect x="94" y="0" width="3" height="14" />
                      <rect x="99" y="0" width="1" height="14" />
                      <rect x="103" y="0" width="2" height="14" />
                      <rect x="107" y="0" width="3" height="14" />
                      <rect x="112" y="0" width="1.5" height="14" />
                      <rect x="116" y="0" width="1" height="14" />
                      <rect x="119" y="0" width="3" height="14" />
                      <rect x="124" y="0" width="2" height="14" />
                      <rect x="128" y="0" width="1" height="14" />
                      <rect x="131" y="0" width="2.5" height="14" />
                      <rect x="136" y="0" width="1.5" height="14" />
                      <rect x="140" y="0" width="3" height="14" />
                      <rect x="145" y="0" width="1" height="14" />
                      <rect x="148" y="0" width="2.5" height="14" />
                      <rect x="153" y="0" width="1.5" height="14" />
                      <rect x="157" y="0" width="3" height="14" />
                    </g>
                  </svg>
                </div>
              </div>

              {/* Bottom Handling Icons (Up Arrows + Box Icon) */}
              <div className="flex items-center justify-between text-[#4A3219]/65">
                <div className="flex items-center gap-1.5 font-mono text-[8px] font-bold">
                  <span>↑↑</span>
                  <span>KEEP DRY</span>
                </div>
                <span className="font-mono text-[8px] font-semibold">SWIFTSHIP INC.</span>
              </div>
            </div>

            {/* === 4 ARTICULATED 3D TOP FLAPS === */}
            {/* 1. Back Top Flap (static hinge at z = -85, y = 0) */}
            <div
              style={{
                width: 240,
                height: 85,
                left: 0,
                top: 0,
                transform: 'translateZ(-85px)',
              }}
              className="pkg-preserve-3d absolute"
            >
              <motion.div
                style={{ transformOrigin: 'top center' }}
                initial={false}
                animate={{
                  rotateX: isOpen ? 210 : 90,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 145,
                  damping: 18,
                  delay: isOpen ? 0.04 : 0.06,
                }}
                className="pkg-kraft-flap relative h-full w-full border border-[#966E46]"
              >
                {/* Half of top sealing tape along inner meeting edge */}
                <div className="pkg-tape-texture absolute inset-x-0 bottom-0 h-4 border-t border-[#AE8653]/50" />
              </motion.div>
            </div>

            {/* 2. Left Top Flap (inside left-wall static hinge container) */}
            <div
              style={{
                width: 170,
                height: 82,
                left: 35,
                top: 0,
                transform: 'rotateY(-90deg) translateZ(120px)',
              }}
              className="pkg-preserve-3d absolute"
            >
              <motion.div
                style={{ transformOrigin: 'top center' }}
                initial={false}
                animate={{
                  rotateX: isOpen ? -216 : -90,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 155,
                  damping: 19,
                  delay: isOpen ? 0.02 : 0.03,
                }}
                className="pkg-kraft-flap h-full w-full border border-[#966E46]"
              />
            </div>

            {/* 3. Right Top Flap (inside right-wall static hinge container) */}
            <div
              style={{
                width: 170,
                height: 82,
                left: 35,
                top: 0,
                transform: 'rotateY(90deg) translateZ(120px)',
              }}
              className="pkg-preserve-3d absolute"
            >
              <motion.div
                style={{ transformOrigin: 'top center' }}
                initial={false}
                animate={{
                  rotateX: isOpen ? -216 : -90,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 155,
                  damping: 19,
                  delay: isOpen ? 0.02 : 0.03,
                }}
                className="pkg-kraft-flap h-full w-full border border-[#966E46]"
              />
            </div>

            {/* 4. Front Top Flap (static hinge at z = +85, y = 0) */}
            <div
              style={{
                width: 240,
                height: 85,
                left: 0,
                top: 0,
                transform: 'translateZ(85px)',
              }}
              className="pkg-preserve-3d absolute"
            >
              <motion.div
                style={{ transformOrigin: 'top center' }}
                initial={false}
                animate={{
                  rotateX: isOpen ? -224 : -90,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 145,
                  damping: 18,
                  delay: isOpen ? 0.06 : 0,
                }}
                className="pkg-kraft-flap relative h-full w-full border border-[#966E46] shadow-[0_2px_6px_rgba(0,0,0,0.08)]"
              >
                {/* Half of top sealing tape along inner meeting edge */}
                <div className="pkg-tape-texture absolute inset-x-0 bottom-0 h-4 border-t border-[#AE8653]/50" />
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      </button>

      {/* Soft Contact Shadow underneath Box (syncs with gentle bob) */}
      <motion.div
        aria-hidden="true"
        animate={
          prefersReducedMotion || isActive
            ? { scaleX: isActive ? 1.06 : 1, opacity: isActive ? 0.24 : 0.18 }
            : {
                scaleX: [1, 0.91, 1],
                opacity: [0.2, 0.13, 0.2],
              }
        }
        transition={
          prefersReducedMotion || isActive
            ? { duration: 0.35 }
            : {
                duration: 3.8,
                delay: bobDelay,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
        className="-mt-1 h-4 w-56 rounded-full bg-[#1C1917] blur-md"
      />
    </div>
  );
};
