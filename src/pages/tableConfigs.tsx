import React from 'react';
import { Star } from 'lucide-react';
import { DatabaseState, TRACKING_STAGES } from '../types/courier';
import { EntityConfig } from '../components/crud/EntityManager';
import { formatDisplayDate, formatINR, formatIndianNumber } from '../utils/formatters';
import { StatusText } from '../components/ui/StatusText';

const customerOptions = (db: DatabaseState) =>
  db.customers.map((c) => ({ value: c.id, label: `${c.id} — ${c.name}` }));

const courierOptions = (db: DatabaseState) =>
  db.couriers.map((c) => {
    const shp = db.shipments.find((s) => s.courierId === c.id);
    return {
      value: c.id,
      label: shp ? `${c.id} (${shp.sourceCity} → ${shp.destinationCity})` : c.id,
    };
  });

const branchOptions = (db: DatabaseState) =>
  db.branches.map((b) => ({ value: b.id, label: `${b.id} — ${b.name} (${b.city})` }));

const staffOptions = (db: DatabaseState) =>
  db.deliveryStaff.map((s) => ({ value: s.id, label: `${s.id} — ${s.name}` }));

export const CUSTOMERS_CONFIG: EntityConfig<'customers'> = {
  tableKey: 'customers',
  title: 'Customers',
  singularName: 'Customer',
  description: 'Manage registered senders, corporate accounts, and consignee contact directories.',
  idPrefix: 'CUST',
  idStartNumber: 1001,
  columns: [
    {
      key: 'id',
      header: 'Customer ID',
      mono: true,
      render: (c) => <span className="font-mono font-semibold text-[#3563E9]">{c.id}</span>,
    },
    {
      key: 'name',
      header: 'Customer Name',
      render: (c) => <span className="font-semibold text-[#101B35] dark:text-slate-100">{c.name}</span>,
    },
    { key: 'phone', header: 'Phone', mono: true },
    { key: 'email', header: 'Email' },
    {
      key: 'address',
      header: 'Address',
      render: (c) => <span className="line-clamp-1 max-w-xs text-xs text-slate-600 dark:text-slate-300">{c.address}</span>,
    },
  ],
  fields: [
    { key: 'name', label: 'Customer Name', type: 'text', placeholder: 'e.g., Aarav Deshmukh' },
    { key: 'phone', label: 'Phone Number', type: 'text', placeholder: '+91 98204 51230' },
    { key: 'email', label: 'Email Address', type: 'email', placeholder: 'name@company.in', fullWidth: true },
    { key: 'address', label: 'Address', type: 'textarea', placeholder: 'Full street address, city, pincode' },
  ],
  getSummaryStats: (items, db) => [
    { label: 'Active Directory Records', value: formatIndianNumber(items.length), subtext: 'Synced in Customers table' },
    {
      label: 'Linked Couriers',
      value: formatIndianNumber(db.couriers.length),
      subtext: 'Bookings referencing customer IDs',
    },
    {
      label: 'Customer Feedback Entries',
      value: formatIndianNumber(db.feedback.length),
      subtext: 'Submitted delivery ratings',
    },
  ],
  renderExtraDetails: (cust, db) => {
    const sent = db.couriers.filter((c) => c.senderId === cust.id).length;
    const received = db.couriers.filter((c) => c.receiverId === cust.id).length;
    return (
      <div className="rounded-lg bg-[#F5F7FB] dark:bg-slate-800/60 px-4 py-3 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between">
        <span>Relational Activity</span>
        <span className="font-mono font-semibold text-[#101B35] dark:text-white">
          {sent} Sent · {received} Received
        </span>
      </div>
    );
  },
};

