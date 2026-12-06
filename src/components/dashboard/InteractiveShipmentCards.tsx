import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { DatabaseState, TrackingStage } from '../../types/courier';
import { formatDisplayDate, formatINR } from '../../utils/formatters';
import { DeliveryStamp } from './DeliveryStamp';
import { StatusText } from '../ui/StatusText';

interface InteractiveShipmentCardsProps {
  db: DatabaseState;
  onSelectShipment: (courierId: string) => void;
}

export const InteractiveShipmentCards: React.FC<InteractiveShipmentCardsProps> = ({
  db,
  onSelectShipment,
}) => {
  const prefersReducedMotion = useReducedMotion();

  const cards = db.couriers.slice(0, 6).map((c) => {
    const sender = db.customers.find((u) => u.id === c.senderId);
    const receiver = db.customers.find((u) => u.id === c.receiverId);
    const shipment = db.shipments.find((s) => s.courierId === c.id);
    const tracking = db.tracking.find((t) => t.courierId === c.id);
    const payment = db.payments.find((p) => p.courierId === c.id);
    const status: TrackingStage = tracking?.status || 'Booking Confirmed';

    return {
      courierId: c.id,
      senderName: sender?.name || c.senderId,
      receiverName: receiver?.name || c.receiverId,
      sourceCity: shipment?.sourceCity || 'Mumbai',
      destinationCity: shipment?.destinationCity || 'Pune',
      bookingDate: c.bookingDate,
      weight: c.weight,
      amount: payment?.amount ?? Math.round(c.weight * 320),
      status,
    };
  });

  return (
    <section aria-label="Interactive shipment cards" className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-base sm:text-lg font-bold text-[#1C1917] dark:text-white">
            Active Consignment Parcels
          </h3>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Click any parcel card to unseal its box and view full tracking &amp; invoice details.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pkg-perspective">
        {cards.map((card, idx) => {
          const isDelivered = card.status === 'Delivered';
          return (
            <motion.button
              key={card.courierId}
              type="button"
              onClick={() => onSelectShipment(card.courierId)}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.28,
                delay: prefersReducedMotion ? 0 : idx * 0.045,
                ease: 'easeOut',
              }}
              whileHover={
                prefersReducedMotion
                  ? undefined
                  : {
                      y: -5,
                      rotateX: 2,
                      rotateY: -2,
                    }
              }
              className="group relative flex flex-col justify-between rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-left shadow-[0_2px_10px_rgba(28,25,23,0.03)] hover:border-stone-300 hover:shadow-[0_14px_30px_rgba(28,25,23,0.08)] transition-shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C96B2B]"
            >
              {/* Top Row: Mini Cardboard Box + Courier ID + Status/Stamp */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <svg
                    width="44"
                    height="40"
                    viewBox="0 0 74 68"
                    fill="none"
                    aria-hidden="true"
                    className="shrink-0 transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3"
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
                  </svg>

                  <div>
                    <span className="font-mono text-xs font-bold text-[#C96B2B]">
                      {card.courierId}
                    </span>
                    <p className="font-display text-sm font-bold text-[#1C1917] dark:text-white mt-0.5">
                      {card.sourceCity} → {card.destinationCity}
                    </p>
                  </div>
                </div>

                {isDelivered ? (
                  <DeliveryStamp label="DELIVERED" size="sm" />
                ) : (
                  <StatusText status={card.status} />
                )}
              </div>

              {/* Middle Row: Sender & Receiver */}
              <div className="mt-4 grid grid-cols-2 gap-2 border-y border-stone-100 dark:border-slate-800 py-3 text-xs">
                <div className="min-w-0">
                  <span className="block text-[10px] uppercase tracking-wider text-stone-400">
                    Sender
                  </span>
                  <span className="mt-0.5 block font-medium text-[#1C1917] dark:text-slate-200 truncate">
                    {card.senderName}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="block text-[10px] uppercase tracking-wider text-stone-400">
                    Receiver
                  </span>
                  <span className="mt-0.5 block font-medium text-[#1C1917] dark:text-slate-200 truncate">
                    {card.receiverName}
                  </span>
                </div>
              </div>

              {/* Footer Row */}
              <div className="mt-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3 font-mono text-stone-500 dark:text-slate-400 tabular-nums">
                  <span>{formatDisplayDate(card.bookingDate)}</span>
                  <span>·</span>
                  <span className="font-semibold text-[#1C1917] dark:text-white">
                    {formatINR(card.amount)}
                  </span>
                </div>

                <span className="inline-flex items-center gap-1 font-semibold text-[#C96B2B] group-hover:underline">
                  Open Box
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
};
