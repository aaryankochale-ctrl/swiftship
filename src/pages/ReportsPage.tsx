import React, { useMemo, useState } from 'react';
import {
  Download,
  Package,
  IndianRupee,
  CheckCircle2,
  Clock,
  Star,
  FileSpreadsheet,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { KPI_BASELINE_OFFSETS, MONTHLY_CHART_DATA } from '../data/seedData';
import {
  exportToCSV,
  formatDisplayDate,
  formatINR,
  formatIndianNumber,
} from '../utils/formatters';

type ReportDatasetKey =
  | 'summary'
  | 'couriers'
  | 'payments'
  | 'deliveries'
  | 'feedback'
  | 'complaints';

export const ReportsPage: React.FC = () => {
  const { db, settings, addToast } = useApp();
  const [selectedReport, setSelectedReport] = useState<ReportDatasetKey>('couriers');
  const isDark = settings.theme === 'dark';

  const metrics = useMemo(() => {
    const totalBookings = KPI_BASELINE_OFFSETS.couriers + db.couriers.length;
    const deliveredCount = db.deliveries.filter(
      (d) => d.deliveryStatus === 'Delivered'
    ).length;
    const pendingCount = db.deliveries.filter(
      (d) => d.deliveryStatus !== 'Delivered'
    ).length;
    const totalDelivered = KPI_BASELINE_OFFSETS.deliveredPackages + deliveredCount;
    const totalPending = KPI_BASELINE_OFFSETS.pendingDeliveries + pendingCount;
    const successRate =
      totalDelivered + totalPending > 0
        ? ((totalDelivered / (totalDelivered + totalPending)) * 100).toFixed(1)
        : '97.4';

    const decMonthlyRevenue =
      MONTHLY_CHART_DATA[MONTHLY_CHART_DATA.length - 1].revenue +
      db.payments.reduce((s, p) => s + Number(p.amount || 0), 0);

    const avgRating = db.feedback.length
      ? (
          db.feedback.reduce((sum, f) => sum + Number(f.rating || 0), 0) /
          db.feedback.length
        ).toFixed(2)
      : '4.50';

    return {
      totalBookings,
      decMonthlyRevenue,
      successRate,
      totalPending,
      avgRating,
    };
  }, [db]);

  const paymentModeData = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of db.payments) {
      map[p.paymentMode] = (map[p.paymentMode] || 0) + Number(p.amount || 0);
    }
    return Object.entries(map).map(([mode, amount]) => ({ mode, amount }));
  }, [db.payments]);

  const ratingBreakdown = useMemo(() => {
    return [5, 4, 3, 2, 1].map((stars) => {
      const count = db.feedback.filter((f) => Number(f.rating) === stars).length;
      const pct = db.feedback.length ? Math.round((count / db.feedback.length) * 100) : 0;
      return { stars, count, pct };
    });
  }, [db.feedback]);

  const reportPayload = useMemo(() => {
    switch (selectedReport) {
      case 'summary':
        return {
          filename: 'swiftship-executive-summary-2026.csv',
          headers: ['Month', 'Booked Shipments', 'Delivered Packages', 'Monthly Revenue (INR)'],
          rows: MONTHLY_CHART_DATA.map((m) => [m.month, m.shipments, m.delivered, m.revenue]),
        };
      case 'couriers':
        return {
          filename: 'swiftship-couriers-report.csv',
          headers: ['Courier ID', 'Sender ID', 'Receiver ID', 'Booking Date', 'Weight (kg)'],
          rows: db.couriers.map((c) => [c.id, c.senderId, c.receiverId, c.bookingDate, c.weight]),
        };
      case 'payments':
        return {
          filename: 'swiftship-payments-report.csv',
          headers: ['Payment ID', 'Courier ID', 'Amount (INR)', 'Payment Date', 'Payment Mode'],
          rows: db.payments.map((p) => [p.id, p.courierId, p.amount, p.paymentDate, p.paymentMode]),
        };
      case 'deliveries':
        return {
          filename: 'swiftship-deliveries-report.csv',
          headers: ['Delivery ID', 'Courier ID', 'Staff ID', 'Delivery Status', 'Delivery Date'],
          rows: db.deliveries.map((d) => [
            d.id,
            d.courierId,
            d.staffId,
            d.deliveryStatus,
            d.deliveryDate,
          ]),
        };
      case 'feedback':
        return {
          filename: 'swiftship-customer-feedback-report.csv',
          headers: ['Feedback ID', 'Customer ID', 'Courier ID', 'Rating', 'Comments'],
          rows: db.feedback.map((f) => [f.id, f.customerId, f.courierId, f.rating, f.comments]),
        };
      case 'complaints':
        return {
          filename: 'swiftship-complaints-report.csv',
          headers: ['Complaint ID', 'Customer ID', 'Courier ID', 'Complaint', 'Complaint Date'],
          rows: db.complaints.map((c) => [
            c.id,
            c.customerId,
            c.courierId,
            c.complaint,
            c.complaintDate,
          ]),
        };
    }
  }, [selectedReport, db]);

  const handleDownloadCSV = () => {
    exportToCSV(reportPayload.filename, reportPayload.headers, reportPayload.rows);
    addToast(
      'Report Exported',
      `${reportPayload.filename} downloaded with ${reportPayload.rows.length} rows.`,
      'success'
    );
  };

  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
    borderColor: isDark ? '#334155' : '#E2E8F0',
    borderRadius: '10px',
    fontSize: '12px',
    color: isDark ? '#F1F5F9' : '#101B35',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#101B35] dark:text-white">
            Analytics &amp; Reports
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Consolidated operational KPIs, customer satisfaction analytics, and CSV exports.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadCSV}
          className="inline-flex items-center gap-2 rounded-lg bg-[#3563E9] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2952CC] transition-colors shadow-sm whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Download className="h-4 w-4" />
          Download Report (CSV)
        </button>
      </div>

      {/* Top Report KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Courier Bookings
            </span>
            <Package className="h-4 w-4 text-[#3563E9]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#101B35] dark:text-white tabular-nums">
            {formatIndianNumber(metrics.totalBookings)}
          </p>
          <p className="mt-1 text-xs text-slate-400">Cumulative FY 2026 consignments</p>
        </div>

        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Monthly Revenue (Dec)
            </span>
            <IndianRupee className="h-4 w-4 text-[#15A5B2]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#101B35] dark:text-white tabular-nums">
            {formatINR(metrics.decMonthlyRevenue)}
          </p>
          <p className="mt-1 text-xs text-slate-400">Includes live ledger settlements</p>
        </div>

        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Delivery Success Rate
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#101B35] dark:text-white tabular-nums">
            {metrics.successRate}%
          </p>
          <p className="mt-1 text-xs text-slate-400">Completed vs pending handovers</p>
        </div>

        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Pending Deliveries
            </span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#101B35] dark:text-white tabular-nums">
            {formatIndianNumber(metrics.totalPending)}
          </p>
          <p className="mt-1 text-xs text-slate-400">In transit or scheduled today</p>
        </div>
      </div>

      {/* Charts & Customer Feedback Summary Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Revenue by Payment Mode */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <h3 className="font-display text-base font-bold text-[#101B35] dark:text-white">
            Revenue Collection by Payment Mode
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-5">
            Live breakdown calculated from the Payments table (₹)
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={paymentModeData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="mode"
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                  tickFormatter={(v) => `₹${v}`}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [
                    formatINR(Number(value ?? 0)),
                    'Collected',
                  ]}
                />
                <Bar dataKey="amount" fill="#3563E9" radius={[5, 5, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Customer Feedback Summary */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#101B35] dark:text-white">
                  Customer Feedback Summary
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Based on {db.feedback.length} verified delivery reviews
                </p>
              </div>
              <div className="text-right">
                <div className="inline-flex items-center gap-1 font-display text-2xl font-bold text-[#101B35] dark:text-white tabular-nums">
                  <Star className="h-5 w-5 fill-amber-500 text-amber-500" />
                  {metrics.avgRating}
                </div>
                <p className="text-[11px] text-slate-400">out of 5.0</p>
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              {ratingBreakdown.map((row) => (
                <div key={row.stars} className="flex items-center gap-3 text-xs">
                  <span className="w-12 font-mono font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {row.stars} Star
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#21C8D5] transition-all duration-300"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                  <span className="w-12 text-right font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {row.count} ({row.pct}%)
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Latest customer highlight */}
          {db.feedback[0] && (
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-semibold text-[#101B35] dark:text-slate-200">
                Latest Verified Comment ({db.feedback[0].courierId})
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 italic leading-relaxed">
                &ldquo;{db.feedback[0].comments}&rdquo;
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Report Preview & CSV Builder */}
      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-[#3563E9]" />
            <div>
              <h3 className="font-display text-base font-bold text-[#101B35] dark:text-white">
                Report Dataset Preview &amp; Export
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose a table report below and export it cleanly to CSV
              </p>
            </div>
          </div>

          <div className="swiftship-scroll-tabs flex flex-wrap items-center gap-2">
            {(
              [
                { key: 'couriers', label: 'Couriers' },
                { key: 'payments', label: 'Payments' },
                { key: 'deliveries', label: 'Deliveries' },
                { key: 'feedback', label: 'Feedback' },
                { key: 'complaints', label: 'Complaints' },
                { key: 'summary', label: 'Monthly Summary' },
              ] as { key: ReportDatasetKey; label: string }[]
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSelectedReport(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  selectedReport === tab.key
                    ? 'bg-[#101B35] dark:bg-[#3563E9] text-white'
                    : 'bg-[#F5F7FB] dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-[#F5F7FB]/80 dark:bg-slate-800/50 text-xs font-semibold text-slate-500 dark:text-slate-400">
                {reportPayload.headers.map((header) => (
                  <th key={header} className="py-3 px-5 whitespace-nowrap">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {reportPayload.rows.slice(0, 8).map((row, idx) => (
                <tr key={idx} className="hover:bg-[#F5F7FB]/60 dark:hover:bg-slate-800/40">
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className={`py-3 px-5 text-xs text-slate-700 dark:text-slate-200 ${
                        cIdx === 0 ? 'font-mono font-semibold text-[#3563E9]' : ''
                      }`}
                    >
                      {typeof cell === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(cell)
                        ? formatDisplayDate(cell)
                        : String(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200/80 dark:border-slate-800 bg-[#F5F7FB]/40 dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="tabular-nums">
            Showing preview of {Math.min(8, reportPayload.rows.length)} / {reportPayload.rows.length}{' '}
            rows ({reportPayload.filename})
          </span>
          <button
            type="button"
            onClick={handleDownloadCSV}
            className="inline-flex items-center gap-1.5 font-semibold text-[#3563E9] hover:text-[#2952CC]"
          >
            <Download className="h-3.5 w-3.5" />
            Export Full CSV
          </button>
        </div>
      </div>
    </div>
  );
};