export const EMPLOYEES_CONFIG: EntityConfig<'employees'> = {
  tableKey: 'employees',
  title: 'Employees',
  singularName: 'Employee',
  description: 'Operations managers, hub coordinators, billing leads, and logistics support staff.',
  idPrefix: 'EMP',
  idStartNumber: 201,
  columns: [
    {
      key: 'id',
      header: 'Employee ID',
      mono: true,
      render: (e) => <span className="font-mono font-semibold text-[#3563E9]">{e.id}</span>,
    },
    {
      key: 'name',
      header: 'Employee Name',
      render: (e) => <span className="font-semibold text-[#101B35] dark:text-slate-100">{e.name}</span>,
    },
    { key: 'designation', header: 'Designation' },
    {
      key: 'salary',
      header: 'Salary',
      align: 'right',
      mono: true,
      render: (e) => <span className="font-mono font-medium">{formatINR(e.salary)}</span>,
    },
    {
      key: 'joiningDate',
      header: 'Joining Date',
      mono: true,
      render: (e) => <span>{formatDisplayDate(e.joiningDate)}</span>,
    },
  ],
  fields: [
    { key: 'name', label: 'Employee Name', type: 'text', placeholder: 'e.g., Neha Deshpande' },
    { key: 'designation', label: 'Designation', type: 'text', placeholder: 'e.g., Hub Operations Manager' },
    { key: 'salary', label: 'Monthly Salary (₹)', type: 'number', min: 10000, step: '500', defaultValue: 45000 },
    { key: 'joiningDate', label: 'Joining Date', type: 'date' },
  ],
  filterConfig: {
    label: 'Designations',
    key: 'designation',
  },
  getSummaryStats: (items) => {
    const totalPayroll = items.reduce((s, e) => s + Number(e.salary || 0), 0);
    const avgSalary = items.length ? Math.round(totalPayroll / items.length) : 0;
    return [
      { label: 'Active Staff Records', value: formatIndianNumber(items.length), subtext: 'Corporate & hub roles' },
      { label: 'Monthly Payroll', value: formatINR(totalPayroll), subtext: 'Combined compensation' },
      { label: 'Average Salary', value: formatINR(avgSalary), subtext: 'Per employee / month' },
    ];
  },
};

export const BRANCHES_CONFIG: EntityConfig<'branches'> = {
  tableKey: 'branches',
  title: 'Branches',
  singularName: 'Branch',
  description: 'Regional distribution hubs, express terminals, and freight nodes across cities.',
  idPrefix: 'BR',
  idStartNumber: 1,
  columns: [
    {
      key: 'id',
      header: 'Branch ID',
      mono: true,
      render: (b) => <span className="font-mono font-semibold text-[#3563E9]">{b.id}</span>,
    },
    {
      key: 'name',
      header: 'Branch Name',
      render: (b) => <span className="font-semibold text-[#101B35] dark:text-slate-100">{b.name}</span>,
    },
    { key: 'city', header: 'City' },
    { key: 'state', header: 'State' },
    { key: 'pincode', header: 'Pincode', mono: true },
  ],
  fields: [
    { key: 'name', label: 'Branch Name', type: 'text', placeholder: 'e.g., Mumbai Central Hub', fullWidth: true },
    { key: 'city', label: 'City', type: 'text', placeholder: 'e.g., Mumbai' },
    { key: 'state', label: 'State', type: 'text', placeholder: 'e.g., Maharashtra', defaultValue: 'Maharashtra' },
    { key: 'pincode', label: 'Pincode', type: 'text', placeholder: 'e.g., 400053' },
  ],
  filterConfig: {
    label: 'Cities',
    key: 'city',
  },
  getSummaryStats: (items, db) => {
    const uniqueCities = new Set(items.map((b) => b.city)).size;
    return [
      { label: 'Operational Branches', value: formatIndianNumber(items.length), subtext: 'Hubs & sorting terminals' },
      { label: 'Cities Covered', value: formatIndianNumber(uniqueCities), subtext: 'Direct express network' },
      { label: 'Assigned Field Staff', value: formatIndianNumber(db.deliveryStaff.length), subtext: 'Linked via Branch ID' },
    ];
  },
};

