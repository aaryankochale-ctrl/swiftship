import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { MotionConfig, motion, useReducedMotion } from 'motion/react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { ToastContainer } from '../ui/ToastContainer';
import { useApp } from '../../context/AppContext';

export const AppLayout: React.FC = () => {
  const { settings } = useApp();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const [collapsed, setCollapsed] = useState(settings.sidebarCollapsedDefault);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setCollapsed(settings.sidebarCollapsedDefault);
  }, [settings.sidebarCollapsedDefault]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex bg-[#FAF9F6] dark:bg-[#0B1221] text-[#1C1917] dark:text-slate-100">
        <Sidebar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <Topbar onOpenMobileMenu={() => setMobileOpen(true)} />
          <main className="swiftship-main-shell flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
            <motion.div
              key={location.pathname}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </main>
        </div>

        <ToastContainer />
      </div>
    </MotionConfig>
  );
};
