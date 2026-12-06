import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  User,
  Bell,
  Palette,
  Database,
  Save,
  Sun,
  Moon,
  Download,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ConfirmDialog } from '../components/ui/Modal';

type SettingsTab = 'profile' | 'notifications' | 'preferences' | 'database';

export const SettingsPage: React.FC = () => {
  const { db, settings, updateSettings, addToast, resetDatabase } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = (searchParams.get('tab') as SettingsTab) || 'profile';
  const [activeTab, setActiveTab] = useState<SettingsTab>(
    ['profile', 'notifications', 'preferences', 'database'].includes(initialTab)
      ? initialTab
      : 'profile'
  );

  const [profileForm, setProfileForm] = useState(settings.profile);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    const tabParam = searchParams.get('tab') as SettingsTab | null;
    if (tabParam && ['profile', 'notifications', 'preferences', 'database'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleTabChange = (tab: SettingsTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings((prev) => ({
      ...prev,
      profile: { ...profileForm },
    }));
    addToast('Profile Updated', 'Your administrator profile has been saved.', 'success');
  };

  const toggleNotification = (key: keyof typeof settings.notifications) => {
    updateSettings((prev) => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [key]: !prev.notifications[key],
      },
    }));
    addToast('Preference Saved', 'Notification settings updated.', 'info');
  };

  const handleDownloadBackupJSON = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'swiftship-database-backup.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addToast('Backup Exported', 'Full 14-table JSON backup downloaded.', 'success');
  };

  const tabs: { id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'profile', label: 'Profile Settings', icon: User },
    { id: 'notifications', label: 'Notification Preferences', icon: Bell },
    { id: 'preferences', label: 'Appearance & Theme', icon: Palette },
    { id: 'database', label: 'Database Controls', icon: Database },
  ];

  const tableSummary = [
    { name: 'Customers', count: db.customers.length },
    { name: 'Employees', count: db.employees.length },
    { name: 'Branches', count: db.branches.length },
    { name: 'Couriers', count: db.couriers.length },
    { name: 'Shipments', count: db.shipments.length },
    { name: 'Payments', count: db.payments.length },
    { name: 'Vehicles', count: db.vehicles.length },
    { name: 'Delivery Staff', count: db.deliveryStaff.length },
    { name: 'Tracking', count: db.tracking.length },
    { name: 'Deliveries', count: db.deliveries.length },
    { name: 'Complaints', count: db.complaints.length },
    { name: 'Feedback', count: db.feedback.length },
    { name: 'Routes', count: db.routes.length },
    { name: 'Insurance', count: db.insurance.length },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#101B35] dark:text-white">
          System Settings
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Manage administrator profile, alert rules, theme appearance, and local storage data.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Settings Nav */}
        <div className="lg:col-span-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 space-y-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`w-full flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors text-left ${
                  active
                    ? 'bg-[#3563E9] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-[#F5F7FB] dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Settings Content */}
        <div className="lg:col-span-9 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-6">
              <div className="flex items-center gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
                {!avatarError && profileForm.avatarUrl ? (
                  <img
                    src={profileForm.avatarUrl}
                    alt={profileForm.name}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarError(true)}
                    className="h-16 w-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-[#101B35] text-lg font-bold text-white">
                    {profileForm.name
                      .split(' ')
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join('')}
                  </div>
                )}
                <div>
                  <h3 className="font-display text-lg font-bold text-[#101B35] dark:text-white">
                    {profileForm.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {profileForm.role} · {profileForm.branch}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-[#101B35] dark:text-slate-100 focus:border-[#3563E9] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Role / Designation
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.role}
                    onChange={(e) => setProfileForm((p) => ({ ...p, role: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-[#101B35] dark:text-slate-100 focus:border-[#3563E9] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={profileForm.email}
                    onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-[#101B35] dark:text-slate-100 focus:border-[#3563E9] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-[#101B35] dark:text-slate-100 focus:border-[#3563E9] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Primary Operations Branch
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.branch}
                    onChange={(e) => setProfileForm((p) => ({ ...p, branch: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-[#101B35] dark:text-slate-100 focus:border-[#3563E9] focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#3563E9] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2952CC] transition-colors"
                >
                  <Save className="h-4 w-4" />
                  Save Profile
                </button>
              </div>
            </form>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-5">
              <div>
                <h3 className="font-display text-lg font-bold text-[#101B35] dark:text-white">
                  Notification Preferences
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Configure operational alerts triggered by bookings, delays, and customer tickets.
                </p>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-b border-slate-100 dark:border-slate-800">
                {(
                  [
                    {
                      key: 'bookingAlerts',
                      title: 'New Courier Booking Alerts',
                      desc: 'Receive an alert whenever a consignment is registered across hubs.',
                    },
                    {
                      key: 'deliveryDelays',
                      title: 'Transit & Delivery Delay Warnings',
                      desc: 'Highlight shipments held at checkpoints or exceeding target SLA.',
                    },
                    {
                      key: 'newComplaints',
                      title: 'Customer Complaint Escalations',
                      desc: 'Immediate notification when a new customer ticket is logged.',
                    },
                    {
                      key: 'paymentReceipts',
                      title: 'Payment Settlement Confirmations',
                      desc: 'Notify billing team when UPI or corporate freight invoices clear.',
                    },
                    {
                      key: 'dailySummary',
                      title: 'End-of-Day Operations Digest',
                      desc: 'Automated daily summary of hub throughput and delivery success.',
                    },
                  ] as const
                ).map((item) => {
                  const enabled = settings.notifications[item.key];
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-4 py-4"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#101B35] dark:text-slate-100">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.desc}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        onClick={() => toggleNotification(item.key)}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                          enabled ? 'bg-[#3563E9]' : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            enabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'preferences' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-lg font-bold text-[#101B35] dark:text-white">
                  Appearance &amp; Workspace Theme
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Personalize interface theme, table row spacing, and default sidebar layout.
                </p>
              </div>

              {/* Light / Dark Mode Selector */}
              <div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
                  Color Mode
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      updateSettings((prev) => ({ ...prev, theme: 'light' }));
                      addToast('Theme Changed', 'Switched to Light Enterprise theme.', 'info');
                    }}
                    className={`flex items-center gap-3.5 rounded-xl border p-4 text-left transition-all ${
                      settings.theme === 'light'
                        ? 'border-[#3563E9] bg-[#EBF0FD]/50 dark:bg-blue-950/30 ring-2 ring-[#3563E9]/20'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white border border-slate-200 text-[#101B35]">
                      <Sun className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#101B35] dark:text-white">
                        Light Enterprise
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Soft grey canvas with crisp white surfaces
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      updateSettings((prev) => ({ ...prev, theme: 'dark' }));
                      addToast('Theme Changed', 'Switched to Deep Navy Dark mode.', 'info');
                    }}
                    className={`flex items-center gap-3.5 rounded-xl border p-4 text-left transition-all ${
                      settings.theme === 'dark'
                        ? 'border-[#3563E9] bg-[#EBF0FD]/50 dark:bg-blue-950/30 ring-2 ring-[#3563E9]/20'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#101B35] text-[#21C8D5]">
                      <Moon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#101B35] dark:text-white">
                        Deep Navy Dark
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Low-glare dark workspace for dispatch rooms
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Table Row Density */}
              <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#101B35] dark:text-slate-100">
                    Data Table Row Density
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Adjust vertical row height across all 14 database tables
                  </p>
                </div>
                <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
                  {(['comfortable', 'compact'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() =>
                        updateSettings((prev) => ({ ...prev, density: mode }))
                      }
                      className={`rounded-md px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                        settings.density === mode
                          ? 'bg-white dark:bg-slate-900 text-[#101B35] dark:text-white shadow-sm'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {/* Default Sidebar State */}
              <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#101B35] dark:text-slate-100">
                    Collapse Sidebar by Default
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Start desktop workspace in compact icon-rail mode for wider data tables
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.sidebarCollapsedDefault}
                  onClick={() =>
                    updateSettings((prev) => ({
                      ...prev,
                      sidebarCollapsedDefault: !prev.sidebarCollapsedDefault,
                    }))
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    settings.sidebarCollapsedDefault
                      ? 'bg-[#3563E9]'
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.sidebarCollapsedDefault ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          )}

          {activeTab === 'database' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-lg font-bold text-[#101B35] dark:text-white">
                  Local Database Overview (14 Tables)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  All records persist automatically in browser localStorage across page reloads.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {tableSummary.map((tbl) => (
                  <div
                    key={tbl.name}
                    className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-[#F5F7FB]/60 dark:bg-slate-800/40 px-3.5 py-3 flex items-center justify-between"
                  >
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
                      {tbl.name}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#3563E9] tabular-nums ml-2">
                      {tbl.count}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={handleDownloadBackupJSON}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-[#101B35] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <Download className="h-4 w-4 text-[#3563E9]" />
                  Export JSON Snapshot
                </button>

                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-4 py-2 text-sm font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/50 transition-colors"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset Sample Database
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={resetDatabase}
        title="Reset Sample Database?"
        message="This will restore all 14 SwiftShip tables, activities, and notifications back to the original demonstration dataset. Any unsaved edits will be replaced."
        confirmLabel="Restore Defaults"
        destructive
      />
    </div>
  );
};