export const COURIERS_CONFIG: EntityConfig<'couriers'> = {
  tableKey: 'couriers',
  title: 'Couriers',
  singularName: 'Courier',
  description: 'Master courier booking ledger linking Sender ID, Receiver ID, booking date, and package weight.',
  idPrefix: 'SWF',
  idStartNumber: 8001,
  columns: [
    {
      key: 'id',
      header: 'Courier ID',
      mono: true,
      render: (c) => <span className="font-mono font-semibold text-[#3563E9]">{c.id}</span>,
    },
    {
      key: 'senderId',
      header: 'Sender ID',
      render: (c, db) => {
        const cust = db.customers.find((u) => u.id === c.senderId);
        return (
          <div>
            <span className="font-mono text-xs font-medium text-[#101B35] dark:text-slate-100">{c.senderId}</span>
            {cust && <p className="text-xs text-slate-500 dark:text-slate-400">{cust.name}</p>}
          </div>
        );
      },
    },
    {
      key: 'receiverId',
      header: 'Receiver ID',
      render: (c, db) => {
        const cust = db.customers.find((u) => u.id === c.receiverId);
        return (
          <div>
            <span className="font-mono text-xs font-medium text-[#101B35] dark:text-slate-100">{c.receiverId}</span>
            {cust && <p className="text-xs text-slate-500 dark:text-slate-400">{cust.name}</p>}
          </div>
        );
      },
    },
    {
      key: 'bookingDate',
      header: 'Booking Date',
      mono: true,
      render: (c) => <span>{formatDisplayDate(c.bookingDate)}</span>,
    },
    {
      key: 'weight',
      header: 'Weight (kg)',
      align: 'right',
      mono: true,
      render: (c) => <span className="font-mono font-medium">{c.weight} kg</span>,
    },
  ],
  fields: [
    { key: 'senderId', label: 'Sender ID (Customer)', type: 'select', options: customerOptions },
    {
      key: 'receiverId',
      label: 'Receiver ID (Customer)',
      type: 'select',
      options: customerOptions,
      defaultValue: (db) => db.customers[1]?.id || db.customers[0]?.id || '',
    },
    { key: 'bookingDate', label: 'Booking Date', type: 'date' },
    { key: 'weight', label: 'Package Weight (kg)', type: 'number', min: 0.1, step: '0.1', defaultValue: 2.5 },
  ],
  filterConfig: {
    label: 'Booking Dates',
    key: 'bookingDate',
  },
  getSummaryStats: (items) => {
    const totalWeight = items.reduce((sum, c) => sum + Number(c.weight || 0), 0);
    const avgWeight = items.length ? (totalWeight / items.length).toFixed(1) : '0.0';
    return [
      { label: 'Booked Consignments', value: formatIndianNumber(items.length), subtext: 'Active courier rows' },
      { label: 'Total Cargo Weight', value: `${totalWeight.toFixed(1)} kg`, subtext: 'Combined payload' },
      { label: 'Average Parcel Weight', value: `${avgWeight} kg`, subtext: 'Per booking' },
    ];
  },
};

export const SHIPMENTS_CONFIG: EntityConfig<'shipments'> = {
  tableKey: 'shipments',
  title: 'Shipments',
  singularName: 'Shipment',
  description: 'Origin-to-destination dispatch schedules mapped to registered courier consignments.',
  idPrefix: 'SHP',
  idStartNumber: 5001,
  columns: [
    {
      key: 'id',
      header: 'Shipment ID',
      mono: true,
      render: (s) => <span className="font-mono font-semibold text-[#3563E9]">{s.id}</span>,
    },
    { key: 'courierId', header: 'Courier ID', mono: true },
    { key: 'sourceCity', header: 'Source City' },
    { key: 'destinationCity', header: 'Destination City' },
    {
      key: 'deliveryDate',
      header: 'Delivery Date',
      mono: true,
      render: (s) => <span>{formatDisplayDate(s.deliveryDate)}</span>,
    },
  ],
  fields: [
    { key: 'courierId', label: 'Courier ID', type: 'select', options: courierOptions },
    { key: 'deliveryDate', label: 'Estimated Delivery Date', type: 'date' },
    { key: 'sourceCity', label: 'Source City', type: 'text', placeholder: 'e.g., Mumbai' },
    { key: 'destinationCity', label: 'Destination City', type: 'text', placeholder: 'e.g., Pune' },
  ],
  filterConfig: {
    label: 'Source Cities',
    key: 'sourceCity',
  },
  getSummaryStats: (items) => {
    const corridors = new Set(items.map((s) => `${s.sourceCity}-${s.destinationCity}`)).size;
    return [
      { label: 'Total Shipments', value: formatIndianNumber(items.length), subtext: 'Scheduled & dispatched' },
      { label: 'Active City Corridors', value: formatIndianNumber(corridors), subtext: 'Unique origin–destination pairs' },
      { label: 'Primary Origin Hub', value: 'Mumbai / Pune', subtext: 'Highest dispatch volume' },
    ];
  },
};

