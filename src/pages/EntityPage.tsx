import React, { useState } from 'react';
import { EntityManager } from '../components/crud/EntityManager';
import { PackingAndReceiptModal, ReceiptPayload } from '../components/courier/PackingAndReceiptModal';
import { ParcelOpeningModal } from '../components/courier/ParcelOpeningModal';
import { useApp } from '../context/AppContext';
import { generateNextId } from '../utils/formatters';
import {
  BRANCHES_CONFIG,
  COMPLAINTS_CONFIG,
  COURIERS_CONFIG,
  CUSTOMERS_CONFIG,
  DELIVERIES_CONFIG,
  DELIVERY_STAFF_CONFIG,
  EMPLOYEES_CONFIG,
  FEEDBACK_CONFIG,
  INSURANCE_CONFIG,
  PAYMENTS_CONFIG,
  ROUTES_CONFIG,
  SHIPMENTS_CONFIG,
  VEHICLES_CONFIG,
} from './tableConfigs';

export const CustomersPage: React.FC = () => <EntityManager config={CUSTOMERS_CONFIG} />;
export const EmployeesPage: React.FC = () => <EntityManager config={EMPLOYEES_CONFIG} />;
export const BranchesPage: React.FC = () => <EntityManager config={BRANCHES_CONFIG} />;
export const CouriersPage: React.FC = () => <EntityManager config={COURIERS_CONFIG} />;

export const ShipmentsPage: React.FC = () => {
  const { db, addRecord, updateRecord, addToast } = useApp();
  const [receiptPayload, setReceiptPayload] = useState<ReceiptPayload | null>(null);
  const [inspectCourierId, setInspectCourierId] = useState<string | null>(null);

  const handleMarkDelivered = (courierId: string) => {
    const trk = db.tracking.find((t) => t.courierId === courierId);
    const shp = db.shipments.find((s) => s.courierId === courierId);
    if (trk) {
      updateRecord(
        'tracking',
        trk.id,
        {
          ...trk,
          status: 'Delivered',
          currentLocation: `${shp?.destinationCity || 'Destination'} Recipient Handover`,
          updateTime: '2026-12-06 12:40',
        },
        `${courierId} marked Delivered`
      );
    }
    const dlv = db.deliveries.find((d) => d.courierId === courierId);
    if (dlv) {
      updateRecord('deliveries', dlv.id, { ...dlv, deliveryStatus: 'Delivered' });
    }
    addToast('Parcel Delivered', `${courierId} stamped DELIVERED.`, 'success');
  };

  return (
    <>
      <EntityManager
        config={SHIPMENTS_CONFIG}
        onInspectRecord={(shipment) => setInspectCourierId(shipment.courierId)}
        onAfterCreate={(shipment) => {
          const courier = db.couriers.find((c) => c.id === shipment.courierId);
          const sender = courier
            ? db.customers.find((u) => u.id === courier.senderId)
            : undefined;
          const receiver = courier
            ? db.customers.find((u) => u.id === courier.receiverId)
            : undefined;
          const existingPayment = db.payments.find((p) => p.courierId === shipment.courierId);
          const weight = courier?.weight ?? 3.5;
          const amount = existingPayment?.amount ?? Math.max(450, Math.round(weight * 320));

          if (!existingPayment) {
            const newPayId = generateNextId(
              db.payments.map((p) => p.id),
              'PAY',
              9001
            );
            addRecord('payments', {
              id: newPayId,
              courierId: shipment.courierId,
              amount,
              paymentDate: shipment.deliveryDate,
              paymentMode: 'UPI',
            });
          }

          setReceiptPayload({
            shipmentId: shipment.id,
            courierId: shipment.courierId,
            senderName: sender?.name || courier?.senderId || 'Aarav Deshmukh',
            receiverName: receiver?.name || courier?.receiverId || 'Priya Kulkarni',
            sourceCity: shipment.sourceCity,
            destinationCity: shipment.destinationCity,
            amount,
            weight,
            bookingDate: courier?.bookingDate || shipment.deliveryDate,
          });
        }}
      />

      {/* Animations #5 & #6: Parcel Packing + Thermal Receipt Printer on Shipment Creation */}
      <PackingAndReceiptModal
        payload={receiptPayload}
        onClose={() => setReceiptPayload(null)}
      />

      <ParcelOpeningModal
        courierId={inspectCourierId}
        db={db}
        onClose={() => setInspectCourierId(null)}
        onMarkDelivered={handleMarkDelivered}
      />
    </>
  );
};

export const PaymentsPage: React.FC = () => <EntityManager config={PAYMENTS_CONFIG} />;
export const VehiclesPage: React.FC = () => <EntityManager config={VEHICLES_CONFIG} />;
export const DeliveryStaffPage: React.FC = () => <EntityManager config={DELIVERY_STAFF_CONFIG} />;
export const DeliveriesPage: React.FC = () => <EntityManager config={DELIVERIES_CONFIG} />;
export const ComplaintsPage: React.FC = () => <EntityManager config={COMPLAINTS_CONFIG} />;
export const FeedbackPage: React.FC = () => <EntityManager config={FEEDBACK_CONFIG} />;
export const RoutesPage: React.FC = () => <EntityManager config={ROUTES_CONFIG} />;
export const InsurancePage: React.FC = () => <EntityManager config={INSURANCE_CONFIG} />;
