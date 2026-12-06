import React from 'react';
import {
  CheckCircle2,
  Clock,
  Truck,
  AlertTriangle,
  XCircle,
  PackageCheck,
  ShieldCheck,
} from 'lucide-react';

interface StatusTextProps {
  status: string;
}

export const StatusText: React.FC<StatusTextProps> = ({ status }) => {
  const normalized = status.toLowerCase();

  let colorClass = 'text-slate-600 dark:text-slate-300';
  let Icon = Clock;

  if (
    normalized === 'delivered' ||
    normalized === 'available' ||
    normalized === 'active'
  ) {
    colorClass = 'text-emerald-700 dark:text-emerald-400';
    Icon = normalized === 'active' ? ShieldCheck : CheckCircle2;
  } else if (
    normalized === 'in transit' ||
    normalized === 'out for delivery' ||
    normalized === 'on delivery' ||
    normalized === 'dispatched' ||
    normalized === 'arrived at destination'
  ) {
    colorClass = 'text-[#C96B2B] dark:text-amber-400';
    Icon = Truck;
  } else if (
    normalized === 'booking confirmed' ||
    normalized === 'picked up' ||
    normalized === 'sorting center' ||
    normalized === 'scheduled'
  ) {
    colorClass = 'text-[#57534E] dark:text-stone-300';
    Icon = PackageCheck;
  } else if (
    normalized === 'rescheduled' ||
    normalized === 'pending verification' ||
    normalized === 'claimed'
  ) {
    colorClass = 'text-amber-700 dark:text-amber-400';
    Icon = AlertTriangle;
  } else if (
    normalized === 'attempt failed' ||
    normalized === 'expired' ||
    normalized === 'off duty'
  ) {
    colorClass = 'text-rose-700 dark:text-rose-400';
    Icon = XCircle;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${colorClass}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
};