export const PAYMENTS_CONFIG: EntityConfig<'payments'> = {
  tableKey: 'payments',
  title: 'Payments',
  singularName: 'Payment',
  description: 'Freight invoicing, UPI settlements, corporate accounts, and cash-on-delivery collections.',
  idPrefix: 'PAY',
  idStartNumber: 9001,
  columns: [
    {
      key: 'id',
      header: 'Payment ID',
      mono: true,
      render: (p) => <span className="font-mono font-semibold text-[#3563E9]">{p.id}</span>,
    },
    { key: 'courierId', header: 'Courier ID', mono: true },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      mono: true,
      render: (p) => (
        <span className="font-mono font-semibold text-[#101B35] dark:text-white">
          {formatINR(p.amount)}
        </span>
      ),
    },
    {
      key: 'paymentDate',
      header: 'Payment Date',
      mono: true,
      render: (p) => <span>{formatDisplayDate(p.paymentDate)}</span>,
    },
    { key: 'paymentMode', header: 'Payment Mode' },
  ],
  fields: [
    { key: 'courierId', label: 'Courier ID', type: 'select', options: courierOptions },
    { key: 'amount', label: 'Amount (₹)', type: 'number', min: 50, step: '50', defaultValue: 1500 },
    { key: 'paymentDate', label: 'Payment Date', type: 'date' },
    {
      key: 'paymentMode',
      label: 'Payment Mode',
      type: 'select',
      options: [
        { value: 'UPI', label: 'UPI' },
        { value: 'Credit Card', label: 'Credit Card' },
        { value: 'Net Banking', label: 'Net Banking' },
        { value: 'Cash on Delivery', label: 'Cash on Delivery' },
        { value: 'Corporate Account', label: 'Corporate Account' },
      ],
    },
  ],
  filterConfig: {
    label: 'Payment Modes',
    key: 'paymentMode',
  },
  getSummaryStats: (items) => {
    const total = items.reduce((s, p) => s + Number(p.amount || 0), 0);
    const upiCount = items.filter((p) => p.paymentMode === 'UPI').length;
    const avg = items.length ? Math.round(total / items.length) : 0;
    return [
      { label: 'Recorded Collections', value: formatINR(total), subtext: `Across ${items.length} receipts` },
      { label: 'Average Ticket Size', value: formatINR(avg), subtext: 'Per consignment' },
      { label: 'UPI Transactions', value: `${upiCount} / ${items.length}`, subtext: 'Most used payment mode' },
    ];
  },
};

export const VEHICLES_CONFIG: EntityConfig<'vehicles'> = {
  tableKey: 'vehicles',
  title: 'Vehicles',
  singularName: 'Vehicle',
  description: 'Fleet registry tracking vehicle registration numbers, body types, payload capacities, and fuel mix.',
  idPrefix: 'VEH',
  idStartNumber: 301,
  columns: [
    {
      key: 'id',
      header: 'Vehicle ID',
      mono: true,
      render: (v) => <span className="font-mono font-semibold text-[#3563E9]">{v.id}</span>,
    },
    {
      key: 'vehicleNumber',
      header: 'Vehicle Number',
      mono: true,
      render: (v) => <span className="font-mono font-semibold text-[#101B35] dark:text-slate-100">{v.vehicleNumber}</span>,
    },
    { key: 'vehicleType', header: 'Vehicle Type' },
    {
      key: 'capacity',
      header: 'Capacity (kg)',
      align: 'right',
      mono: true,
      render: (v) => <span className="font-mono">{formatIndianNumber(v.capacity)} kg</span>,
    },
    { key: 'fuelType', header: 'Fuel Type' },
  ],
  fields: [
    { key: 'vehicleNumber', label: 'Vehicle Number', type: 'text', placeholder: 'e.g., MH-12-AB-4520' },
    {
      key: 'vehicleType',
      label: 'Vehicle Type',
      type: 'select',
      options: [
        { value: 'Cargo Van', label: 'Cargo Van' },
        { value: 'Mini Truck', label: 'Mini Truck' },
        { value: 'Two-Wheeler', label: 'Two-Wheeler' },
        { value: 'Container Truck', label: 'Container Truck' },
      ],
    },
    { key: 'capacity', label: 'Payload Capacity (kg)', type: 'number', min: 20, step: '10', defaultValue: 1200 },
    {
      key: 'fuelType',
      label: 'Fuel Type',
      type: 'select',
      options: [
        { value: 'Diesel', label: 'Diesel' },
        { value: 'Petrol', label: 'Petrol' },
        { value: 'CNG', label: 'CNG' },
        { value: 'Electric', label: 'Electric' },
      ],
    },
  ],
  filterConfig: {
    label: 'Vehicle Types',
    key: 'vehicleType',
  },
  getSummaryStats: (items) => {
    const totalCap = items.reduce((s, v) => s + Number(v.capacity || 0), 0);
    const cleanFuel = items.filter((v) => v.fuelType === 'Electric' || v.fuelType === 'CNG').length;
    return [
      { label: 'Active Fleet Units', value: formatIndianNumber(items.length), subtext: 'Registered vehicles' },
      { label: 'Total Fleet Capacity', value: `${formatIndianNumber(totalCap)} kg`, subtext: 'Combined max payload' },
      { label: 'EV & CNG Vehicles', value: formatIndianNumber(cleanFuel), subtext: 'Low-emission last-mile fleet' },
    ];
  },
};

