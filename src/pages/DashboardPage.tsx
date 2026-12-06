import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  UserPlus,
  Search,
  MapPin,
  ScanLine,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { KPI_BASELINE_OFFSETS } from '../data/seedData';
import { TrackingStage } from '../types/courier';
import { formatDisplayDate, generateNextId } from '../utils/formatters';
import { StatusText } from '../components/ui/StatusText';
import { Modal } from '../components/ui/Modal';
import { ParcelKpiCards, ParcelMetricItem } from '../components/dashboard/ParcelKpiCards';
import { LiveDeliveryJourney } from '../components/dashboard/LiveDeliveryJourney';
import { SmartSortingCenter } from '../components/dashboard/SmartSortingCenter';
import { WarehouseConveyor } from '../components/dashboard/WarehouseConveyor';
import { InteractiveShipmentCards } from '../components/dashboard/InteractiveShipmentCards';
import { DeliveryStamp } from '../components/dashboard/DeliveryStamp';
import { ParcelOpeningModal } from '../components/courier/ParcelOpeningModal';
import { BarcodeScannerModal } from '../components/courier/BarcodeScannerModal';
import { PackingAndReceiptModal, ReceiptPayload } from '../components/courier/PackingAndReceiptModal';

interface RecentShipmentRow {
  courierId: string;
  senderName: string;
  receiverName: string;
  destinationCity: string;
  bookingDate: string;
  status: TrackingStage;
}

