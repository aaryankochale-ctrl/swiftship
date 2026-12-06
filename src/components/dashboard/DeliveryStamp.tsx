import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface DeliveryStampProps {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const DeliveryStamp: React.FC<DeliveryStampProps> = ({
  label = 'DELIVERED',
  size = 'md',
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();

  const sizing =
    size === 'sm'
      ? 'px-2 py-0.5 text-[9px] border-[1.5px]'
      : size === 'lg'
        ? 'px-4 py-1.5 text-sm border-[2.5px]'
        : 'px-2.5 py-1 text-[11px] border-2';

  return (
    <motion.div
      initial={
        prefersReducedMotion
          ? { opacity: 0.92, scale: 1, rotate: -9 }
          : { opacity: 0, scale: 1.75, rotate: -18 }
      }
      animate={{ opacity: 0.92, scale: 1, rotate: -9 }}
      transition={{
        type: 'spring',
        stiffness: 320,
        damping: 20,
      }}
      aria-label={`${label} stamp`}
      className={`inline-flex items-center justify-center rounded-[4px] border-[#C2410C] bg-[#FFF7ED]/85 dark:bg-orange-950/50 font-mono font-extrabold uppercase tracking-[0.18em] text-[#C2410C] dark:text-orange-400 shadow-[inset_0_0_0_1px_rgba(194,65,12,0.28)] select-none ${sizing} ${className}`}
    >
      {label}
    </motion.div>
  );
};