export const DELIVERY_STAFF_CONFIG: EntityConfig<'deliveryStaff'> = {
  tableKey: 'deliveryStaff',
  title: 'Delivery Staff',
  singularName: 'Staff Member',
  description: 'Last-mile field executives assigned to regional branches with real-time duty availability.',
  idPrefix: 'STF',
  idStartNumber: 401,
  columns: [
    {
      key: 'id',
      header: 'Staff ID',
      mono: true,
      render: (s) => <span className="font-mono font-semibold text-[#3563E9]">{s.id}</span>,
    },
    {
      key: 'name',
      header: 'Staff Name',
      render: (s) => <span className="font-semibold text-[#101B35] dark:text-slate-100">{s.name}</span>,
    },
    { key: 'phone', header: 'Phone', mono: true },
    {
      key: 'branchId',
      header: 'Branch ID',
      render: (s, db) => {
        const br = db.branches.find((b) => b.id === s.branchId);
        return (
          <div>
            <span className="font-mono text-xs font-medium">{s.branchId}</span>
            {br && <p className="text-xs text-slate-500 dark:text-slate-400">{br.city}</p>}
          </div>
        );
      },
    },
    {
      key: 'availability',
      header: 'Availability',
      render: (s) => <StatusText status={s.availability} />,
    },
  ],
  fields: [
    { key: 'name', label: 'Staff Name', type: 'text', placeholder: 'e.g., Mahesh Pawar' },
    { key: 'phone', label: 'Phone Number', type: 'text', placeholder: '+91 98207 11840' },
    { key: 'branchId', label: 'Assigned Branch', type: 'select', options: branchOptions },
    {
      key: 'availability',
      label: 'Availability',
      type: 'select',
      options: [
        { value: 'Available', label: 'Available' },
        { value: 'On Delivery', label: 'On Delivery' },
        { value: 'Off Duty', label: 'Off Duty' },
      ],
    },
  ],
  filterConfig: {
    label: 'Availability',
    key: 'availability',
  },
  getSummaryStats: (items) => {
    const avail = items.filter((s) => s.availability === 'Available').length;
    const onDel = items.filter((s) => s.availability === 'On Delivery').length;
    return [
      { label: 'Total Delivery Executives', value: formatIndianNumber(items.length), subtext: 'Across all hubs' },
      { label: 'Available for Dispatch', value: formatIndianNumber(avail), subtext: 'Ready for assignment' },
      { label: 'Currently On Delivery', value: formatIndianNumber(onDel), subtext: 'Active last-mile routes' },
    ];
  },
};

export const TRACKING_CONFIG: EntityConfig<'tracking'> = {
  tableKey: 'tracking',
  title: 'Tracking Logs',
  singularName: 'Tracking Entry',
  description: 'Checkpoint scan records capturing live location, stage progression, and timestamps.',
  idPrefix: 'TRK',
  idStartNumber: 6001,
  columns: [
    {
      key: 'id',
      header: 'Tracking ID',
      mono: true,
      render: (t) => <span className="font-mono font-semibold text-[#3563E9]">{t.id}</span>,
    },
    { key: 'courierId', header: 'Courier ID', mono: true },
    { key: 'currentLocation', header: 'Current Location' },
    {
      key: 'status',
      header: 'Status',
      render: (t) => <StatusText status={t.status} />,
    },
    { key: 'updateTime', header: 'Update Time', mono: true },
  ],
  fields: [
    { key: 'courierId', label: 'Courier ID', type: 'select', options: courierOptions },
    {
      key: 'status',
      label: 'Tracking Status',
      type: 'select',
      options: TRACKING_STAGES.map((stage) => ({ value: stage, label: stage })),
    },
    {
      key: 'currentLocation',
      label: 'Current Location',
      type: 'text',
      placeholder: 'e.g., Pune Wakad Distribution Center',
      fullWidth: true,
    },
    {
      key: 'updateTime',
      label: 'Update Time',
      type: 'text',
      placeholder: 'YYYY-MM-DD HH:MM',
      defaultValue: '2026-12-05 18:30',
      fullWidth: true,
    },
  ],
  filterConfig: {
    label: 'Statuses',
    key: 'status',
  },
};

