import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  Bell,
  ChevronDown,
  User,
  Settings,
  Download,
  RotateCcw,
  Sun,
  Moon,
  CheckCheck,
  Package,
  Users,
  Building2,
  MapPin,
  X,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SIDEBAR_NAV_ITEMS } from './Sidebar';
import { exportToCSV } from '../../utils/formatters';

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

interface SearchHit {
  id: string;
  label: string;
  sublabel: string;
  category: 'Courier' | 'Customer' | 'Branch' | 'Tracking';
  path: string;
}

export const Topbar: React.FC<TopbarProps> = ({ onOpenMobileMenu }) => {
  const {
    db,
    notifications,
    settings,
    updateSettings,
    markNotificationRead,
    markAllNotificationsRead,
    addToast,
    logout,
  } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const currentNav = useMemo(() => {
    return (
      SIDEBAR_NAV_ITEMS.find((item) => item.path === location.pathname) ||
      SIDEBAR_NAV_ITEMS[0]
    );
  }, [location.pathname]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        (!searchRef.current || !searchRef.current.contains(target)) &&
        (!mobileSearchRef.current || !mobileSearchRef.current.contains(target))
      ) {
        setSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const searchResults = useMemo<SearchHit[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const hits: SearchHit[] = [];

    for (const c of db.couriers) {
      if (c.id.toLowerCase().includes(q) || c.senderId.toLowerCase().includes(q)) {
        const shp = db.shipments.find((s) => s.courierId === c.id);
        hits.push({
          id: c.id,
          label: c.id,
          sublabel: shp ? `${shp.sourceCity} → ${shp.destinationCity} · ${c.weight} kg` : `${c.weight} kg · Booked ${c.bookingDate}`,
          category: 'Courier',
          path: `/tracking?courier=${encodeURIComponent(c.id)}`,
        });
      }
    }

    for (const cust of db.customers) {
      if (
        cust.name.toLowerCase().includes(q) ||
        cust.id.toLowerCase().includes(q) ||
        cust.phone.toLowerCase().includes(q) ||
        cust.address.toLowerCase().includes(q)
      ) {
        hits.push({
          id: cust.id,
          label: cust.name,
          sublabel: `${cust.id} · ${cust.phone}`,
          category: 'Customer',
          path: '/customers',
        });
      }
    }

    for (const br of db.branches) {
      if (
        br.name.toLowerCase().includes(q) ||
        br.city.toLowerCase().includes(q) ||
        br.id.toLowerCase().includes(q)
      ) {
        hits.push({
          id: br.id,
          label: br.name,
          sublabel: `${br.city}, ${br.state} · ${br.pincode}`,
          category: 'Branch',
          path: '/branches',
        });
      }
    }

    for (const trk of db.tracking) {
      if (
        trk.id.toLowerCase().includes(q) ||
        trk.currentLocation.toLowerCase().includes(q)
      ) {
        hits.push({
          id: trk.id,
          label: `${trk.courierId} (${trk.status})`,
          sublabel: trk.currentLocation,
          category: 'Tracking',
          path: `/tracking?courier=${encodeURIComponent(trk.courierId)}`,
        });
      }
    }

    return hits.slice(0, 8);
  }, [searchQuery, db]);

  const handleQuickExport = () => {
    const headers = ['Courier ID', 'Sender ID', 'Receiver ID', 'Booking Date', 'Weight (kg)'];
    const rows = db.couriers.map((c) => [c.id, c.senderId, c.receiverId, c.bookingDate, c.weight]);
    exportToCSV('swiftship-couriers-export.csv', headers, rows);
    addToast('CSV Exported', 'Courier summary report downloaded.', 'success');
    setProfileOpen(false);
  };

  const toggleTheme = () => {
    updateSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const initials = settings.profile.name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const renderSearchDropdown = () => {
    if (!searchOpen || searchQuery.trim().length === 0) return null;
    return (
      <div className="absolute left-0 right-0 mt-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl overflow-hidden z-50">
        {searchResults.length === 0 ? (
          <div className="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No matching records for &ldquo;{searchQuery}&rdquo;
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
            {searchResults.map((hit) => {
              const Icon =
                hit.category === 'Courier'
                  ? Package
                  : hit.category === 'Customer'
                    ? Users
                    : hit.category === 'Branch'
                      ? Building2
                      : MapPin;
              return (
                <li key={`${hit.category}-${hit.id}`}>
                  <button
                    type="button"
                    onClick={() => {
                      navigate(hit.path);
                      setSearchOpen(false);
                      setMobileSearchOpen(false);
                      setSearchQuery('');
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-[#F5F7FB] dark:hover:bg-slate-800 transition-colors"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#3563E9]" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#101B35] dark:text-slate-100 truncate">
                        {hit.label}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {hit.sublabel}
                      </p>
                    </div>
                    <span className="text-[11px] font-medium text-slate-400 shrink-0">
                      {hit.category}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95">
      <div className="h-16 px-4 sm:px-6 flex items-center justify-between gap-3 sm:gap-4">
      {/* Left: Mobile Menu Trigger + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-1 rounded-lg text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-stone-400 dark:text-slate-500 whitespace-nowrap">
            SwiftShip
          </span>
          <span className="hidden sm:inline text-stone-300 dark:text-slate-600">/</span>
          <h1 className="font-display text-base font-bold text-[#1C1917] dark:text-slate-100 truncate">
            {currentNav.label}
          </h1>
        </div>
      </div>

      {/* Center: Global Search Bar */}
      <div ref={searchRef} className="relative flex-1 max-w-md hidden md:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
        <input
          type="text"
          value={searchQuery}
          onFocus={() => setSearchOpen(true)}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setSearchOpen(true);
          }}
          placeholder="Search courier ID, customer, city, branch..."
          className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800/70 pl-9 pr-8 py-2 text-sm text-[#1C1917] dark:text-slate-100 placeholder:text-stone-400 focus:border-[#C96B2B] focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#C96B2B]/15 transition-all"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}

        {renderSearchDropdown()}
      </div>

      {/* Right: Mobile Search, Theme Quick Switch, Notifications, Profile Dropdown */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            setMobileSearchOpen((prev) => !prev);
            setNotifOpen(false);
            setProfileOpen(false);
          }}
          className="md:hidden flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label="Toggle search"
          aria-expanded={mobileSearchOpen}
        >
          {mobileSearchOpen ? <X className="h-[18px] w-[18px]" /> : <Search className="h-[18px] w-[18px]" />}
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle color theme"
        >
          {settings.theme === 'dark' ? (
            <Sun className="h-[18px] w-[18px]" />
          ) : (
            <Moon className="h-[18px] w-[18px]" />
          )}
        </button>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="h-[18px] w-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C96B2B] px-1 text-[10px] font-bold text-white tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="swiftship-notif-popover absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl z-50 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                <span className="text-sm font-bold text-[#101B35] dark:text-slate-100">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#3563E9] hover:text-[#2952CC]"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  You are all caught up.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
                  {notifications.map((n) => (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className={`w-full text-left px-4 py-3 hover:bg-[#F5F7FB] dark:hover:bg-slate-800/70 transition-colors ${
                          !n.read ? 'bg-[#3563E9]/[0.03] dark:bg-[#3563E9]/10' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p
                            className={`text-sm leading-snug ${
                              !n.read
                                ? 'font-semibold text-[#101B35] dark:text-white'
                                : 'font-medium text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {n.title}
                          </p>
                          <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                            {n.time}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                          {n.message}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Profile Dropdown */}
        <div ref={profileRef} className="relative pl-1">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2.5 rounded-lg p-1 pr-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Open profile menu"
          >
            {!avatarError && settings.profile.avatarUrl ? (
              <img
                src={settings.profile.avatarUrl}
                alt={settings.profile.name}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="h-8 w-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#101B35] text-xs font-bold text-white">
                {initials}
              </div>
            )}
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-[#101B35] dark:text-slate-100 leading-tight max-w-[140px] truncate">
                {settings.profile.name}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight max-w-[140px] truncate">
                {settings.profile.role}
              </p>
            </div>
            <ChevronDown className="h-4 w-4 text-slate-400 hidden sm:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl py-1.5 z-50">
              <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
                <p className="text-sm font-semibold text-[#101B35] dark:text-slate-100 truncate">
                  {settings.profile.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {settings.profile.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigate('/settings');
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-[#F5F7FB] dark:hover:bg-slate-800 transition-colors"
              >
                <User className="h-4 w-4 text-slate-400" />
                Profile Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate('/settings?tab=preferences');
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-[#F5F7FB] dark:hover:bg-slate-800 transition-colors"
              >
                <Settings className="h-4 w-4 text-slate-400" />
                Appearance &amp; Theme
              </button>
              <button
                type="button"
                onClick={handleQuickExport}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-[#F5F7FB] dark:hover:bg-slate-800 transition-colors"
              >
                <Download className="h-4 w-4 text-slate-400" />
                Export Couriers CSV
              </button>
              <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
              <button
                type="button"
                onClick={() => {
                  navigate('/landing');
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-[#F5F7FB] dark:hover:bg-slate-800 transition-colors"
              >
                <ExternalLink className="h-4 w-4 text-slate-400" />
                View Landing Page
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate('/settings?tab=database');
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-[#F5F7FB] dark:hover:bg-slate-800 transition-colors"
              >
                <RotateCcw className="h-4 w-4 text-slate-400" />
                Database Controls
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  logout();
                  navigate('/login', { replace: true });
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
      </div>

      {/* Mobile Expandable Search Bar */}
      {mobileSearchOpen && (
        <div
          ref={mobileSearchRef}
          className="md:hidden relative px-4 pb-3 pt-1 border-t border-stone-100 dark:border-slate-800 bg-white dark:bg-slate-900"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search courier ID, customer, city, branch..."
              className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800/70 pl-9 pr-8 py-2 text-sm text-[#1C1917] dark:text-slate-100 placeholder:text-stone-400 focus:border-[#C96B2B] focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#C96B2B]/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            {renderSearchDropdown()}
          </div>
        </div>
      )}
    </header>
  );
};
