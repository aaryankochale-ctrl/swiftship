import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, X } from 'lucide-react';
import { CardboardPackage, PackageKind } from '../components/auth/CardboardPackage';
import { FeatureShowcase } from '../components/auth/FeatureShowcase';
import { LoginForm } from '../components/auth/LoginForm';
import { RealisticTruckRoad } from '../components/auth/RealisticTruckRoad';
import { SignupForm } from '../components/auth/SignupForm';
import { SwiftShipLogo } from '../components/auth/SwiftShipLogo';
import { ToastContainer } from '../components/ui/ToastContainer';

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const [selectedPkg, setSelectedPkg] = useState<PackageKind | null>(null);
  const [flapsOpen, setFlapsOpen] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [showcaseOpen, setShowcaseOpen] = useState(false);

  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  // Open a package from the 2-package selection stage
  const handleOpenPackage = (kind: PackageKind) => {
    if (isTransitioning || selectedPkg === kind) return;
    clearTimers();

    if (prefersReducedMotion) {
      setSelectedPkg(kind);
      setFlapsOpen(true);
      setFormVisible(true);
      return;
    }

    setIsTransitioning(true);
    setSelectedPkg(kind);
    setFlapsOpen(false);
    setFormVisible(false);

    // 1. Box slides forward & rotates; 2. Flaps open; 3. Form emerges from inside
    schedule(() => setFlapsOpen(true), 170);
    schedule(() => setFormVisible(true), 340);
    schedule(() => setIsTransitioning(false), 680);
  };

  // Fold form back into package, close flaps, and return to 2-package stage
  const handleClosePackage = useCallback(() => {
    if (isTransitioning || !selectedPkg) return;
    clearTimers();

    if (prefersReducedMotion) {
      setFormVisible(false);
      setFlapsOpen(false);
      setSelectedPkg(null);
      return;
    }

    setIsTransitioning(true);
    setFormVisible(false);

    schedule(() => setFlapsOpen(false), 240);
    schedule(() => {
      setSelectedPkg(null);
      setIsTransitioning(false);
    }, 520);
  }, [clearTimers, isTransitioning, prefersReducedMotion, selectedPkg]);

  // Continuous transition: fold current form -> close box -> swap box -> open flaps -> emerge new form
  const handleSwitchPackage = (target: PackageKind) => {
    if (isTransitioning || selectedPkg === target) return;
    clearTimers();

    if (prefersReducedMotion) {
      setSelectedPkg(target);
      setFlapsOpen(true);
      setFormVisible(true);
      return;
    }

    setIsTransitioning(true);
    setFormVisible(false);

    schedule(() => setFlapsOpen(false), 240);
    schedule(() => setSelectedPkg(target), 520);
    schedule(() => setFlapsOpen(true), 740);
    schedule(() => setFormVisible(true), 920);
    schedule(() => setIsTransitioning(false), 1220);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showcaseOpen) {
          setShowcaseOpen(false);
        } else if (selectedPkg) {
          handleClosePackage();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleClosePackage, selectedPkg, showcaseOpen]);

  const handleToggleShowcase = () => {
    setShowcaseOpen((prev) => {
      const next = !prev;
      if (next) {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }
      return next;
    });
  };

  const handleGetStartedFromShowcase = () => {
    setShowcaseOpen(false);
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    if (selectedPkg !== 'login') {
      schedule(() => {
        if (selectedPkg === 'signup') {
          handleSwitchPackage('login');
        } else {
          handleOpenPackage('login');
        }
      }, 120);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="swiftship-auth-stage relative min-h-screen w-full overflow-x-hidden bg-[#FAF9F6] text-[#1C1917] flex flex-col items-center justify-center px-4 pt-14 pb-28 sm:px-8">
        <button
          type="button"
          onClick={() => navigate('/landing')}
          className="fixed left-4 top-4 z-30 inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white/95 px-3.5 py-1.5 text-xs font-medium text-stone-700 shadow-xs hover:border-stone-300 hover:bg-stone-50 hover:text-[#1C1917] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#C96B2B]" />
          <span>Back to Landing</span>
        </button>

        <AnimatePresence mode="wait">
          {showcaseOpen ? (
            <FeatureShowcase
              key="feature-showcase"
              onClose={() => setShowcaseOpen(false)}
              onGetStarted={handleGetStartedFromShowcase}
            />
          ) : (
            <motion.div
              key="packaging-stage"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="w-full flex flex-col items-center"
            >
              {/* Top Brand + Heading */}
              <motion.header
                layout
                transition={{ duration: 0.35, ease: 'easeOut' }}
                className={`relative z-10 text-center transition-all ${
                  selectedPkg ? 'mb-4 sm:mb-6' : 'mb-8 sm:mb-12'
                }`}
              >
                {!selectedPkg && (
                  <div className="mb-3 flex justify-center">
                    <SwiftShipLogo />
                  </div>
                )}
                <h1
                  className={`font-display font-bold tracking-tight text-[#1C1917] ${
                    selectedPkg ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'
                  }`}
                >
                  Welcome to SwiftShip
                </h1>
                <p
                  className={`mt-1.5 text-sm sm:text-base text-stone-600 ${
                    selectedPkg ? 'hidden sm:block' : 'block'
                  }`}
                >
                  Your delivery journey starts here.
                </p>
              </motion.header>

              {/* Main Interactive Packaging Stage */}
              <main className="relative z-10 w-full max-w-[1040px] mx-auto">
                {selectedPkg === null ? (
                  /* === TWO-PACKAGE SELECTION STAGE === */
                  <div className="relative flex flex-col items-center">
                    <div className="relative z-10 flex flex-col sm:flex-row items-center justify-center gap-8 sm:gap-14 lg:gap-20">
                      <CardboardPackage
                        kind="login"
                        isOpen={false}
                        isActive={false}
                        isDimmed={false}
                        bobDelay={0}
                        onSelect={() => handleOpenPackage('login')}
                      />
                      <CardboardPackage
                        kind="signup"
                        isOpen={false}
                        isActive={false}
                        isDimmed={false}
                        bobDelay={0.9}
                        onSelect={() => handleOpenPackage('signup')}
                      />
                    </div>

                    <p className="mt-4 px-2 text-center text-xs font-medium tracking-wide text-stone-500">
                      Select a package to open your dispatch portal · Click the truck below to explore features
                    </p>
                  </div>
                ) : (
                  /* === OPENED PACKAGE + EMERGED AUTHENTICATION PANEL === */
                  <div className="flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-12">
                    {/* Opened Package Stage (stays visible beside/behind the form) */}
                    <motion.div
                      layout
                      initial={prefersReducedMotion ? false : { opacity: 0.7, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ type: 'spring', stiffness: 170, damping: 22 }}
                      className="relative flex flex-col items-center shrink-0"
                    >
                      <button
                        type="button"
                        onClick={handleClosePackage}
                        disabled={isTransitioning}
                        className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-medium text-stone-700 shadow-xs hover:border-stone-300 hover:bg-stone-50 hover:text-[#1C1917] disabled:opacity-50 transition-colors"
                      >
                        <ArrowLeft className="h-3.5 w-3.5 text-[#C96B2B]" />
                        Back to Packages
                      </button>

                      <AnimatePresence mode="wait">
                        <motion.div
                          key={selectedPkg}
                          initial={
                            prefersReducedMotion
                              ? false
                              : { opacity: 0, x: -32, scale: 0.92 }
                          }
                          animate={{ opacity: 1, x: 0, scale: 1 }}
                          exit={
                            prefersReducedMotion
                              ? undefined
                              : { opacity: 0, x: -32, scale: 0.92 }
                          }
                          transition={{ type: 'spring', stiffness: 190, damping: 22 }}
                        >
                          <CardboardPackage
                            kind={selectedPkg}
                            isOpen={flapsOpen}
                            isActive={true}
                            isDimmed={false}
                            disabled={isTransitioning}
                            onSelect={handleClosePackage}
                          />
                        </motion.div>
                      </AnimatePresence>

                      <div
                        aria-hidden="true"
                        className="mt-1 h-px w-64 bg-stone-200"
                      />
                      <span className="mt-2 font-mono text-[11px] uppercase tracking-wider text-stone-500 text-center">
                        {selectedPkg === 'login' ? 'Package 01 · Login' : 'Package 02 · Sign Up'} · Click box to close
                      </span>
                    </motion.div>

                    {/* Floating Authentication Panel Emerging From Inside the Package */}
                    <div className="swiftship-auth-form-wrap pkg-perspective relative w-full max-w-[430px] min-h-[420px] flex items-center justify-center">
                      <AnimatePresence mode="wait">
                        {formVisible && (
                          <motion.div
                            key={selectedPkg}
                            initial={
                              prefersReducedMotion
                                ? { opacity: 0 }
                                : {
                                    opacity: 0,
                                    x: -90,
                                    y: 72,
                                    scale: 0.38,
                                    rotateX: 12,
                                  }
                            }
                            animate={{
                              opacity: 1,
                              x: 0,
                              y: 0,
                              scale: 1,
                              rotateX: 0,
                            }}
                            exit={
                              prefersReducedMotion
                                ? { opacity: 0 }
                                : {
                                    opacity: 0,
                                    x: -80,
                                    y: 65,
                                    scale: 0.36,
                                    rotateX: 10,
                                  }
                            }
                            transition={{
                              type: 'spring',
                              stiffness: 185,
                              damping: 22,
                            }}
                            className="relative w-full rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 shadow-[0_20px_50px_rgba(28,25,23,0.10)]"
                          >
                            {/* Close Button */}
                            <button
                              type="button"
                              onClick={handleClosePackage}
                              disabled={isTransitioning}
                              aria-label="Close package and return"
                              className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-500 hover:border-stone-300 hover:bg-stone-50 hover:text-[#1C1917] disabled:opacity-50 transition-colors"
                            >
                              <X className="h-4 w-4" />
                            </button>

                            {selectedPkg === 'login' ? (
                              <LoginForm
                                onSwitchToSignup={() => handleSwitchPackage('signup')}
                                onSuccessRedirect={() => navigate('/', { replace: true })}
                              />
                            ) : (
                              <SignupForm
                                onSwitchToLogin={() => handleSwitchPackage('login')}
                                onSuccessRedirect={() => navigate('/', { replace: true })}
                              />
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                )}
              </main>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Continuous Clickable Side-View Truck: Pauses when Feature Showcase is open */}
        <RealisticTruckRoad
          paused={showcaseOpen}
          onTruckClick={handleToggleShowcase}
        />

        <ToastContainer />
      </div>
    </MotionConfig>
  );
};
