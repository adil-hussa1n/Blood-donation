import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { Sun, Moon, Menu, X, Heart, UserPlus, Flame, Shield, Database, Languages, ExternalLink, LucideIcon, ChevronRight, LogOut, User, Bell, BellOff, BellRing, Wrench, AlertOctagon, RotateCw, Share2 } from 'lucide-react';
import ShareStoriesModal from './ShareStoriesModal';
import { useApp, isDefaultLetterAvatar } from '../context/AppContext';
import DonorWarningAlertModal from './DonorWarningAlertModal';
import InAppBrowserModal from './InAppBrowserModal';
import { detectInAppBrowser, getAndroidChromeIntentUrl } from '../utils/browser';

interface NavigationItem {
  nameKey: string;
  name: string;
  path: string;
  icon: LucideIcon;
}

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const {
    theme,
    toggleTheme,
    isAdmin,
    logoutAdmin,
    currentDonor,
    logoutDonor,
    isDemoMode,
    isMaintenanceMode,
    refreshData,
    language,
    setLanguage,
    t,
    isNotificationsEnabled,
    toggleNotifications,
    isNotificationsSupported,
    accountStatusAlert,
    dismissAccountStatusAlert,
    hasUnreadSupportReply,
    clearUnreadSupportReply,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileMenuAnimKey, setMobileMenuAnimKey] = useState(0);
  const location = useLocation();

  // In-App Browser (Messenger/FB/Instagram) State
  const [showIabModal, setShowIabModal] = useState(false);
  const [dismissedIabBanner, setDismissedIabBanner] = useState(() => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('dismissed_iab_banner') === 'true';
    }
    return false;
  });
  const browserInfo = React.useMemo(() => detectInAppBrowser(), []);

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  const headerRef = React.useRef<HTMLElement | null>(null);

  const toggleMobileMenu = () => {
    setMobileMenuOpen((prev) => {
      if (!prev) setMobileMenuAnimKey((key) => key + 1);
      return !prev;
    });
  };

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Dismiss mobile navbar if user taps outside the header or scrolls on mobile
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };

    const handleScroll = () => {
      setMobileMenuOpen(false);
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [mobileMenuOpen]);

  const navigation: NavigationItem[] = [
    { nameKey: 'searchDonors', name: 'Search Donors', path: '/', icon: Heart },
    {
      nameKey: currentDonor ? 'donorProfileNav' : 'registerUpdate',
      name: currentDonor ? 'Profile' : 'Sign In / Sign Up',
      path: '/register',
      icon: currentDonor ? User : UserPlus,
    },
    { nameKey: 'emergencyRequests', name: 'Emergency Requests', path: '/emergency', icon: Flame },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="min-h-screen flex flex-col transition-colors duration-300">
      {/* Top Banner for Maintenance Mode (when Database loses connection or is unreachable) */}
      {isMaintenanceMode && (
        <div className="bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 text-white text-xs sm:text-sm py-2.5 px-3 sm:px-4 shadow-md flex flex-wrap items-center justify-center gap-2 sm:gap-3 relative z-50">
          <div className="flex items-center gap-1.5 font-bold">
            <Wrench className="w-4 h-4 shrink-0 animate-bounce" />
            <span className="tracking-wide">{t('maintenanceSubtitle')}:</span>
          </div>
          <span className="text-white/90 text-[11px] sm:text-xs font-medium text-center">
            {t('maintenanceNoticeBanner')}
          </span>
          <button
            type="button"
            onClick={() => refreshData(false)}
            className="inline-flex items-center gap-1.5 bg-white/20 hover:bg-white/30 text-white text-[11px] sm:text-xs font-black px-3 py-1 rounded-full border border-white/30 shadow-xs hover:shadow transition-all active:scale-95 cursor-pointer"
          >
            <RotateCw className="w-3 h-3 animate-spin" style={{ animationDuration: '3s' }} />
            <span>{t('maintenanceRetryButton')}</span>
          </button>
        </div>
      )}

      {/* Top Banner for Demo Mode */}
      {isDemoMode && !isMaintenanceMode && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 text-amber-700 dark:text-amber-300 text-xs py-2 px-4 text-center font-medium flex items-center justify-center gap-1.5 backdrop-blur-sm">
          <Database className="w-3.5 h-3.5" />
          <span>Demo Mode Enabled: Data is saved locally in your browser. Start backend server to connect to MySQL.</span>
        </div>
      )}

      {/* Top Banner for In-App Browser (Messenger / Facebook / Instagram) */}
      {browserInfo.isInApp && !dismissedIabBanner && (
        <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white text-xs sm:text-sm py-2 px-3 sm:px-4 shadow-md flex items-center justify-between gap-2 z-50">
          <div className="flex items-center gap-2 overflow-hidden">
            <span className="text-sm shrink-0">📱</span>
            <span className="text-[11px] sm:text-xs font-medium truncate">
              {language === 'bn' 
                ? `${browserInfo.appName || 'মেসেঞ্জার'}-এ দেখছেন। পূর্ণ সুবিধা ও গুগল সাইন-ইনের জন্য ক্রোম বা সাফারিতে খুলুন।` 
                : `Viewing inside ${browserInfo.appName || 'Messenger'}. Open in Chrome or Safari for full Google Sign-In.`}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {browserInfo.isAndroid ? (
              <a
                href={getAndroidChromeIntentUrl()}
                className="inline-flex items-center gap-1 bg-white/20 hover:bg-white/30 text-white text-[11px] sm:text-xs font-bold px-2.5 py-1 rounded-full border border-white/30 transition-all active:scale-95"
              >
                <span>{language === 'bn' ? 'ক্রোমে খুলুন' : 'Open in Chrome'}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setShowIabModal(true)}
                className="inline-flex items-center gap-1 bg-white/20 hover:bg-white/30 text-white text-[11px] sm:text-xs font-bold px-2.5 py-1 rounded-full border border-white/30 transition-all active:scale-95 cursor-pointer"
              >
                <span>{language === 'bn' ? 'কীভাবে খুলবেন' : 'How to Open'}</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setDismissedIabBanner(true);
                sessionStorage.setItem('dismissed_iab_banner', 'true');
              }}
              className="p-1 text-white/70 hover:text-white rounded transition-colors cursor-pointer"
              aria-label="Dismiss banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Header */}
      <header ref={headerRef} className="sticky top-0 z-40 w-full glass-panel border-b transition-all duration-300 backdrop-blur-md relative" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="site-container-fluid px-3 sm:px-6 lg:px-8 2xl:px-10">
          <div className="flex justify-between h-16 items-center">

            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5 group shrink-0">
              <div className="relative flex items-center justify-center w-10 h-10 group-hover:scale-105 transition-all duration-300">
                <img
                  src="/logo.png"
                  alt="Darun Donors Logo"
                  width="40"
                  height="40"
                  fetchPriority="high"
                  decoding="sync"
                  className="w-full h-full object-contain drop-shadow-md"
                />
              </div>
              <div className="flex flex-col text-left">
                <span className="font-extrabold text-sm md:text-base leading-tight tracking-tight text-slate-900 dark:text-white group-hover:text-red-500 dark:group-hover:text-red-400 transition-colors">
                  Darun Donors
                </span>
                <span className="text-[10px] sm:text-[11px] font-bold tracking-wider text-red-500 dark:text-red-400">
                  Save Lives
                </span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex lg:space-x-0.5 xl:space-x-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                return (
                  <Link
                    key={item.nameKey}
                    to={item.path}
                    className={`flex items-center lg:gap-1 xl:gap-1.5 lg:px-2 lg:py-1.5 xl:px-3 xl:py-2 rounded-xl lg:text-[11px] xl:text-xs 2xl:text-sm font-semibold whitespace-nowrap transition-all duration-200 ${active
                      ? 'bg-red-500 text-white shadow-md shadow-red-500/10'
                      : 'text-slate-600 hover:text-red-500 dark:text-zinc-400 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-zinc-900'
                      }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t(item.nameKey)}
                  </Link>
                );
              })}
              {isAdmin && (
                <Link
                  to="/darun"
                  className={`flex items-center lg:gap-1 xl:gap-1.5 lg:px-2 lg:py-1.5 xl:px-3 xl:py-2 rounded-xl lg:text-[11px] xl:text-xs 2xl:text-sm font-semibold whitespace-nowrap transition-all duration-200 ${isActive('/adil')
                    ? 'bg-red-500 text-white shadow-md'
                    : 'text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20'
                    }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  {t('adminDashboard')}
                </Link>
              )}
            </nav>

            {/* Actions (Theme toggle + Mobile menu) */}
            <div className="flex items-center gap-1.5 lg:gap-1.5 xl:gap-2">
              {/* Language Selector */}
              <button
                onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
                className="flex items-center gap-1.5 px-2.5 h-9 sm:h-10 lg:h-9 xl:h-9.5 rounded-xl text-slate-500 hover:text-red-500 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-red-400 dark:hover:bg-zinc-900 transition-all duration-200 border border-slate-200/50 dark:border-zinc-800/50 shadow-xs text-xs font-bold cursor-pointer shrink-0"
                title={language === 'en' ? 'Switch to Bangla' : 'ইংরেজিতে পরিবর্তন করুন'}
              >
                <Languages className="w-4 h-4 sm:w-4.5 sm:h-4.5 lg:w-3.5 lg:h-3.5 text-red-500 animate-pulse" />
                <span className="text-xs lg:text-[11px] tracking-tight">{language === 'en' ? 'EN' : 'বাং'}</span>
              </button>

              {/* Emergency Alert Notification Bell (Desktop only; in mobile devices it appears in the dropdown menu) */}
              {isNotificationsSupported && currentDonor && (
                <button
                  onClick={toggleNotifications}
                  className={`hidden lg:flex relative w-9 h-9 xl:w-9.5 xl:h-9.5 items-center justify-center rounded-xl transition-all duration-200 border shadow-xs cursor-pointer group active:scale-95 ${isNotificationsEnabled
                    ? 'bg-gradient-to-br from-rose-500/15 to-red-500/10 border-rose-500/40 text-rose-600 dark:text-rose-400 hover:from-rose-500/25 hover:to-red-500/20 shadow-sm shadow-rose-500/15'
                    : 'text-slate-500 hover:text-red-500 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-red-400 dark:hover:bg-zinc-900 border-slate-200/50 dark:border-zinc-800/50'
                    }`}
                  aria-label="Toggle Emergency Alerts"
                  title={isNotificationsEnabled ? (t('alertsActiveButton') || 'Emergency Alerts Active') : (t('enableAlertsButton') || 'Enable Emergency Blood Alerts')}
                >
                  {isNotificationsEnabled ? (
                    <span className="relative flex items-center justify-center">
                      <BellRing className="w-4 h-4 xl:w-4.5 xl:h-4.5 text-rose-500 animate-bell-swing" />
                    </span>
                  ) : (
                    <Bell className="w-4 h-4 xl:w-4 xl:h-4 group-hover:scale-110 transition-transform" />
                  )}
                </button>
              )}

              {/* Theme Toggle (Dark Mode / Light Mode Switch) */}
              <button
                onClick={(e) => toggleTheme(e)}
                className="w-9 h-9 sm:w-10 sm:h-10 lg:w-9 lg:h-9 xl:w-9.5 xl:h-9.5 rounded-xl flex items-center justify-center text-slate-500 hover:text-red-500 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-red-400 dark:hover:bg-zinc-900 transition-all duration-200 border border-slate-200/50 dark:border-zinc-800/50 shadow-xs cursor-pointer group active:scale-95 shrink-0"
                aria-label="Toggle Theme"
                title={theme === 'dark' ? 'Switch to Light mode' : 'Switch to Dark mode'}
              >
                <span className="inline-flex items-center justify-center transition-transform duration-300 group-hover:rotate-12">
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4 sm:w-4.5 sm:h-4.5 lg:w-4 lg:h-4 text-amber-400" />
                  ) : (
                    <Moon className="w-4 h-4 sm:w-4.5 sm:h-4.5 lg:w-4 lg:h-4" />
                  )}
                </span>
              </button>

              {currentDonor && (
                <Link
                  to="/register"
                  className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-bold transition-all shadow-sm group"
                  title="View your donor profile"
                >
                  {currentDonor.avatar_url && !isDefaultLetterAvatar(currentDonor.avatar_url) ? (
                    <img
                      src={currentDonor.avatar_url}
                      alt={currentDonor.name || 'Donor'}
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded-full object-cover border border-emerald-500/40 shrink-0"
                    />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  )}
                  <span className="max-w-[110px] truncate">{currentDonor.name || currentDonor.phone}</span>
                  {currentDonor.blood_group && (
                    <span className="px-1.5 py-0.2 rounded-md bg-red-600 text-white font-black text-[10px] shadow-xs">
                      {currentDonor.blood_group}
                    </span>
                  )}
                </Link>
              )}

              {isAdmin && (
                <button
                  onClick={logoutAdmin}
                  className="hidden lg:block lg:px-2 lg:py-1 xl:px-3 xl:py-1.5 rounded-lg lg:text-[11px] xl:text-xs font-semibold border border-rose-500/30 text-rose-500 hover:bg-rose-500 hover:text-white transition-all duration-200 cursor-pointer"
                >
                  {t('logoutAdmin')}
                </button>
              )}

              {/* Hamburger Menu */}
              <button
                onClick={toggleMobileMenu}
                className="lg:hidden relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl text-slate-500 hover:text-red-500 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-red-400 dark:hover:bg-zinc-900 transition-colors duration-200 border border-slate-200/50 dark:border-zinc-800/50 shadow-xs cursor-pointer shrink-0"
                aria-expanded={mobileMenuOpen}
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              >
                <Menu
                  className={`w-5 h-5 mobile-menu-icon absolute inset-0 m-auto ${mobileMenuOpen ? 'mobile-menu-icon--menu-hidden' : 'mobile-menu-icon--menu'
                    }`}
                />
                <X
                  className={`w-5 h-5 mobile-menu-icon absolute inset-0 m-auto ${mobileMenuOpen ? 'mobile-menu-icon--close-visible' : 'mobile-menu-icon--close'
                    }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation */}
        <div
          className={`lg:hidden mobile-nav-shell rounded-b-3xl overflow-hidden ${mobileMenuOpen ? 'mobile-nav-shell--open' : ''}`}
          aria-hidden={!mobileMenuOpen}
        >
          <div className="mobile-nav-dropdown">
            <div key={mobileMenuAnimKey} className="mobile-nav-dropdown__inner space-y-1">
              {/* Logged-in User Profile Header in Mobile Menu */}
              {currentDonor && (
                <div
                  style={{ animationDelay: '60ms' }}
                  className="mobile-nav-item mb-2.5 p-3 rounded-2xl bg-gradient-to-r from-red-500/10 via-rose-500/10 to-transparent dark:from-red-950/40 dark:via-rose-950/30 border border-red-500/20 dark:border-red-900/40"
                >
                  <div className="flex items-center justify-between gap-3">
                    <Link
                      to="/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 min-w-0 flex-1 group"
                    >
                      <div className="relative shrink-0">
                        {currentDonor.avatar_url && !isDefaultLetterAvatar(currentDonor.avatar_url) ? (
                          <img
                            src={currentDonor.avatar_url}
                            alt={currentDonor.name || 'Donor'}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                              const fallback = (e.target as HTMLElement).nextElementSibling as HTMLElement;
                              if (fallback) fallback.style.display = 'flex';
                            }}
                            className="w-11 h-11 rounded-full object-cover border-2 border-red-500/40 shadow-sm"
                          />
                        ) : null}
                        <div
                          className={`w-11 h-11 rounded-full bg-gradient-to-br from-red-650 via-red-600 to-rose-600 text-white font-black text-sm shadow-sm items-center justify-center tracking-tight border-2 border-red-400/40 ${currentDonor.avatar_url && !isDefaultLetterAvatar(currentDonor.avatar_url) ? 'hidden' : 'flex'}`}
                        >
                          {currentDonor.blood_group || currentDonor.name?.charAt(0).toUpperCase() || <User className="w-5 h-5" />}
                        </div>
                        {currentDonor.avatar_url && !isDefaultLetterAvatar(currentDonor.avatar_url) && currentDonor.blood_group && (
                          <span className="absolute -bottom-1 -right-1 bg-red-600 text-white text-[10px] font-black px-1.5 py-0.2 rounded-md shadow-sm border border-white dark:border-zinc-900 leading-tight">
                            {currentDonor.blood_group}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 text-left">
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate group-hover:text-red-500 transition-colors">
                            {currentDonor.name || 'Donor Member'}
                          </h4>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 truncate flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                          <span>{currentDonor.phone || currentDonor.email || t('verifiedDonorBadge')}</span>
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-red-500 transition-transform group-hover:translate-x-0.5 shrink-0" />
                    </Link>
                    <button
                      onClick={() => setShowLogoutConfirm(true)}
                      title={t('signOutLabel') || 'Sign Out'}
                      aria-label="Log out donor"
                      className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors shrink-0 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {navigation.map((item, index) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                return (
                  <Link
                    key={item.nameKey}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    style={{ animationDelay: mobileMenuOpen ? `${100 + index * 45}ms` : '0ms' }}
                    tabIndex={mobileMenuOpen ? 0 : -1}
                    className={`mobile-nav-item flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-colors duration-200 ${active
                      ? 'bg-red-500 text-white shadow-md'
                      : 'text-slate-600 hover:text-red-500 dark:text-zinc-400 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-zinc-900'
                      }`}
                  >
                    <Icon className="w-5 h-5" />
                    {t(item.nameKey)}
                  </Link>
                );
              })}
              {isAdmin && (
                <Link
                  to="/darun"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{ animationDelay: mobileMenuOpen ? `${100 + navigation.length * 45}ms` : '0ms' }}
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  className={`mobile-nav-item flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-colors duration-200 ${isActive('/adil') ? 'bg-red-500 text-white' : 'text-rose-500'
                    }`}
                >
                  <Shield className="w-5 h-5" />
                  {t('adminDashboard')}
                </Link>
              )}
              {isAdmin && (
                <button
                  onClick={() => {
                    logoutAdmin();
                    setMobileMenuOpen(false);
                  }}
                  style={{ animationDelay: mobileMenuOpen ? `${100 + (navigation.length + 1) * 45}ms` : '0ms' }}
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  className="mobile-nav-item w-full text-left flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium border border-rose-500/20 text-rose-500 hover:bg-rose-500 hover:text-white transition-colors duration-200 cursor-pointer"
                >
                  <Shield className="w-5 h-5" />
                  {t('logoutAdmin')}
                </button>
              )}

              {/* Notification toggle in mobile menu */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {isNotificationsSupported && currentDonor && (
                  <button
                    onClick={() => {
                      toggleNotifications();
                      setMobileMenuOpen(false);
                    }}
                    style={{ animationDelay: mobileMenuOpen ? `${100 + (navigation.length + 2) * 45}ms` : '0ms' }}
                    tabIndex={mobileMenuOpen ? 0 : -1}
                    className={`mobile-nav-item flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all duration-200 cursor-pointer border ${isNotificationsEnabled
                      ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25 shadow-xs'
                      : 'bg-slate-50 dark:bg-zinc-900/70 text-slate-600 hover:text-red-500 dark:text-zinc-300 border-slate-200/70 dark:border-zinc-800'
                      }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isNotificationsEnabled ? (
                        <BellRing className="w-4 h-4 text-rose-500 animate-bell-swing shrink-0" />
                      ) : (
                        <BellOff className="w-4 h-4 shrink-0" />
                      )}
                      <span className="truncate">{isNotificationsEnabled ? (t('alertsActiveButton') || 'Alerts') : (t('enableAlertsButton') || 'Alerts')}</span>
                    </div>
                    <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-md shrink-0 ${isNotificationsEnabled ? 'bg-rose-500 text-white' : 'bg-slate-200 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400'}`}>
                      {isNotificationsEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setShowShareModal(true);
                  }}
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  className={`mobile-nav-item flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-bold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 transition-all duration-200 cursor-pointer ${
                    !(isNotificationsSupported && currentDonor) ? 'col-span-2' : ''
                  }`}
                >
                  <Share2 className="w-4 h-4 shrink-0" />
                  <span className="truncate">{language === 'bn' ? 'শেয়ার করুন' : 'Share Story'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Full Screen Blurred Backdrop for Mobile Navigation (Rendered in Portal to escape header backdrop-filter bug) */}
      {typeof document !== 'undefined' && createPortal(
        <div
          className={`lg:hidden fixed inset-0 z-35 transition-all duration-300 ${mobileMenuOpen
            ? 'opacity-100 pointer-events-auto backdrop-blur-md bg-slate-900/40 dark:bg-black/60'
            : 'opacity-0 pointer-events-none'
            }`}
          style={{ top: 'calc(4rem + env(safe-area-inset-top, 0px))' }}
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />,
        document.body
      )}

      {/* Main Body */}
      <main className="flex-grow site-container-fluid px-4 sm:px-6 lg:px-8 2xl:px-10 py-4 sm:py-6 md:py-8 animate-fade-in">
        {children}
      </main>

      {/* Footer */}
      <footer className="w-full py-5 sm:py-8 mt-6 sm:mt-12 glass-panel border-t border-slate-200/50 dark:border-zinc-800/50 text-center" style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}>
        <div className="site-container-fluid px-3 sm:px-6 lg:px-8 2xl:px-10 flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6">
          <div className="flex flex-col items-center md:items-start gap-1.5">
            <div className="flex items-center gap-2">
              <Heart className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-500 fill-current animate-pulse" />
              <span className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-white">
                © {new Date().getFullYear()} Darun Donors
              </span>
              <span className="text-slate-300 dark:text-zinc-700">|</span>
              <Link
                to="/support"
                className="text-xs sm:text-sm font-bold text-slate-500 hover:text-red-500 dark:text-zinc-400 dark:hover:text-red-400 transition-colors"
              >
                {t('supportTitle')}
              </Link>
              <span className="text-slate-300 dark:text-zinc-700">|</span>
              <Link
                to="/terms"
                className="text-xs sm:text-sm font-bold text-slate-500 hover:text-red-500 dark:text-zinc-400 dark:hover:text-red-400 transition-colors"
              >
                {t('termsNav')}
              </Link>
              <span className="text-slate-300 dark:text-zinc-700">|</span>
              <Link
                to="/privacy"
                className="text-xs sm:text-sm font-bold text-slate-500 hover:text-red-500 dark:text-zinc-400 dark:hover:text-red-400 transition-colors"
              >
                {t('privacyNav')}
              </Link>
              <span className="text-slate-300 dark:text-zinc-700">|</span>
              <Link
                to="/install"
                className="text-xs sm:text-sm font-bold text-slate-500 hover:text-red-500 dark:text-zinc-400 dark:hover:text-red-400 transition-colors inline-flex items-center gap-1"
              >
                {t('appInstallNav')}
              </Link>
              <span className="hidden md:inline text-slate-300 dark:text-zinc-700">|</span>
              <button
                type="button"
                onClick={() => setShowShareModal(true)}
                className="hidden md:inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-rose-600 hover:text-rose-500 dark:text-rose-400 dark:hover:text-rose-300 transition-colors cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'শেয়ার করুন' : 'Share'}</span>
              </button>
            </div>
            <span className="text-[10px] sm:text-xs text-slate-500 dark:text-zinc-400 font-semibold tracking-wide">
              A Humanitarian Initiative by <a href="https://daruntech.com" target="_blank" rel="noopener noreferrer" className="font-extrabold text-purple-600 dark:text-purple-400 hover:underline">Darun Tech Private Limited</a>
            </span>
          </div>

          {/* Darun Tech Advertisement & Attribution Badge */}
          <div className="flex flex-col items-center md:items-end gap-1.5">
            <a
              href="https://daruntech.com"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-purple-500/10 via-fuchsia-500/10 to-indigo-500/10 dark:from-purple-950/40 dark:via-fuchsia-950/30 dark:to-indigo-950/40 border border-purple-500/25 hover:border-purple-500/50 shadow-xs hover:shadow-md hover:scale-[1.02] transition-all duration-300"
              title="Visit Darun Tech Private Limited - daruntech.com"
            >
              <div className="w-8 h-8 rounded-xl bg-white p-1 shadow-xs flex items-center justify-center shrink-0 border border-purple-200/50 dark:border-purple-800/40 group-hover:rotate-6 transition-transform duration-300">
                <img
                  src="/daruntech-icon.png"
                  alt="Darun Tech Icon"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="text-left md:text-right">
                <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-purple-700 dark:text-purple-300 block leading-tight">
                  Designed & Developed by
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors leading-tight">
                    Darun Tech Private Limited
                  </span>
                  <ExternalLink className="w-3 h-3 text-purple-500 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
            </a>
          </div>
        </div>
      </footer>
      {/* Account Reactivated / Support Reply Attention Banner (Fixed at bottom of screen) */}
      {hasUnreadSupportReply && location.pathname !== '/support' && (
        <div
          className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[95] w-[calc(100%-1.5rem)] max-w-xl rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 text-white py-2.5 px-4 text-xs font-bold flex items-center justify-between gap-3 shadow-2xl shadow-emerald-950/40 border border-emerald-400/30 animate-fade-in"
          style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        >
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-white animate-ping" />
            {language === 'bn'
              ? 'অ্যাডমিন আপনার সাপোর্ট মেসেজের উত্তর দিয়েছেন!'
              : 'Admin replied to your support message!'}
          </span>
          <Link
            to="/support#my-support-messages"
            onClick={clearUnreadSupportReply}
            className="px-2.5 py-0.5 rounded-lg bg-white text-emerald-700 font-extrabold hover:bg-emerald-50 transition-colors shrink-0"
          >
            {language === 'bn' ? 'উত্তর দেখুন →' : 'View Reply →'}
          </Link>
          <button
            type="button"
            onClick={clearUnreadSupportReply}
            aria-label="Dismiss notification"
            className="p-1 rounded-md hover:bg-white/20 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <DonorWarningAlertModal />
      <ShareStoriesModal isOpen={showShareModal} onClose={() => setShowShareModal(false)} />
      {accountStatusAlert && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden animate-scale-up">
            <div className={`h-2 w-full ${accountStatusAlert === 'suspended' ? 'bg-gradient-to-r from-red-600 via-rose-500 to-red-600' : 'bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500'}`} />
            <div className="p-6 sm:p-7 flex flex-col items-center text-center space-y-4">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center border ${
                accountStatusAlert === 'suspended'
                  ? 'bg-red-500/10 border-red-500/25 text-red-600 dark:text-red-400'
                  : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400'
              }`}>
                {accountStatusAlert === 'suspended' ? (
                  <AlertOctagon className="w-8 h-8" />
                ) : (
                  <Shield className="w-8 h-8" />
                )}
              </div>

              <div className="space-y-1.5">
                <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                  {accountStatusAlert === 'suspended'
                    ? (language === 'bn' ? 'অ্যাকাউন্ট স্থগিত করা হয়েছে' : 'Account Suspended')
                    : (language === 'bn' ? 'অ্যাকাউন্ট পুনরায় সক্রিয় হয়েছে!' : 'Account Reactivated!')}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
                  {accountStatusAlert === 'suspended'
                    ? (language === 'bn'
                        ? 'আপনার ডোনার অ্যাকাউন্টটি Darun Tech কর্তৃক স্থগিত করা হয়েছে। আরও তথ্যের জন্য অনুগ্রহ করে সহায়তা কেন্দ্রে যোগাযোগ করুন।'
                        : 'Your donor account has been suspended by Darun Tech. Please contact support for more information.')
                    : (language === 'bn'
                        ? 'আপনার ডোনার অ্যাকাউন্টটি Darun Tech কর্তৃক আনব্লক এবং পুনরায় সক্রিয় করা হয়েছে। জীবন বাঁচাতে এগিয়ে আসার জন্য ধন্যবাদ!'
                        : 'Your donor account has been unblocked and reactivated by Darun Tech. Thank you for continuing to save lives!')}
                </p>
              </div>

              <div className="w-full flex flex-col sm:flex-row gap-2.5 pt-2">
                {accountStatusAlert === 'suspended' && (
                  <button
                    type="button"
                    onClick={() => dismissAccountStatusAlert('/support')}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-bold text-xs sm:text-sm transition-colors text-center cursor-pointer"
                  >
                    {language === 'bn' ? 'সহায়তায় যোগাযোগ' : 'Contact Support'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => dismissAccountStatusAlert()}
                  className={`flex-1 py-2.5 px-4 rounded-xl text-white font-extrabold text-xs sm:text-sm shadow-md transition-all active:scale-[0.98] cursor-pointer ${
                    accountStatusAlert === 'suspended'
                      ? 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 shadow-red-500/20'
                      : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-emerald-500/20'
                  }`}
                >
                  {language === 'bn' ? 'বুঝেছি' : 'OK, Got It'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {showLogoutConfirm && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in"
          onClick={() => setShowLogoutConfirm(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-2xl p-6 space-y-5 animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-red-500/10 dark:bg-red-500/15 border border-red-500/20 flex items-center justify-center text-red-600 dark:text-red-400">
                <LogOut className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
                  {language === 'bn' ? 'লগআউট নিশ্চিত করুন' : 'Confirm Sign Out'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 leading-relaxed">
                  {language === 'bn'
                    ? 'আপনি কি নিশ্চিত যে আপনি আপনার ডোনার অ্যাকাউন্ট থেকে লগআউট করতে চান?'
                    : 'Are you sure you want to log out of your donor account?'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
              >
                {language === 'bn' ? 'বাতিল করুন' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutConfirm(false);
                  logoutDonor();
                  setMobileMenuOpen(false);
                }}
                className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-red-500/20 transition-all active:scale-[0.98] cursor-pointer"
              >
                {language === 'bn' ? 'লগআউট' : 'Log Out'}
              </button>
            </div>
          </div>
        </div>
      )}
      <InAppBrowserModal
        isOpen={showIabModal}
        onClose={() => setShowIabModal(false)}
      />
    </div>
  );
}