export const DELIVERIES_CONFIG: EntityConfig<'deliveries'> = {
  tableKey: 'deliveries',
  title: 'Delivery Management',
  singularName: 'Delivery',
  description: 'Assign delivery executives to consignments and monitor final proof-of-delivery completion.',
  idPrefix: 'DLV',
  idStartNumber: 7001,
  columns: [
    {
      key: 'id',
      header: 'Delivery ID',
      mono: true,
      render: (d) => <span className="font-mono font-semibold text-[#3563E9]">{d.id}</span>,
    },
    { key: 'courierId', header: 'Courier ID', mono: true },
    {
      key: 'staffId',
      header: 'Staff ID',
      render: (d, db) => {
        const stf = db.deliveryStaff.find((s) => s.id === d.staffId);
        return (
          <div>
            <span className="font-mono text-xs font-medium">{d.staffId}</span>
            {stf && <p className="text-xs text-slate-500 dark:text-slate-400">{stf.name}</p>}
          </div>
        );
      },
    },
    {
      key: 'deliveryStatus',
      header: 'Delivery Status',
      render: (d) => <StatusText status={d.deliveryStatus} />,
    },
    {
      key: 'deliveryDate',
      header: 'Delivery Date',
      mono: true,
      render: (d) => <span>{formatDisplayDate(d.deliveryDate)}</span>,
    },
  ],
  fields: [
    { key: 'courierId', label: 'Courier ID', type: 'select', options: courierOptions },
    { key: 'staffId', label: 'Assigned Delivery Staff', type: 'select', options: staffOptions },
    {
      key: 'deliveryStatus',
      label: 'Delivery Status',
      type: 'select',
      options: [
        { value: 'Scheduled', label: 'Scheduled' },
        { value: 'Out for Delivery', label: 'Out for Delivery' },
        { value: 'Delivered', label: 'Delivered' },
        { value: 'Attempt Failed', label: 'Attempt Failed' },
        { value: 'Rescheduled', label: 'Rescheduled' },
      ],
    },
    { key: 'deliveryDate', label: 'Delivery Date', type: 'date' },
  ],
  filterConfig: {
    label: 'Delivery Status',
    key: 'deliveryStatus',
  },
  getSummaryStats: (items) => {
    const delivered = items.filter((d) => d.deliveryStatus === 'Delivered').length;
    const pending = items.length - delivered;
    const rate = items.length ? `${((delivered / items.length) * 100).toFixed(1)}%` : '0%';
    return [
      { label: 'Completed Deliveries', value: formatIndianNumber(delivered), subtext: 'Confirmed handovers' },
      { label: 'Pending / In-Progress', value: formatIndianNumber(pending), subtext: 'Scheduled or out for delivery' },
      { label: 'Completion Rate', value: rate, subtext: 'Current batch ratio' },
    ];
  },
};

export const COMPLAINTS_CONFIG: EntityConfig<'complaints'> = {
  tableKey: 'complaints',
  title: 'Complaints',
  singularName: 'Complaint',
  description: 'Customer service desk tickets linked to consignments for rapid issue resolution.',
  idPrefix: 'CMP',
  idStartNumber: 3001,
  columns: [
    {
      key: 'id',
      header: 'Complaint ID',
      mono: true,
      render: (c) => <span className="font-mono font-semibold text-[#3563E9]">{c.id}</span>,
    },
    {
      key: 'customerId',
      header: 'Customer ID',
      render: (c, db) => {
        const cust = db.customers.find((u) => u.id === c.customerId);
        return (
          <div>
            <span className="font-mono text-xs font-medium">{c.customerId}</span>
            {cust && <p className="text-xs text-slate-500 dark:text-slate-400">{cust.name}</p>}
          </div>
        );
      },
    },
    { key: 'courierId', header: 'Courier ID', mono: true },
    {
      key: 'complaint',
      header: 'Complaint',
      render: (c) => <span className="line-clamp-2 max-w-md text-xs text-slate-700 dark:text-slate-300">{c.complaint}</span>,
    },
    {
      key: 'complaintDate',
      header: 'Complaint Date',
      mono: true,
      render: (c) => <span>{formatDisplayDate(c.complaintDate)}</span>,
    },
  ],
  fields: [
    { key: 'customerId', label: 'Customer ID', type: 'select', options: customerOptions },
    { key: 'courierId', label: 'Courier ID', type: 'select', options: courierOptions },
    { key: 'complaintDate', label: 'Complaint Date', type: 'date' },
    {
      key: 'complaint',
      label: 'Complaint Details',
      type: 'textarea',
      placeholder: 'Describe delay, packaging condition, or billing discrepancy...',
    },
  ],
  filterConfig: {
    label: 'Complaint Dates',
    key: 'complaintDate',
  },
  getSummaryStats: (items) => [
    { label: 'Total Tickets Logged', value: formatIndianNumber(items.length), subtext: 'Tracked customer issues' },
    { label: 'Average Response SLA', value: '1.8 hrs', subtext: 'Support desk target < 3 hrs' },
    { label: 'Affected Consignments', value: formatIndianNumber(new Set(items.map((c) => c.courierId)).size), subtext: 'Unique courier references' },
  ],
};

