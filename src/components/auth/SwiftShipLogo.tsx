import React from 'react';

export const SwiftShipLogo: React.FC = () => {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#18181B] text-white">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-5 w-5"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 7h11l4 5-4 5H3l3-5-3-5Z" stroke="#FFFFFF" />
          <path d="M16 12h5" stroke="#C96B2B" />
        </svg>
      </div>
      <span className="font-display text-lg font-bold tracking-tight text-[#111827]">
        SwiftShip
      </span>
    </div>
  );
};
