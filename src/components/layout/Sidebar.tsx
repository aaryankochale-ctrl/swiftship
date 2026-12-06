import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  Building2,
  Package,
  Ship,
  CreditCard,
  Truck,
  UserCheck,
  MapPin,
  ClipboardCheck,
  MessageSquareWarning,
  Star,
  Route,
  ShieldCheck,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';

export interface NavItemConfig {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  group: string;
}

export const SIDEBAR_NAV_ITEMS: NavItemConfig[] = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard, group: 'Overview' },

  { label: 'Customers', path: '/customers', icon: Users, group: 'Organization' },
  { label: 'Employees', path: '/employees', icon: Briefcase, group: 'Organization' },
  { label: 'Branches', path: '/branches', icon: Building2, group: 'Organization' },

  { label: 'Couriers', path: '/couriers', icon: Package, group: 'Logistics' },
  { label: 'Shipments', path: '/shipments', icon: Ship, group: 'Logistics' },
  { label: 'Payments', path: '/payments', icon: CreditCard, group: 'Logistics' },
  { label: 'Routes', path: '/routes', icon: Route, group: 'Logistics' },
  { label: 'Insurance', path: '/insurance', icon: ShieldCheck, group: 'Logistics' },

  { label: 'Vehicles', path: '/vehicles', icon: Truck, group: 'Fleet & Dispatch' },
  { label: 'Delivery Staff', path: '/delivery-staff', icon: UserCheck, group: 'Fleet & Dispatch' },
  { label: 'Tracking', path: '/tracking', icon: MapPin, group: 'Fleet & Dispatch' },
  { label: 'Delivery', path: '/deliveries', icon: ClipboardCheck, group: 'Fleet & Dispatch' },

  { label: 'Complaints', path: '/complaints', icon: MessageSquareWarning, group: 'Customer Care' },
  { label: 'Feedback', path: '/feedback', icon: Star, group: 'Customer Care' },

  { label: 'Reports', path: '/reports', icon: BarChart3, group: 'Intelligence' },
  { label: 'Settings', path: '/settings', icon: Settings, group: 'Intelligence' },
];

const NAV_GROUPS = [
  'Overview',
  'Organization',
  'Logistics',
  'Fleet & Dispatch',
  'Customer Care',
  'Intelligence',
];

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const renderNavContent = (isCompact: boolean) => (
    <div className="flex h-full flex-col bg-[#1C1917] text-stone-200 select-none">
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between px-4 border-b border-white/10">
        <NavLink
          to="/"
          onClick={onCloseMobile}
          className="flex items-center gap-3 min-w-0"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#292524] border border-white/10 text-white shadow-xs">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 7h11l4 5-4 5H3l3-5-3-5Z" stroke="#FFFFFF" />
              <path d="M16 12h5" stroke="#C96B2B" />
            </svg>
          </div>
          {!isCompact && (
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap truncate">
              SwiftShip
            </span>
          )}
        </NavLink>

        {/* Mobile close button */}
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Desktop collapse toggle */}
        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden lg:flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          title={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCompact ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Scrollable Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Main navigation">
        {NAV_GROUPS.map((groupName) => {
          const items = SIDEBAR_NAV_ITEMS.filter((item) => item.group === groupName);
          return (
            <div key={groupName}>
              {!isCompact ? (
                <p className="px-2.5 mb-1.5 text-[11px] font-medium text-slate-400/80 tracking-wide">
                  {groupName}
                </p>
              ) : (
                <div className="mx-2 my-2 border-t border-white/10 first:hidden" />
              )}
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        end={item.path === '/'}
                        onClick={onCloseMobile}
                        title={isCompact ? item.label : undefined}
                        className={({ isActive }) =>
                          `group flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors duration-150 whitespace-nowrap ${
                            isActive
                              ? 'bg-[#C96B2B] text-white shadow-xs'
                              : 'text-stone-300 hover:bg-white/8 hover:text-white'
                          } ${isCompact ? 'justify-center px-2' : ''}`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <Icon
                              className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                                isActive
                                  ? 'text-white'
                                  : 'text-stone-400 group-hover:text-[#DFC7A7]'
                              }`}
                            />
                            {!isCompact && <span className="truncate">{item.label}</span>}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
    </div>
  );

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#1C1917]/50 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Mobile Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-200 ease-out lg:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {renderNavContent(false)}
      </aside>

      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-white/10 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(collapsed)}</div>
      </aside>
    </>
  );
};
