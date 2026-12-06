import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, CheckCircle2, MapPin, ScanLine, X } from 'lucide-react';
import { DatabaseState } from '../../types/courier';
import { formatDisplayDate } from '../../utils/formatters';
import { StatusText } from '../ui/StatusText';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  db: DatabaseState;
  initialCourierId?: string;
  onScanSuccess?: (courierId: string) => void;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  db,
  initialCourierId,
  onScanSuccess,
}) => {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const [selectedId, setSelectedId] = useState(
    initialCourierId || db.couriers[0]?.id || 'SWF-8001'
  );
  const [scanning, setScanning] = useState(false);
  const [scannedId, setScannedId] = useState<string | null>(null);
  const [scanError, setScanError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSelectedId(initialCourierId || db.couriers[0]?.id || 'SWF-8001');
      setScanning(false);
      setScannedId(null);
      setScanError('');
    }
  }, [isOpen, initialCourierId, db.couriers]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const scannedDetails = useMemo(() => {
    if (!scannedId) return null;
    const courier = db.couriers.find(
      (c) => c.id.toUpperCase() === scannedId.trim().toUpperCase()
    );
    if (!courier) return null;
    const sender = db.customers.find((u) => u.id === courier.senderId);
    const receiver = db.customers.find((u) => u.id === courier.receiverId);
    const shipment = db.shipments.find((s) => s.courierId === courier.id);
    const tracking = db.tracking.find((t) => t.courierId === courier.id);
    return { courier, sender, receiver, shipment, tracking };
  }, [db, scannedId]);

  const handleStartScan = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = selectedId.trim().toUpperCase();
    if (!cleaned) {
      setScanError('Enter or select a Courier ID to scan.');
      return;
    }
    setScanError('');
    setScannedId(null);
    setScanning(true);

    const delay = prefersReducedMotion ? 150 : 1250;
    window.setTimeout(() => {
      setScanning(false);
      const found = db.couriers.find((c) => c.id.toUpperCase() === cleaned);
      if (!found) {
        setScanError(`No parcel barcode matched "${cleaned}" in SwiftShip records.`);
        return;
      }
      setScannedId(found.id);
      onScanSuccess?.(found.id);
    }, delay);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1917]/55"
      role="dialog"
      aria-modal="true"
      aria-label="SwiftShip Barcode Scanner"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-lg rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-stone-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FAF9F6] dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-[#C96B2B]">
              <ScanLine className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-[#1C1917] dark:text-white">
                Airway Bill Barcode Scanner
              </h2>
              <p className="text-xs text-stone-500 dark:text-slate-400">
                Scan a parcel barcode to verify consignment and routing details.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close barcode scanner"
            className="rounded-lg border border-stone-200 dark:border-slate-700 p-1.5 text-stone-500 hover:text-[#1C1917] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Barcode Selector & Scan Trigger */}
        <form onSubmit={handleStartScan} className="mt-4 space-y-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <select
              aria-label="Select barcode preset"
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setScannedId(null);
                setScanError('');
              }}
              className="flex-1 rounded-lg border border-stone-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800 px-3 py-2 font-mono text-xs font-semibold text-[#1C1917] dark:text-slate-100 focus:border-[#C96B2B] focus:outline-none"
            >
              {db.couriers.slice(0, 10).map((c) => {
                const shp = db.shipments.find((s) => s.courierId === c.id);
                return (
                  <option key={c.id} value={c.id}>
                    {c.id} — {shp ? `${shp.sourceCity} → ${shp.destinationCity}` : 'Parcel'}
                  </option>
                );
              })}
            </select>
            <button
              type="submit"
              disabled={scanning}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1C1917] dark:bg-[#C96B2B] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <ScanLine className="h-3.5 w-3.5" />
              {scanning ? 'Scanning...' : 'Start Scan'}
            </button>
          </div>

          {/* Realistic Thermal Barcode Label Viewport */}
          <div className="relative overflow-hidden rounded-xl border border-stone-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800/70 p-6">
            <div className="mx-auto max-w-[300px] rounded-md border border-stone-300 bg-[#FDFCF9] p-4 shadow-xs text-center">
              <div className="flex items-center justify-between border-b border-stone-200 pb-1.5 text-[10px]">
                <span className="font-display font-bold text-[#1C1917]">SWIFTSHIP AWB</span>
                <span className="font-mono font-semibold text-[#C96B2B]">
                  {selectedId || 'SWF-8001'}
                </span>
              </div>

              {/* Realistic Barcode Graphic */}
              <svg viewBox="0 0 220 46" className="mx-auto mt-3 h-12 w-full" aria-hidden="true">
                <g fill="#1C1917">
                  {[
                    0, 5, 9, 14, 21, 25, 31, 36, 40, 46, 52, 57, 62, 69, 73, 79, 85, 90, 96, 102,
                    107, 113, 118, 124, 130, 136, 141, 147, 153, 159, 165, 170, 176, 182, 188, 194,
                    200, 206, 212, 216,
                  ].map((x, idx) => (
                    <rect
                      key={x}
                      x={x}
                      y={0}
                      width={idx % 3 === 0 ? 3.5 : idx % 2 === 0 ? 2.2 : 1.3}
                      height={46}
                    />
                  ))}
                </g>
              </svg>
              <p className="mt-1.5 font-mono text-[11px] tracking-[0.25em] text-[#1C1917]">
                *{selectedId || 'SWF-8001'}*
              </p>
            </div>

            {/* Animated Laser Scan Line */}
            {scanning && !prefersReducedMotion && (
              <motion.div
                initial={{ top: '14%' }}
                animate={{ top: ['14%', '82%', '14%'] }}
                transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
                className="pointer-events-none absolute inset-x-8 h-0.5 bg-[#C2410C] shadow-[0_0_8px_rgba(194,65,12,0.75)]"
              />
            )}

            {/* Corner Scanner Viewfinder Brackets */}
            <span className="pointer-events-none absolute left-3 top-3 h-4 w-4 border-l-2 border-t-2 border-[#C96B2B]" />
            <span className="pointer-events-none absolute right-3 top-3 h-4 w-4 border-r-2 border-t-2 border-[#C96B2B]" />
            <span className="pointer-events-none absolute left-3 bottom-3 h-4 w-4 border-l-2 border-b-2 border-[#C96B2B]" />
            <span className="pointer-events-none absolute right-3 bottom-3 h-4 w-4 border-r-2 border-b-2 border-[#C96B2B]" />
          </div>
        </form>

        {/* Loading Skeleton while scanning */}
        {scanning && (
          <div className="mt-4 space-y-2 rounded-xl border border-stone-200 dark:border-slate-700 p-4 animate-pulse">
            <div className="h-3.5 w-1/3 rounded bg-stone-200 dark:bg-slate-700" />
            <div className="h-3 w-2/3 rounded bg-stone-200 dark:bg-slate-700" />
            <div className="h-3 w-1/2 rounded bg-stone-200 dark:bg-slate-700" />
          </div>
        )}

        {scanError && (
          <p role="alert" className="mt-3 text-xs font-medium text-red-600">
            {scanError}
          </p>
        )}

        {/* Scanned Shipment Result */}
        <AnimatePresence>
          {scannedDetails && !scanning && (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-4"
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-emerald-200/70 dark:border-emerald-900/40">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Barcode Verified · {scannedDetails.courier.id}
                </span>
                <StatusText status={scannedDetails.tracking?.status || 'Booking Confirmed'} />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-stone-500">Sender → Receiver</span>
                  <p className="mt-0.5 font-semibold text-[#1C1917] dark:text-white">
                    {scannedDetails.sender?.name || scannedDetails.courier.senderId} →{' '}
                    {scannedDetails.receiver?.name || scannedDetails.courier.receiverId}
                  </p>
                </div>
                <div>
                  <span className="text-stone-500">Destination &amp; Weight</span>
                  <p className="mt-0.5 font-semibold text-[#1C1917] dark:text-white">
                    {scannedDetails.shipment?.destinationCity || 'Pune'} ·{' '}
                    {scannedDetails.courier.weight} kg
                  </p>
                </div>
                <div>
                  <span className="flex items-center gap-1 text-stone-500">
                    <MapPin className="h-3 w-3 text-[#C96B2B]" />
                    Last Scan
                  </span>
                  <p className="mt-0.5 font-medium text-[#1C1917] dark:text-slate-200">
                    {scannedDetails.tracking?.currentLocation || 'Origin Hub'}
                  </p>
                </div>
                <div>
                  <span className="text-stone-500">Est. Delivery</span>
                  <p className="mt-0.5 font-mono font-medium text-[#1C1917] dark:text-slate-200">
                    {formatDisplayDate(
                      scannedDetails.shipment?.deliveryDate || scannedDetails.courier.bookingDate
                    )}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate(`/tracking?courier=${encodeURIComponent(scannedDetails.courier.id)}`);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C1917] dark:bg-[#C96B2B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition-colors"
                >
                  <span>View Full Journey</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
