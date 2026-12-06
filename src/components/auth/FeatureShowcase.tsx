import React, { useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Briefcase,
  Building2,
  ClipboardCheck,
  CreditCard,
  MapPin,
  MessageSquareWarning,
  Package,
  Route,
  ShieldCheck,
  Ship,
  Star,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { SwiftShipLogo } from './SwiftShipLogo';

interface FeatureItem {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SWIFTSHIP_FEATURES: FeatureItem[] = [
  {
    title: 'Smart Courier Booking',
    description: 'Easily create and manage courier bookings.',
    icon: Package,
  },
  {
    title: 'Real-Time Tracking',
    description: 'Track packages and monitor delivery status.',
    icon: MapPin,
  },
  {
    title: 'Customer Management',
    description: 'Manage customer details and contact information.',
    icon: Users,
  },
  {
    title: 'Shipment Management',
    description: 'Organize shipments and delivery destinations.',
    icon: Ship,
  },
  {
    title: 'Employee Management',
    description: 'Manage employee details and designations.',
    icon: Briefcase,
  },
  {
    title: 'Branch Management',
    description: 'Manage multiple courier branches.',
    icon: Building2,
  },
  {
    title: 'Payment Management',
    description: 'Maintain payment records and payment methods.',
    icon: CreditCard,
  },
  {
    title: 'Delivery Management',
    description: 'Assign delivery staff and monitor deliveries.',
    icon: ClipboardCheck,
  },
  {
    title: 'Vehicle Management',
    description: 'Manage transportation vehicles and capacities.',
    icon: Truck,
  },
  {
    title: 'Route Management',
    description: 'Manage delivery routes and distances.',
    icon: Route,
  },
  {
    title: 'Customer Feedback',
    description: 'View ratings and customer reviews.',
    icon: Star,
  },
  {
    title: 'Complaints Management',
    description: 'Manage and resolve customer complaints.',
    icon: MessageSquareWarning,
  },
  {
    title: 'Package Insurance',
    description: 'Maintain package insurance information.',
    icon: ShieldCheck,
  },
];

interface FeatureShowcaseProps {
  onClose: () => void;
  onGetStarted: () => void;
}

export const FeatureShowcase: React.FC<FeatureShowcaseProps> = ({
  onClose,
  onGetStarted,
}) => {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <motion.section
      initial={prefersReducedMotion ? false : { opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReducedMotion ? undefined : { opacity: 0, y: 24 }}
      transition={{ duration: 0.34, ease: 'easeOut' }}
      aria-labelledby="discover-swiftship-heading"
      className="relative z-10 w-full max-w-[1060px] mx-auto"
    >
      <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-10 shadow-[0_12px_36px_rgba(28,25,23,0.06)]">
        {/* Top Bar: Brand + Close Button */}
        <div className="flex items-start justify-between gap-4 border-b border-stone-100 pb-6">
          <div>
            <div className="mb-4">
              <SwiftShipLogo />
            </div>
            <h1
              id="discover-swiftship-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917]"
            >
              Discover SwiftShip
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-stone-600">
              Everything you need to manage your courier business in one place.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close feature showcase"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-500 hover:border-stone-300 hover:bg-stone-50 hover:text-[#1C1917] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 13-Feature Card Grid: 1 col mobile, 2 cols tablet, 3 cols desktop */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {SWIFTSHIP_FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.article
                key={feature.title}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: prefersReducedMotion ? 0 : Math.min(index * 0.035, 0.42),
                  ease: 'easeOut',
                }}
                className="group flex h-full flex-col rounded-xl border border-stone-200 bg-[#FAF9F6] p-5 shadow-[0_2px_8px_rgba(28,25,23,0.03)] transition-all duration-200 hover:-translate-y-1 hover:border-stone-300 hover:bg-white hover:shadow-[0_10px_24px_rgba(28,25,23,0.06)]"
              >
                <div className="mb-3.5 flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 bg-white text-[#C96B2B] transition-colors group-hover:border-[#C96B2B]/40">
                  <Icon className="h-[18px] w-[18px]" />
                </div>
                <h2 className="font-display text-sm font-semibold text-[#1C1917]">
                  {feature.title}
                </h2>
                <p className="mt-1.5 text-xs sm:text-[13px] leading-relaxed text-stone-600">
                  {feature.description}
                </p>
              </motion.article>
            );
          })}
        </div>

        {/* Bottom CTA Strip */}
        <div className="mt-9 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-stone-100 pt-7">
          <p className="font-display text-base sm:text-lg font-semibold text-[#1C1917] text-center sm:text-left">
            One Platform. Complete Delivery Management.
          </p>
          <button
            type="button"
            onClick={onGetStarted}
            className="w-full sm:w-auto rounded-lg bg-[#1C1917] px-6 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C96B2B] focus-visible:ring-offset-2"
          >
            Get Started
          </button>
        </div>
      </div>
    </motion.section>
  );
};
