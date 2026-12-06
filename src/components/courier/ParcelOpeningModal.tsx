import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  MapPin,
  Receipt,
  Truck,
  User,
  X,
} from 'lucide-react';
import { DatabaseState, TrackingStage } from '../../types/courier';
import { formatDisplayDate, formatINR } from '../../utils/formatters';
import { DeliveryStamp } from '../dashboard/DeliveryStamp';
import { StatusText } from '../ui/StatusText';

interface ParcelOpeningModalProps {
  courierId: string | null;
  db: DatabaseState;
  onClose: () => void;
  onMarkDelivered: (courierId: string) => void;
}

export const ParcelOpeningModal: React.FC<ParcelOpeningModalProps> = ({
  courierId,
  db,
  onClose,
  onMarkDelivered,
}) => {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const [flapsOpen, setFlapsOpen] = useState(false);
  const [contentEmerged, setContentEmerged] = useState(false);

  useEffect(() => {
    if (!courierId) {
      setFlapsOpen(false);
      setContentEmerged(false);
      return;
    }

    if (prefersReducedMotion) {
      setFlapsOpen(true);
      setContentEmerged(true);
      return;
    }

    setFlapsOpen(false);
    setContentEmerged(false);
    const t1 = window.setTimeout(() => setFlapsOpen(true), 120);
    const t2 = window.setTimeout(() => setContentEmerged(true), 320);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [courierId, prefersReducedMotion]);

  useEffect(() => {
    if (!courierId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [courierId, onClose]);

  if (!courierId) return null;

  const courier = db.couriers.find((c) => c.id === courierId);
  if (!courier) return null;

  const sender = db.customers.find((u) => u.id === courier.senderId);
  const receiver = db.customers.find((u) => u.id === courier.receiverId);
  const shipment = db.shipments.find((s) => s.courierId === courier.id);
  const tracking = db.tracking.find((t) => t.courierId === courier.id);
  const payment = db.payments.find((p) => p.courierId === courier.id);
  const delivery = db.deliveries.find((d) => d.courierId === courier.id);
  const staff = delivery ? db.deliveryStaff.find((st) => st.id === delivery.staffId) : undefined;

  const status: TrackingStage = tracking?.status || 'Booking Confirmed';
  const isDelivered = status === 'Delivered';
  const invoiceAmount = payment?.amount ?? Math.max(450, Math.round(courier.weight * 320));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1917]/55"
      role="dialog"
      aria-modal="true"
      aria-label={`Shipment details for ${courier.id}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.22 }}
        className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-stone-200 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-900 p-5 sm:p-7 shadow-2xl"
      >
        {/* Top Bar */}
        <div className="flex items-start justify-between gap-4 border-b border-stone-200 dark:border-slate-800 pb-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#C96B2B]">
              Parcel Inspection · {shipment?.id || 'DISPATCH'}
            </p>
            <h2 className="font-display text-xl font-bold text-[#1C1917] dark:text-white mt-0.5">
              Consignment {courier.id}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close parcel modal"
            className="rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1.5 text-stone-500 hover:text-[#1C1917] dark:hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body: 3D Opening Box + Emerging Shipment, Tracking & Invoice */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Left: Realistic 3D Cardboard Box Opening */}
          <div className="md:col-span-5 flex flex-col items-center justify-center py-4">
            <div className="pkg-perspective">
              <motion.div
                animate={{ rotateX: -18, rotateY: 16 }}
                transition={{ type: 'spring', stiffness: 160, damping: 20 }}
                className="pkg-preserve-3d relative h-[150px] w-[190px]"
              >
                {/* Dark Recessed Interior */}
                <div
                  style={{
                    width: 186,
                    height: 132,
                    left: 2,
                    top: 9,
                    transform: 'rotateX(90deg) translateZ(-60px)',
                  }}
                  className="absolute bg-[#4D341E]"
                />
                <div
                  style={{
                    width: 188,
                    height: 146,
                    left: 1,
                    top: 2,
                    transform: 'translateZ(-66px)',
                  }}
                  className="absolute bg-gradient-to-b from-[#3B2614] to-[#634326]"
                />

                {/* Back / Left / Right / Bottom Faces */}
                <div
                  style={{ transform: 'translateZ(-68px) rotateY(180deg)' }}
                  className="pkg-kraft-side absolute inset-0 rounded-[2px] border border-[#8A633C]"
                />
                <div
                  style={{
                    width: 136,
                    height: 150,
                    left: 27,
                    transform: 'rotateY(-90deg) translateZ(95px)',
                  }}
                  className="pkg-kraft-side absolute top-0 rounded-[2px] border border-[#8A633C]"
                />
                <div
                  style={{
                    width: 136,
                    height: 150,
                    left: 27,
                    transform: 'rotateY(90deg) translateZ(95px)',
                  }}
                  className="pkg-kraft-side absolute top-0 rounded-[2px] border border-[#8A633C] brightness-95"
                />
                <div
                  style={{
                    width: 190,
                    height: 136,
                    top: 7,
                    transform: 'rotateX(-90deg) translateZ(75px)',
                  }}
                  className="absolute left-0 bg-[#7A5634]"
                />

                {/* Front Face + Label */}
                <div
                  style={{ transform: 'translateZ(68px)' }}
                  className="pkg-kraft-surface absolute inset-0 flex flex-col justify-between rounded-[2px] border border-[#966E46] p-3"
                >
                  <div className="pkg-tape-texture mx-auto -mt-3 h-4 w-10 border-x border-b border-[#AE8653]/60" />
                  <div className="mx-auto w-[150px] rounded-[2px] border border-stone-300 bg-[#FDFCF9] p-2 shadow-xs">
                    <div className="flex items-center justify-between border-b border-stone-200 pb-1">
                      <span className="font-display text-[9px] font-bold text-[#1C1917]">
                        SwiftShip
                      </span>
                      <span className="font-mono text-[8px] font-bold text-[#C96B2B]">
                        {courier.weight} KG
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs font-extrabold text-[#1C1917]">
                      {courier.id}
                    </p>
                    <p className="text-[8px] text-stone-500">
                      {shipment?.sourceCity || 'Mumbai'} → {shipment?.destinationCity || 'Pune'}
                    </p>
                  </div>
                  <div className="flex justify-between font-mono text-[7px] text-[#4A3219]/70">
                    <span>↑↑ THIS SIDE UP</span>
                    <span>{shipment?.id || 'SHP'}</span>
                  </div>
                </div>

                {/* 4 Animated Top Flaps */}
                {/* Back Flap */}
                <div
                  style={{ width: 190, height: 68, left: 0, top: 0, transform: 'translateZ(-68px)' }}
                  className="pkg-preserve-3d absolute"
                >
                  <motion.div
                    style={{ transformOrigin: 'top center' }}
                    initial={false}
                    animate={{ rotateX: flapsOpen ? 210 : 90 }}
                    transition={{ type: 'spring', stiffness: 150, damping: 18 }}
                    className="pkg-kraft-flap h-full w-full border border-[#966E46]"
                  />
                </div>
                {/* Left Flap */}
                <div
                  style={{
                    width: 136,
                    height: 64,
                    left: 27,
                    top: 0,
                    transform: 'rotateY(-90deg) translateZ(95px)',
                  }}
                  className="pkg-preserve-3d absolute"
                >
                  <motion.div
                    style={{ transformOrigin: 'top center' }}
                    initial={false}
                    animate={{ rotateX: flapsOpen ? -215 : -90 }}
                    transition={{ type: 'spring', stiffness: 150, damping: 18 }}
                    className="pkg-kraft-flap h-full w-full border border-[#966E46]"
                  />
                </div>
                {/* Right Flap */}
                <div
                  style={{
                    width: 136,
                    height: 64,
                    left: 27,
                    top: 0,
                    transform: 'rotateY(90deg) translateZ(95px)',
                  }}
                  className="pkg-preserve-3d absolute"
                >
                  <motion.div
                    style={{ transformOrigin: 'top center' }}
                    initial={false}
                    animate={{ rotateX: flapsOpen ? -215 : -90 }}
                    transition={{ type: 'spring', stiffness: 150, damping: 18 }}
                    className="pkg-kraft-flap h-full w-full border border-[#966E46]"
                  />
                </div>
                {/* Front Flap */}
                <div
                  style={{ width: 190, height: 68, left: 0, top: 0, transform: 'translateZ(68px)' }}
                  className="pkg-preserve-3d absolute"
                >
                  <motion.div
                    style={{ transformOrigin: 'top center' }}
                    initial={false}
                    animate={{ rotateX: flapsOpen ? -224 : -90 }}
                    transition={{ type: 'spring', stiffness: 150, damping: 18 }}
                    className="pkg-kraft-flap h-full w-full border border-[#966E46]"
                  />
                </div>
              </motion.div>
            </div>
            <div className="mt-5 h-3 w-44 rounded-full bg-[#1C1917]/15 blur-sm" />
            <p className="mt-2 font-mono text-[11px] text-stone-500 dark:text-slate-400">
              {flapsOpen ? 'Package Unsealed' : 'Opening Package...'}
            </p>
          </div>

          {/* Right: Emerged Details, Tracking & Invoice Inside Package */}
          <div className="md:col-span-7">
            <AnimatePresence>
              {contentEmerged && (
                <motion.div
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, x: -36, y: 24, scale: 0.9 }
                  }
                  animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 190, damping: 22 }}
                  className="space-y-4 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-5 shadow-md"
                >
                  {/* Status Header + DELIVERED Stamp */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-stone-200 dark:border-slate-700 pb-3">
                    <div>
                      <span className="text-[11px] font-medium text-stone-400">
                        Tracking Status
                      </span>
                      <div className="mt-0.5">
                        <StatusText status={status} />
                      </div>
                    </div>
                    {isDelivered && <DeliveryStamp label="DELIVERED" size="md" />}
                  </div>

                  {/* Shipment & Route Details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg bg-[#FAF9F6] dark:bg-slate-900/60 p-3 border border-stone-200/70 dark:border-slate-700">
                      <span className="inline-flex items-center gap-1 font-semibold text-stone-500">
                        <User className="h-3 w-3 text-[#C96B2B]" />
                        Sender
                      </span>
                      <p className="mt-1 font-semibold text-[#1C1917] dark:text-white">
                        {sender?.name || courier.senderId}
                      </p>
                      <p className="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
                        {sender?.address || shipment?.sourceCity}
                      </p>
                    </div>

                    <div className="rounded-lg bg-[#FAF9F6] dark:bg-slate-900/60 p-3 border border-stone-200/70 dark:border-slate-700">
                      <span className="inline-flex items-center gap-1 font-semibold text-stone-500">
                        <User className="h-3 w-3 text-[#C96B2B]" />
                        Receiver
                      </span>
                      <p className="mt-1 font-semibold text-[#1C1917] dark:text-white">
                        {receiver?.name || courier.receiverId}
                      </p>
                      <p className="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
                        {receiver?.address || shipment?.destinationCity}
                      </p>
                    </div>
                  </div>

                  {/* Tracking Info */}
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="flex items-center gap-1 text-stone-400">
                        <MapPin className="h-3 w-3 text-[#C96B2B]" />
                        Current Location
                      </span>
                      <p className="mt-0.5 font-medium text-[#1C1917] dark:text-slate-100">
                        {tracking?.currentLocation || `${shipment?.sourceCity || 'Mumbai'} Hub`}
                      </p>
                    </div>
                    <div>
                      <span className="flex items-center gap-1 text-stone-400">
                        <Calendar className="h-3 w-3 text-stone-400" />
                        Delivery Date
                      </span>
                      <p className="mt-0.5 font-mono font-medium text-[#1C1917] dark:text-slate-100 tabular-nums">
                        {formatDisplayDate(shipment?.deliveryDate || courier.bookingDate)}
                      </p>
                    </div>
                  </div>

                  {/* Invoice Summary Enclosed Inside Box */}
                  <div className="rounded-lg border border-stone-200 dark:border-slate-700 bg-[#FDFCF9] dark:bg-slate-900/70 p-3.5 text-xs">
                    <div className="flex items-center justify-between border-b border-stone-200 dark:border-slate-700 pb-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#1C1917] dark:text-white">
                        <Receipt className="h-3.5 w-3.5 text-[#C96B2B]" />
                        Enclosed Freight Invoice ({payment?.id || 'INV-AUTO'})
                      </span>
                      <span className="font-mono font-bold text-sm text-[#1C1917] dark:text-white tabular-nums">
                        {formatINR(invoiceAmount)}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500">
                      <span>Payment: {payment?.paymentMode || 'UPI'}</span>
                      <span className="inline-flex items-center gap-1">
                        <Truck className="h-3 w-3" />
                        Staff: {staff ? staff.name : 'Hub Assigned'}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                    {!isDelivered ? (
                      <button
                        type="button"
                        onClick={() => onMarkDelivered(courier.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#C2410C]/40 bg-[#FFF7ED] px-3.5 py-2 text-xs font-bold text-[#C2410C] hover:bg-orange-100/70 transition-colors"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark Delivered
                      </button>
                    ) : (
                      <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        Stamped on {tracking?.updateTime || courier.bookingDate}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        navigate(`/tracking?courier=${encodeURIComponent(courier.id)}`);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C1917] dark:bg-[#C96B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition-colors"
                    >
                      <span>Open Live Tracker</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