export const FEEDBACK_CONFIG: EntityConfig<'feedback'> = {
  tableKey: 'feedback',
  title: 'Feedback',
  singularName: 'Feedback',
  description: 'Post-delivery customer satisfaction ratings and qualitative service reviews.',
  idPrefix: 'FBK',
  idStartNumber: 2001,
  columns: [
    {
      key: 'id',
      header: 'Feedback ID',
      mono: true,
      render: (f) => <span className="font-mono font-semibold text-[#3563E9]">{f.id}</span>,
    },
    {
      key: 'customerId',
      header: 'Customer ID',
      render: (f, db) => {
        const cust = db.customers.find((u) => u.id === f.customerId);
        return (
          <div>
            <span className="font-mono text-xs font-medium">{f.customerId}</span>
            {cust && <p className="text-xs text-slate-500 dark:text-slate-400">{cust.name}</p>}
          </div>
        );
      },
    },
    { key: 'courierId', header: 'Courier ID', mono: true },
    {
      key: 'rating',
      header: 'Rating',
      render: (f) => (
        <div className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-amber-600 dark:text-amber-400">
          <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
          <span>{f.rating}.0 / 5</span>
        </div>
      ),
    },
    {
      key: 'comments',
      header: 'Comments',
      render: (f) => <span className="line-clamp-2 max-w-md text-xs text-slate-700 dark:text-slate-300">{f.comments}</span>,
    },
  ],
  fields: [
    { key: 'customerId', label: 'Customer ID', type: 'select', options: customerOptions },
    { key: 'courierId', label: 'Courier ID', type: 'select', options: courierOptions },
    {
      key: 'rating',
      label: 'Rating (1 to 5)',
      type: 'select',
      options: [
        { value: '5', label: '5 — Excellent' },
        { value: '4', label: '4 — Very Good' },
        { value: '3', label: '3 — Satisfactory' },
        { value: '2', label: '2 — Below Expectation' },
        { value: '1', label: '1 — Poor' },
      ],
      defaultValue: '5',
      valueType: 'number',
      fullWidth: true,
    },
    {
      key: 'comments',
      label: 'Customer Comments',
      type: 'textarea',
      placeholder: 'Enter delivery experience feedback...',
    },
  ],
  filterConfig: {
    label: 'Ratings',
    key: 'rating',
    options: [
      { value: '5', label: '5 Stars' },
      { value: '4', label: '4 Stars' },
      { value: '3', label: '3 Stars' },
      { value: '2', label: '2 Stars' },
      { value: '1', label: '1 Star' },
    ],
  },
  getSummaryStats: (items) => {
    const avg = items.length
      ? (items.reduce((s, f) => s + Number(f.rating || 0), 0) / items.length).toFixed(2)
      : '0.00';
    const fiveStar = items.filter((f) => Number(f.rating) === 5).length;
    return [
      { label: 'Average CSAT Rating', value: `${avg} / 5.0`, subtext: 'Weighted delivery score' },
      { label: '5-Star Reviews', value: formatIndianNumber(fiveStar), subtext: 'Top customer commendations' },
      { label: 'Total Submissions', value: formatIndianNumber(items.length), subtext: 'Verified customer ratings' },
    ];
  },
};