export const DashboardPage: React.FC = () => {
  const { db, activities, addRecord, updateRecord, addToast } = useApp();
  const navigate = useNavigate();

  const [courierModalOpen, setCourierModalOpen] = useState(false);
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [activeParcelId, setActiveParcelId] = useState<string | null>(null);
  const [receiptPayload, setReceiptPayload] = useState<ReceiptPayload | null>(null);

  // Quick New Courier form state
  const [senderId, setSenderId] = useState(db.customers[0]?.id || '');
  const [receiverId, setReceiverId] = useState(db.customers[1]?.id || '');
  const [sourceCity, setSourceCity] = useState('Mumbai');
  const [destinationCity, setDestinationCity] = useState('Pune');
  const [weight, setWeight] = useState('3.5');
  const [bookingDate, setBookingDate] = useState('2026-12-06');

  // Quick Add Customer form state
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('+91 ');
  const [custEmail, setCustEmail] = useState('');
  const [custAddress, setCustAddress] = useState('');

  const parcelMetrics = useMemo<ParcelMetricItem[]>(() => {
    const inTransitCount = db.tracking.filter(
      (t) =>
        t.status === 'In Transit' ||
        t.status === 'Picked Up' ||
        t.status === 'Arrived at Destination' ||
        t.status === 'Out for Delivery'
    ).length;

    const deliveredCount = db.tracking.filter((t) => t.status === 'Delivered').length;

    const pendingCount = db.deliveries.filter(
      (d) => d.deliveryStatus !== 'Delivered'
    ).length;

    return [
      {
        id: 'bookings',
        title: 'Total Bookings',
        value: KPI_BASELINE_OFFSETS.couriers + db.couriers.length,
        subtitle: `${db.couriers.length} active dispatches in queue`,
        badgeText: 'BOOKED',
        actionLabel: 'View Bookings',
        targetPath: '/couriers',
      },
      {
        id: 'transit',
        title: 'In Transit',
        value: 24 + inTransitCount,
        subtitle: `${inTransitCount} live parcels on corridors`,
        badgeText: 'TRANSIT',
        actionLabel: 'Live Tracking',
        targetPath: '/tracking',
      },
      {
        id: 'delivered',
        title: 'Delivered',
        value: KPI_BASELINE_OFFSETS.deliveredPackages + deliveredCount,
        subtitle: '95.4% on-time Maharashtra SLA',
        badgeText: 'STAMPED',
        actionLabel: 'View Shipments',
        targetPath: '/shipments',
      },
      {
        id: 'pending',
        title: 'Pending Deliveries',
        value: KPI_BASELINE_OFFSETS.pendingDeliveries + pendingCount,
        subtitle: `${pendingCount} scheduled for handoff`,
        badgeText: 'PENDING',
        actionLabel: 'Manage Delivery',
        targetPath: '/deliveries',
      },
    ];
  }, [db]);

  const recentShipments = useMemo<RecentShipmentRow[]>(() => {
    return db.couriers.slice(0, 8).map((c) => {
      const sender = db.customers.find((u) => u.id === c.senderId);
      const receiver = db.customers.find((u) => u.id === c.receiverId);
      const shipment = db.shipments.find((s) => s.courierId === c.id);
      const tracking = db.tracking.find((t) => t.courierId === c.id);

      return {
        courierId: c.id,
        senderName: sender?.name || c.senderId,
        receiverName: receiver?.name || c.receiverId,
        destinationCity: shipment?.destinationCity || 'Pune',
        bookingDate: c.bookingDate,
        status: tracking?.status || 'Booking Confirmed',
      };
    });
  }, [db]);

  const handleUpdateTrackingStage = (courierId: string, nextStatus: TrackingStage) => {
    const existingTrk = db.tracking.find((t) => t.courierId === courierId);
    const shipment = db.shipments.find((s) => s.courierId === courierId);
    const nowTime = '2026-12-06 12:35';

    const nextLocation =
      nextStatus === 'Booking Confirmed'
        ? `${shipment?.sourceCity || 'Mumbai'} Booking Counter`
        : nextStatus === 'Picked Up'
          ? `${shipment?.sourceCity || 'Mumbai'} Pickup Van`
          : nextStatus === 'In Transit'
            ? 'Regional Smart Sorting Center'
            : nextStatus === 'Arrived at Destination'
              ? `${shipment?.destinationCity || 'Pune'} Dispatch Terminal`
              : nextStatus === 'Out for Delivery'
                ? `${shipment?.destinationCity || 'Pune'} Last-Mile Van`
                : `${shipment?.destinationCity || 'Pune'} Recipient Handover`;

    if (existingTrk) {
      updateRecord(
        'tracking',
        existingTrk.id,
        {
          ...existingTrk,
          status: nextStatus,
          currentLocation: nextLocation,
          updateTime: nowTime,
        },
        `${courierId} marked ${nextStatus}`
      );
    } else {
      const newTrkId = generateNextId(
        db.tracking.map((t) => t.id),
        'TRK',
        6001
      );
      addRecord(
        'tracking',
        {
          id: newTrkId,
          courierId,
          status: nextStatus,
          currentLocation: nextLocation,
          updateTime: nowTime,
        },
        `${courierId} set to ${nextStatus}`
      );
    }

    const existingDelivery = db.deliveries.find((d) => d.courierId === courierId);
    if (existingDelivery) {
      const mappedDeliveryStatus =
        nextStatus === 'Delivered'
          ? 'Delivered'
          : nextStatus === 'Out for Delivery'
            ? 'Out for Delivery'
            : 'Scheduled';
      if (existingDelivery.deliveryStatus !== mappedDeliveryStatus) {
        updateRecord('deliveries', existingDelivery.id, {
          ...existingDelivery,
          deliveryStatus: mappedDeliveryStatus,
        });
      }
    }

    if (nextStatus === 'Delivered') {
      addToast('Parcel Delivered', `${courierId} has been stamped DELIVERED.`, 'success');
    }
  };

  const handleQuickCourierSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newCourierId = generateNextId(
      db.couriers.map((c) => c.id),
      'SWF',
      8001
    );
    const newShipmentId = generateNextId(
      db.shipments.map((s) => s.id),
      'SHP',
      5001
    );
    const newTrackingId = generateNextId(
      db.tracking.map((t) => t.id),
      'TRK',
      6001
    );
    const newPaymentId = generateNextId(
      db.payments.map((p) => p.id),
      'PAY',
      9001
    );

    const parsedWeight = parseFloat(weight) || 1;
    const calculatedAmount = Math.max(450, Math.round(parsedWeight * 320));
    const resolvedSender = senderId || db.customers[0]?.id || 'CUST-1001';
    const resolvedReceiver = receiverId || db.customers[1]?.id || 'CUST-1002';

    addRecord(
      'couriers',
      {
        id: newCourierId,
        senderId: resolvedSender,
        receiverId: resolvedReceiver,
        bookingDate,
        weight: parsedWeight,
      },
      `Booked courier ${newCourierId}`
    );

    addRecord(
      'shipments',
      {
        id: newShipmentId,
        courierId: newCourierId,
        sourceCity,
        destinationCity,
        deliveryDate: bookingDate,
      },
      `Created shipment ${newShipmentId}`
    );

    addRecord(
      'tracking',
      {
        id: newTrackingId,
        courierId: newCourierId,
        currentLocation: `${sourceCity} Dispatch Hub`,
        status: 'Booking Confirmed',
        updateTime: `${bookingDate} 10:30`,
      },
      `Initialized tracking ${newTrackingId}`
    );

    addRecord(
      'payments',
      {
        id: newPaymentId,
        courierId: newCourierId,
        amount: calculatedAmount,
        paymentDate: bookingDate,
        paymentMode: 'UPI',
      },
      `Logged freight payment ${newPaymentId}`
    );

    const senderObj = db.customers.find((c) => c.id === resolvedSender);
    const receiverObj = db.customers.find((c) => c.id === resolvedReceiver);

    setCourierModalOpen(false);
    setReceiptPayload({
      shipmentId: newShipmentId,
      courierId: newCourierId,
      senderName: senderObj?.name || resolvedSender,
      receiverName: receiverObj?.name || resolvedReceiver,
      sourceCity,
      destinationCity,
      amount: calculatedAmount,
      weight: parsedWeight,
      bookingDate,
    });
  };

  const handleQuickCustomerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!custName.trim()) return;
    const newId = generateNextId(
      db.customers.map((c) => c.id),
      'CUST',
      1001
    );
    addRecord(
      'customers',
      {
        id: newId,
        name: custName.trim(),
        phone: custPhone.trim(),
        email: custEmail.trim(),
        address: custAddress.trim(),
      },
      `Registered customer ${custName.trim()}`
    );
    setCustName('');
    setCustPhone('+91 ');
    setCustEmail('');
    setCustAddress('');
    setCustomerModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Page Header & Quick Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#1C1917] dark:text-white">
            Dispatch Operations
          </h2>
          <p className="text-sm text-stone-500 dark:text-slate-400 mt-0.5">
            Interactive parcels, warehouse conveyor bays, live routes, and barcode dispatch tools.
          </p>
        </div>

        <div className="swiftship-action-grid flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setCourierModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1C1917] dark:bg-[#C96B2B] px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800 transition-colors shadow-xs whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4 text-[#DFC7A7] dark:text-white" />
            New Courier
          </button>
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-[#1C1917] dark:text-slate-100 hover:border-[#C96B2B] transition-colors whitespace-nowrap shrink-0"
          >
            <ScanLine className="h-4 w-4 text-[#C96B2B]" />
            Scan Barcode
          </button>
          <button
            type="button"
            onClick={() => setCustomerModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-[#1C1917] dark:text-slate-100 hover:bg-stone-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus className="h-4 w-4 text-[#C96B2B]" />
            Add Customer
          </button>
          <button
            type="button"
            onClick={() => navigate('/tracking')}
            className="inline-flex items-center gap-2 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-[#1C1917] dark:text-slate-100 hover:bg-stone-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Search className="h-4 w-4 text-stone-500" />
            Track Shipment
          </button>
        </div>
      </div>

      {/* 1. Interactive 4 Cardboard Parcel KPI Cards */}
      <ParcelKpiCards
        items={parcelMetrics}
        onCardClick={(item) => navigate(item.targetPath)}
      />

      {/* 2. Live Delivery Journey Map + Clickable Traveling Truck */}
      <LiveDeliveryJourney db={db} />

      {/* 3 & 9. Interactive Warehouse Bays & Moving Conveyor Belt */}
      <WarehouseConveyor
        db={db}
        onInspectParcel={(id) => setActiveParcelId(id)}
      />

      {/* 4. Smart Sorting Center Horizontal 6-Stage Progress + DELIVERED Stamp */}
      <SmartSortingCenter db={db} onUpdateStage={handleUpdateTrackingStage} />

      {/* 10. Interactive Shipment Cards (Hover lift/tilt + Click to open parcel) */}
      <InteractiveShipmentCards
        db={db}
        onSelectShipment={(id) => setActiveParcelId(id)}
      />

      {/* 5. Recent Shipments Table + Dispatch Log */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-[0_2px_12px_rgba(28,25,23,0.03)]">
          <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-stone-200/80 dark:border-slate-800">
            <div>
              <h3 className="font-display text-base font-bold text-[#1C1917] dark:text-white">
                Recent Shipments
              </h3>
              <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                Click any shipment to unseal its package and inspect invoice &amp; tracking.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/shipments')}
              className="text-xs font-semibold text-[#C96B2B] hover:underline whitespace-nowrap shrink-0"
            >
              View All Shipments
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200/80 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-800/50 text-xs font-semibold text-stone-500 dark:text-slate-400">
                  <th className="py-3 px-5 whitespace-nowrap">Courier ID</th>
                  <th className="py-3 px-4 whitespace-nowrap">Sender</th>
                  <th className="py-3 px-4 whitespace-nowrap">Receiver</th>
                  <th className="py-3 px-4 whitespace-nowrap">Destination</th>
                  <th className="py-3 px-4 whitespace-nowrap">Booking Date</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-5 whitespace-nowrap text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-slate-800/80 text-sm">
                {recentShipments.map((row) => (
                  <tr
                    key={row.courierId}
                    onClick={() => setActiveParcelId(row.courierId)}
                    className="cursor-pointer hover:bg-[#FAF9F6] dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-5 font-mono text-xs font-bold text-[#C96B2B] whitespace-nowrap">
                      {row.courierId}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#1C1917] dark:text-slate-100 whitespace-nowrap">
                      {row.senderName}
                    </td>
                    <td className="py-3.5 px-4 text-stone-600 dark:text-slate-300 whitespace-nowrap">
                      {row.receiverName}
                    </td>
                    <td className="py-3.5 px-4 text-stone-700 dark:text-slate-300 whitespace-nowrap text-xs font-medium">
                      {row.destinationCity}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-stone-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {formatDisplayDate(row.bookingDate)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {row.status === 'Delivered' ? (
                        <DeliveryStamp label="DELIVERED" size="sm" />
                      ) : (
                        <StatusText status={row.status} />
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveParcelId(row.courierId);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-[#1C1917] dark:text-slate-200 hover:border-[#C96B2B] hover:text-[#C96B2B] transition-colors"
                      >
                        <MapPin className="h-3 w-3" />
                        Open Box
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-4 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col shadow-[0_2px_12px_rgba(28,25,23,0.03)]">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-[#1C1917] dark:text-white">
              Dispatch Log
            </h3>
            <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
              Recent bookings, hub scans, and delivery confirmations
            </p>
          </div>

          <ol className="space-y-4 flex-1">
            {activities.slice(0, 6).map((act, index) => (
              <li key={act.id} className="relative flex gap-3.5">
                {index !== Math.min(activities.length, 6) - 1 && (
                  <span
                    className="absolute left-[7px] top-5 bottom-[-16px] w-px bg-stone-200 dark:bg-slate-800"
                    aria-hidden="true"
                  />
                )}
                <span className="mt-1.5 h-3.5 w-3.5 shrink-0 rounded-full border-2 border-[#C96B2B] bg-white dark:bg-slate-900" />
                <div className="min-w-0 flex-1 pb-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-[#1C1917] dark:text-slate-100 truncate">
                      {act.title}
                    </p>
                    <span className="text-[11px] text-stone-400 whitespace-nowrap shrink-0">
                      {act.timestamp}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {act.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Animation #1: Realistic 3D Parcel Opening Modal (Details + Tracking + Invoice + Stamp) */}
      <ParcelOpeningModal
        courierId={activeParcelId}
        db={db}
        onClose={() => setActiveParcelId(null)}
        onMarkDelivered={(id) => handleUpdateTrackingStage(id, 'Delivered')}
      />

      {/* Animation #4: Barcode Scanner Simulation Modal */}
      <BarcodeScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        db={db}
      />

      {/* Animations #5 & #6: Packing Animation -> Thermal Receipt Printer */}
      <PackingAndReceiptModal
        payload={receiptPayload}
        onClose={() => setReceiptPayload(null)}
      />

      {/* Quick Action Modal: Book New Courier */}
      <Modal
        isOpen={courierModalOpen}
        onClose={() => setCourierModalOpen(false)}
        title="Book New Courier"
        subtitle="Packs the shipment, logs tracking & payment, and prints your thermal receipt."
        size="md"
      >
        <form onSubmit={handleQuickCourierSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1.5">
                Sender (Customer)
              </label>
              <select
                required
                value={senderId}
                onChange={(e) => setSenderId(e.target.value)}
                className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-[#1C1917] dark:text-slate-100 focus:border-[#C96B2B] focus:outline-none"
              >
                {db.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1.5">
                Receiver (Customer)
              </label>
              <select
                required
                value={receiverId}
                onChange={(e) => setReceiverId(e.target.value)}
                className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-[#1C1917] dark:text-slate-100 focus:border-[#C96B2B] focus:outline-none"
              >
                {db.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1.5">
                Source City
              </label>
              <input
                type="text"
                required
                value={sourceCity}
                onChange={(e) => setSourceCity(e.target.value)}
                placeholder="e.g., Mumbai"
                className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-[#1C1917] dark:text-slate-100 focus:border-[#C96B2B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1.5">
                Destination City
              </label>
              <input
                type="text"
                required
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                placeholder="e.g., Pune"
                className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-[#1C1917] dark:text-slate-100 focus:border-[#C96B2B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1.5">
                Weight (kg)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                required
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-[#1C1917] dark:text-slate-100 focus:border-[#C96B2B] focus:outline-none tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1.5">
                Booking Date
              </label>
              <input
                type="date"
                required
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-[#1C1917] dark:text-slate-100 focus:border-[#C96B2B] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-stone-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setCourierModalOpen(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-stone-200 dark:border-slate-700 text-stone-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#1C1917] dark:bg-[#C96B2B] text-white hover:bg-stone-800"
            >
              Confirm &amp; Pack Shipment
            </button>
          </div>
        </form>
      </Modal>

      {/* Quick Action Modal: Add Customer */}
      <Modal
        isOpen={customerModalOpen}
        onClose={() => setCustomerModalOpen(false)}
        title="Add New Customer"
        subtitle="Register a new sender or receiver account in the Customers table."
        size="md"
      >
        <form onSubmit={handleQuickCustomerSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1.5">
              Customer Name
            </label>
            <input
              type="text"
              required
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              placeholder="e.g., Aditya Gokhale"
              className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-[#1C1917] dark:text-slate-100 focus:border-[#C96B2B] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1.5">
                Phone Number
              </label>
              <input
                type="text"
                required
                value={custPhone}
                onChange={(e) => setCustPhone(e.target.value)}
                placeholder="+91 98200 12345"
                className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-[#1C1917] dark:text-slate-100 focus:border-[#C96B2B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={custEmail}
                onChange={(e) => setCustEmail(e.target.value)}
                placeholder="name@company.in"
                className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-[#1C1917] dark:text-slate-100 focus:border-[#C96B2B] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1.5">
              Full Address
            </label>
            <textarea
              required
              rows={2}
              value={custAddress}
              onChange={(e) => setCustAddress(e.target.value)}
              placeholder="Flat / Plot, Locality, City - Pincode"
              className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-[#1C1917] dark:text-slate-100 focus:border-[#C96B2B] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-stone-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setCustomerModalOpen(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-stone-200 dark:border-slate-700 text-stone-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#1C1917] dark:bg-[#C96B2B] text-white hover:bg-stone-800"
            >
              Save Customer
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
