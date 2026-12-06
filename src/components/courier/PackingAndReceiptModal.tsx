import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, Download, Printer, X } from 'lucide-react';
import { formatDisplayDate, formatINR } from '../../utils/formatters';

export interface ReceiptPayload {
  shipmentId: string;
  courierId: string;
  senderName: string;
  receiverName: string;
  sourceCity: string;
  destinationCity: string;
  amount: number;
  weight: number;
  bookingDate: string;
}

interface PackingAndReceiptModalProps {
  payload: ReceiptPayload | null;
  onClose: () => void;
}

type ModalStage = 'packing' | 'receipt';

export const PackingAndReceiptModal: React.FC<PackingAndReceiptModalProps> = ({
  payload,
  onClose,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [stage, setStage] = useState<ModalStage>('packing');
  const [packStep, setPackStep] = useState<0 | 1 | 2 | 3>(0);

  useEffect(() => {
    if (!payload) return;
    if (prefersReducedMotion) {
      setStage('receipt');
      return;
    }

    setStage('packing');
    setPackStep(0);
    // 0: parcel drops in; 1: flaps fold; 2: tape seals; 3: label attaches -> then receipt
    const t1 = window.setTimeout(() => setPackStep(1), 350);
    const t2 = window.setTimeout(() => setPackStep(2), 760);
    const t3 = window.setTimeout(() => setPackStep(3), 1180);
    const t4 = window.setTimeout(() => setStage('receipt'), 1950);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [payload, prefersReducedMotion]);

  if (!payload) return null;

  const handleDownloadReceipt = () => {
    const content = [
      '========================================',
      '           SWIFTSHIP COURIER            ',
      '        OFFICIAL DISPATCH RECEIPT       ',
      '========================================',
      `Shipment ID   : ${payload.shipmentId}`,
      `Courier ID    : ${payload.courierId}`,
      `Booking Date  : ${formatDisplayDate(payload.bookingDate)}`,
      '----------------------------------------',
      `Sender        : ${payload.senderName}`,
      `Receiver      : ${payload.receiverName}`,
      `Route         : ${payload.sourceCity} -> ${payload.destinationCity}`,
      `Weight        : ${payload.weight} kg`,
      '----------------------------------------',
      `Total Paid    : ${formatINR(payload.amount)}`,
      '========================================',
      'Thank you for shipping with SwiftShip.',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', `swiftship-receipt-${payload.shipmentId}.txt`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrintReceipt = () => {
    const win = window.open('', '_blank', 'width=440,height=640');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>SwiftShip Receipt - ${payload.shipmentId}</title>
          <style>
            body { font-family: monospace; padding: 24px; color: #1C1917; max-width: 340px; margin: auto; }
            h2 { margin: 0 0 4px; font-size: 18px; }
            .sub { color: #57534E; font-size: 12px; margin-bottom: 16px; }
            .line { border-top: 1px dashed #A8A29E; margin: 12px 0; }
            .row { display: flex; justify-content: space-between; font-size: 12px; margin: 6px 0; }
            .total { font-size: 15px; font-weight: bold; }
          </style>
        </head>
        <body>
          <h2>SWIFTSHIP COURIER</h2>
          <div class="sub">Official Dispatch Receipt</div>
          <div class="line"></div>
          <div class="row"><span>Shipment ID:</span><strong>${payload.shipmentId}</strong></div>
          <div class="row"><span>Courier ID:</span><strong>${payload.courierId}</strong></div>
          <div class="row"><span>Date:</span><span>${formatDisplayDate(payload.bookingDate)}</span></div>
          <div class="line"></div>
          <div class="row"><span>Sender:</span><span>${payload.senderName}</span></div>
          <div class="row"><span>Receiver:</span><span>${payload.receiverName}</span></div>
          <div class="row"><span>Destination:</span><strong>${payload.destinationCity}</strong></div>
          <div class="row"><span>Weight:</span><span>${payload.weight} kg</span></div>
          <div class="line"></div>
          <div class="row total"><span>Total Amount:</span><span>${formatINR(payload.amount)}</span></div>
          <div class="line"></div>
          <p style="font-size:11px;text-align:center;color:#57534E;">Thank you for choosing SwiftShip.</p>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1917]/60"
      role="dialog"
      aria-modal="true"
      aria-label="Shipment packing and receipt printer"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md rounded-2xl border border-stone-200 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-900 p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-stone-200 dark:border-slate-800 pb-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#C96B2B]">
              {stage === 'packing' ? 'Step 1 · Automated Packing' : 'Step 2 · Thermal Receipt Printer'}
            </p>
            <h2 className="font-display text-lg font-bold text-[#1C1917] dark:text-white mt-0.5">
              {stage === 'packing' ? 'Packing & Sealing Parcel' : 'Shipment Receipt Ready'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1.5 text-stone-500 hover:text-[#1C1917]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <AnimatePresence mode="wait">
          {stage === 'packing' ? (
            /* === STAGE 1: PACKING, TAPING & LABELLING ANIMATION === */
            <motion.div
              key="packing-stage"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -10 }}
              className="py-6 flex flex-col items-center text-center"
            >
              <div className="relative flex h-48 w-64 items-center justify-center rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800/70">
                {/* Inner Item Dropping into Box (Step 0) */}
                <motion.div
                  initial={{ y: -44, opacity: 1, scale: 0.9 }}
                  animate={
                    packStep >= 1
                      ? { y: 16, opacity: 0, scale: 0.7 }
                      : { y: -6, opacity: 1, scale: 1 }
                  }
                  transition={{ duration: 0.35 }}
                  className="absolute top-6 z-0 h-10 w-16 rounded border border-stone-300 bg-[#EFECE6] shadow-xs flex items-center justify-center font-mono text-[9px] text-stone-600"
                >
                  PARCEL
                </motion.div>

                {/* Cardboard Box Front */}
                <div className="relative z-10 mt-8 h-24 w-36 rounded-[3px] border border-[#8A633C] pkg-kraft-surface shadow-md flex items-center justify-center">
                  {/* Left & Right Top Flaps Folding Shut (Step 1+) */}
                  <motion.div
                    style={{ transformOrigin: 'bottom left' }}
                    initial={{ rotateZ: -42 }}
                    animate={{ rotateZ: packStep >= 1 ? 0 : -42 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 18 }}
                    className="absolute -top-4 left-0 h-4 w-1/2 border border-[#8A633C] pkg-kraft-flap"
                  />
                  <motion.div
                    style={{ transformOrigin: 'bottom right' }}
                    initial={{ rotateZ: 42 }}
                    animate={{ rotateZ: packStep >= 1 ? 0 : 42 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 18 }}
                    className="absolute -top-4 right-0 h-4 w-1/2 border border-[#8A633C] pkg-kraft-flap"
                  />

                  {/* Packing Tape Sweeping Across Top Seam (Step 2+) */}
                  {packStep >= 2 && (
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: '100%' }}
                      transition={{ duration: 0.34, ease: 'easeOut' }}
                      className="pkg-tape-texture absolute -top-4 left-0 h-4 border-y border-[#AE8653]/70"
                    />
                  )}

                  {/* Shipping Label Stamping Onto Box Front (Step 3) */}
                  {packStep >= 3 && (
                    <motion.div
                      initial={{ scale: 1.45, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                      className="rounded-[2px] border border-stone-300 bg-[#FDFCF9] px-2.5 py-1.5 text-left shadow-xs"
                    >
                      <p className="font-display text-[9px] font-bold text-[#1C1917]">
                        SWIFTSHIP
                      </p>
                      <p className="font-mono text-[10px] font-extrabold text-[#C96B2B]">
                        {payload.shipmentId}
                      </p>
                      <p className="text-[8px] text-stone-500">
                        TO: {payload.destinationCity.toUpperCase()}
                      </p>
                    </motion.div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs font-medium text-stone-600 dark:text-slate-300">
                <span className="h-2 w-2 rounded-full bg-[#C96B2B] animate-pulse" />
                <span>
                  {packStep === 0 && 'Placing items into corrugated box...'}
                  {packStep === 1 && 'Closing cardboard flaps...'}
                  {packStep === 2 && 'Applying kraft packing tape...'}
                  {packStep === 3 && 'Affixing thermal shipping label...'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setStage('receipt')}
                className="mt-4 text-xs font-semibold text-[#C96B2B] hover:underline"
              >
                Skip to Receipt Printer →
              </button>
            </motion.div>
          ) : (
            /* === STAGE 2: THERMAL RECEIPT PRINTER === */
            <motion.div
              key="receipt-stage"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="pt-5 flex flex-col items-center"
            >
              {/* Compact Thermal Printer Body */}
              <div className="w-full max-w-[320px] rounded-t-xl border border-stone-300 dark:border-slate-700 bg-[#292524] px-5 pt-4 pb-3 text-white shadow-md">
                <div className="flex items-center justify-between text-[10px] font-mono text-stone-300">
                  <span>SWIFTSHIP THERMAL-PRO</span>
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    READY
                  </span>
                </div>
                {/* Paper Feed Slot */}
                <div className="mt-3 h-2 w-full rounded-full bg-[#0C0A09] border border-stone-700" />
              </div>

              {/* Perforated Thermal Paper Receipt Sliding Out of Printer Slot */}
              <div className="w-full max-w-[296px] overflow-hidden -mt-1">
                <motion.div
                  initial={prefersReducedMotion ? false : { y: -220 }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  className="rounded-b-lg border-x border-b border-stone-300 bg-[#FFFDF9] p-5 text-[#1C1917] shadow-[0_10px_24px_rgba(28,25,23,0.12)]"
                >
                  <div className="flex items-center justify-between border-b border-dashed border-stone-300 pb-2.5">
                    <div>
                      <p className="font-display text-sm font-extrabold tracking-tight">
                        SwiftShip
                      </p>
                      <p className="font-mono text-[10px] text-stone-500">
                        FREIGHT RECEIPT
                      </p>
                    </div>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  </div>

                  <dl className="mt-3 space-y-1.5 font-mono text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-stone-500">Shipment ID</dt>
                      <dd className="font-bold text-[#C96B2B]">{payload.shipmentId}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-stone-500">Courier ID</dt>
                      <dd className="font-semibold">{payload.courierId}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-stone-500">Sender</dt>
                      <dd className="truncate max-w-[155px] font-sans font-medium">
                        {payload.senderName}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-stone-500">Receiver</dt>
                      <dd className="truncate max-w-[155px] font-sans font-medium">
                        {payload.receiverName}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-stone-500">Destination</dt>
                      <dd className="font-sans font-semibold">{payload.destinationCity}</dd>
                    </div>
                    <div className="flex justify-between gap-2 border-t border-dashed border-stone-300 pt-2 mt-2 text-sm">
                      <dt className="font-semibold">Amount</dt>
                      <dd className="font-bold tabular-nums">{formatINR(payload.amount)}</dd>
                    </div>
                  </dl>
                </motion.div>
              </div>

              {/* Print / Download Actions */}
              <div className="mt-5 flex w-full flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={handlePrintReceipt}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-[#1C1917] dark:text-slate-100 hover:bg-stone-50 transition-colors"
                >
                  <Printer className="h-3.5 w-3.5 text-[#C96B2B]" />
                  Print Receipt
                </button>
                <button
                  type="button"
                  onClick={handleDownloadReceipt}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1C1917] dark:bg-[#C96B2B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Receipt
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