export const ROUTES_CONFIG: EntityConfig<'routes'> = {
  tableKey: 'routes',
  title: 'Routes',
  singularName: 'Route',
  description: 'Inter-city corridor distances and courier route assignments across Maharashtra highways.',
  idPrefix: 'RTE',
  idStartNumber: 101,
  columns: [
    {
      key: 'id',
      header: 'Route ID',
      mono: true,
      render: (r) => <span className="font-mono font-semibold text-[#3563E9]">{r.id}</span>,
    },
    { key: 'courierId', header: 'Courier ID', mono: true },
    { key: 'sourceCity', header: 'Source City' },
    { key: 'destinationCity', header: 'Destination City' },
    {
      key: 'distance',
      header: 'Distance (km)',
      align: 'right',
      mono: true,
      render: (r) => <span className="font-mono font-medium">{formatIndianNumber(r.distance)} km</span>,
    },
  ],
  fields: [
    { key: 'courierId', label: 'Courier ID', type: 'select', options: courierOptions },
    { key: 'distance', label: 'Distance (km)', type: 'number', min: 1, step: '1', defaultValue: 150 },
    { key: 'sourceCity', label: 'Source City', type: 'text', placeholder: 'e.g., Mumbai' },
    { key: 'destinationCity', label: 'Destination City', type: 'text', placeholder: 'e.g., Pune' },
  ],
  filterConfig: {
    label: 'Source Cities',
    key: 'sourceCity',
  },
  getSummaryStats: (items) => {
    const totalKm = items.reduce((s, r) => s + Number(r.distance || 0), 0);
    const avgKm = items.length ? Math.round(totalKm / items.length) : 0;
    return [
      { label: 'Mapped Routes', value: formatIndianNumber(items.length), subtext: 'Active line-haul records' },
      { label: 'Cumulative Distance', value: `${formatIndianNumber(totalKm)} km`, subtext: 'Combined freight mileage' },
      { label: 'Average Route Length', value: `${formatIndianNumber(avgKm)} km`, subtext: 'Per consignment corridor' },
    ];
  },
};

export const INSURANCE_CONFIG: EntityConfig<'insurance'> = {
  tableKey: 'insurance',
  title: 'Insurance',
  singularName: 'Policy',
  description: 'Transit cargo insurance policies, underwriters, insured sum coverage, and claim status.',
  idPrefix: 'INS',
  idStartNumber: 501,
  columns: [
    {
      key: 'id',
      header: 'Insurance ID',
      mono: true,
      render: (i) => <span className="font-mono font-semibold text-[#3563E9]">{i.id}</span>,
    },
    { key: 'courierId', header: 'Courier ID', mono: true },
    { key: 'insuranceCompany', header: 'Insurance Company' },
    {
      key: 'insuranceAmount',
      header: 'Insurance Amount',
      align: 'right',
      mono: true,
      render: (i) => <span className="font-mono font-semibold">{formatINR(i.insuranceAmount)}</span>,
    },
    {
      key: 'insuranceStatus',
      header: 'Insurance Status',
      render: (i) => <StatusText status={i.insuranceStatus} />,
    },
  ],
  fields: [
    { key: 'courierId', label: 'Courier ID', type: 'select', options: courierOptions },
    {
      key: 'insuranceCompany',
      label: 'Insurance Company',
      type: 'text',
      placeholder: 'e.g., ICICI Lombard Cargo Shield',
    },
    {
      key: 'insuranceAmount',
      label: 'Insured Sum (₹)',
      type: 'number',
      min: 5000,
      step: '5000',
      defaultValue: 100000,
    },
    {
      key: 'insuranceStatus',
      label: 'Insurance Status',
      type: 'select',
      options: [
        { value: 'Active', label: 'Active' },
        { value: 'Pending Verification', label: 'Pending Verification' },
        { value: 'Claimed', label: 'Claimed' },
        { value: 'Expired', label: 'Expired' },
      ],
    },
  ],
  filterConfig: {
    label: 'Policy Status',
    key: 'insuranceStatus',
  },
  getSummaryStats: (items) => {
    const activeCover = items
      .filter((i) => i.insuranceStatus === 'Active')
      .reduce((s, i) => s + Number(i.insuranceAmount || 0), 0);
    const activeCount = items.filter((i) => i.insuranceStatus === 'Active').length;
    const claimedCount = items.filter((i) => i.insuranceStatus === 'Claimed').length;
    return [
      { label: 'Active Insured Coverage', value: formatINR(activeCover), subtext: `${activeCount} active policies` },
      { label: 'Total Policies Issued', value: formatIndianNumber(items.length), subtext: 'Underwritten shipments' },
      { label: 'Claims Filed', value: formatIndianNumber(claimedCount), subtext: 'In settlement workflow' },
    ];
  },
};
