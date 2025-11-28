'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/ui/Button';
import LanguageSelector from '@/components/common/LanguageSelector';

interface NavigationItem {
  name: string;
  href: string;
  icon?: React.ReactNode;
  requiresAuth?: boolean;
  isPrimary?: boolean;
}

const getNavigationItems = (t: any): NavigationItem[] => [
  { name: t('navigation.home'), href: '/', isPrimary: true },
  { name: t('navigation.dashboard'), href: '/dashboard', requiresAuth: true, isPrimary: true },
  { name: 'AI Assistant', href: '/ai-study-assistant', requiresAuth: true, isPrimary: true },
  { name: 'Mentorship', href: '/mentorship', requiresAuth: true, isPrimary: true },
  { name: 'Opportunities', href: '/opportunities', requiresAuth: true, isPrimary: true },
  // Secondary items (will go in More menu)
  { name: 'Documents', href: '/documents', requiresAuth: true, isPrimary: false },
  { name: 'Resources', href: '/resources', requiresAuth: true, isPrimary: false },
  { name: 'Scholarships', href: '/scholarships', requiresAuth: true, isPrimary: false },
  { name: t('navigation.community'), href: '/community', requiresAuth: true, isPrimary: false },
  { name: 'Mental Wellness', href: '/mental-wellness', requiresAuth: true, isPrimary: false },
  { name: t('navigation.profile'), href: '/profile', requiresAuth: true, isPrimary: false },
];

const Navigation: React.FC = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();
  const { t } = useTranslation('common');

  const handleLogout = () => {
    logout();
    router.push('/');
    setIsMobileMenuOpen(false);
  };

  const navigationItems = getNavigationItems(t);
  const visibleItems = navigationItems.filter(item =>
    !item.requiresAuth || isAuthenticated
  );

  const primaryItems = visibleItems.filter(item => item.isPrimary);
  const secondaryItems = visibleItems.filter(item => !item.isPrimary);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  const toggleMoreMenu = () => {
    setIsMoreMenuOpen(!isMoreMenuOpen);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target as Node)) {
        setIsMoreMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Get user display name safely
  const getUserDisplayName = () => {
    if (!user) return '';
    // Try different properties that might contain the name
    return (user as any).displayName || user.email || 'User';
  };

  return (
    <nav className="bg-white/80 backdrop-blur-xl shadow-soft border-b border-gray-200/30 sticky top-0 z-50 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <div className="flex-shrink-0 flex items-center">
              <Link href="/" className="text-xl font-display font-bold gradient-text hover:scale-105 transition-transform duration-200" onClick={closeMobileMenu}>
                Margdarshak
              </Link>
            </div>

            {/* Desktop Navigation - Primary Items */}
            <div className="hidden md:ml-6 md:flex md:space-x-4">
              {primaryItems.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`inline-flex items-center px-3 pt-1 border-b-2 text-sm font-medium transition-colors ${pathname === item.href
                      ? 'border-blue-500 text-gray-900'
                      : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                    }`}
                >
                  {item.icon && <span className="mr-2">{item.icon}</span>}
                  {item.name}
                </Link>
              ))}

              {/* More Menu Dropdown - Desktop */}
              {secondaryItems.length > 0 && (
                <div className="relative" ref={moreMenuRef}>
                  <button
                    onClick={toggleMoreMenu}
                    className={`inline-flex items-center px-3 pt-1 border-b-2 text-sm font-medium transition-colors ${secondaryItems.some(item => pathname === item.href)
                        ? 'border-blue-500 text-gray-900'
                        : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                      }`}
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
                    </svg>
                    <span className="ml-1">More</span>
                  </button>

                  {/* Dropdown Menu */}
                  {isMoreMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 rounded-lg shadow-lg bg-white ring-1 ring-black ring-opacity-5 divide-y divide-gray-100 focus:outline-none animate-fadeIn">
                      <div className="py-1">
                        {secondaryItems.map((item) => (
                          <Link
                            key={item.name}
                            href={item.href}
                            onClick={() => setIsMoreMenuOpen(false)}
                            className={`block px-4 py-2 text-sm transition-colors ${pathname === item.href
                                ? 'bg-blue-50 text-blue-700 font-medium'
                                : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                              }`}
                          >
                            {item.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right side - Auth buttons and Language */}
          <div className="hidden md:ml-6 md:flex md:items-center md:space-x-4">
            <LanguageSelector />

            {isAuthenticated ? (
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-700">
                  {getUserDisplayName()}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                >
                  {t('navigation.logout')}
                </Button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link href="/auth/login">
                  <Button variant="outline" size="sm">
                    {t('navigation.login')}
                  </Button>
                </Link>
                <Link href="/auth/register">
                  <Button variant="primary" size="sm">
                    {t('navigation.signup')}
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="flex items-center md:hidden">
            <button
              onClick={toggleMobileMenu}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
            >
              <span className="sr-only">Open main menu</span>
              {isMobileMenuOpen ? (
                <svg className="block h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="block h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-gray-200 bg-white">
          <div className="pt-2 pb-3 space-y-1">
            {visibleItems.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                onClick={closeMobileMenu}
                className={`block pl-3 pr-4 py-2 border-l-4 text-base font-medium ${pathname === item.href
                    ? 'bg-blue-50 border-blue-500 text-blue-700'
                    : 'border-transparent text-gray-500 hover:bg-gray-50 hover:border-gray-300 hover:text-gray-700'
                  }`}
              >
                {item.name}
              </Link>
            ))}
          </div>

          <div className="pt-4 pb-3 border-t border-gray-200">
            <div className="px-4 space-y-3">
              <LanguageSelector />

              {isAuthenticated ? (
                <>
                  <div className="text-sm text-gray-700">
                    {getUserDisplayName()}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleLogout}
                    className="w-full"
                  >
                    {t('navigation.logout')}
                  </Button>
                </>
              ) : (
                <div className="space-y-2">
                  <Link href="/auth/login" onClick={closeMobileMenu}>
                    <Button variant="outline" size="sm" className="w-full">
                      {t('navigation.login')}
                    </Button>
                  </Link>
                  <Link href="/auth/register" onClick={closeMobileMenu}>
                    <Button variant="primary" size="sm" className="w-full">
                      {t('navigation.signup')}
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navigation;