import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bot, Shield, FileText, Trash2, LogIn, Mail } from 'lucide-react';
import { LEGAL_CONFIG } from '../../config/legalConfig';

const NAV_LINKS = [
  { to: '/privacy-policy', label: 'Privacy Policy', icon: Shield },
  { to: '/terms-of-service', label: 'Terms of Service', icon: FileText },
  { to: '/data-deletion', label: 'Data Deletion', icon: Trash2 },
];

export default function LegalLayout({ title, subtitle, badge, children }) {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-[#080C14] text-[#F8FAFC] flex flex-col relative overflow-x-hidden">
      {/* Subtle ambient background glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-[#06B6D4]/10 blur-[120px]" />
        <div className="absolute top-1/3 -right-40 w-96 h-96 rounded-full bg-[#3B82F6]/10 blur-[120px]" />
      </div>

      {/* Top Glassmorphic Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#080C14]/80 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#06B6D4] to-[#0891B2] flex items-center justify-center shadow-lg shadow-[#06B6D4]/20 group-hover:shadow-[#06B6D4]/40 transition-shadow">
              <Bot className="w-5 h-5 text-[#080C14]" />
            </div>
            <span className="font-semibold text-base tracking-tight text-white">
              {LEGAL_CONFIG.appName}
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1.5">
            {NAV_LINKS.map(({ to, label, icon: Icon }) => {
              const active = location.pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#06B6D4]/15 text-[#06B6D4] border border-[#06B6D4]/30'
                      : 'text-[#94A3B8] hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <Link
            to="/sign-in"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#06B6D4] hover:bg-[#0891B2] text-[#080C14] font-semibold text-sm transition-colors shadow-lg shadow-[#06B6D4]/20 shrink-0"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In</span>
          </Link>
        </div>

        {/* Mobile Nav */}
        <div className="md:hidden border-t border-white/5 px-4 py-2 flex items-center gap-2 overflow-x-auto custom-scrollbar">
          {NAV_LINKS.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#06B6D4]/15 text-[#06B6D4] border border-[#06B6D4]/30'
                    : 'text-[#94A3B8] hover:text-white bg-white/5 border border-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="mb-8">
          {badge && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#06B6D4]/10 text-[#06B6D4] border border-[#06B6D4]/25 mb-4">
              {badge}
            </span>
          )}
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-2.5 text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              {subtitle}
            </p>
          )}
          <p className="mt-3 text-xs text-[#64748B]">
            Effective Date: <span className="text-[#94A3B8]">{LEGAL_CONFIG.effectiveDate}</span>
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0F172A]/75 backdrop-blur-xl p-6 sm:p-8 shadow-2xl space-y-8">
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-[#080C14]/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <div className="flex items-center gap-2">
            <span>&copy; {new Date().getFullYear()} {LEGAL_CONFIG.appName}. All rights reserved.</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/privacy-policy" className="hover:text-[#06B6D4] transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms-of-service" className="hover:text-[#06B6D4] transition-colors">
              Terms of Service
            </Link>
            <Link to="/data-deletion" className="hover:text-[#06B6D4] transition-colors">
              Data Deletion
            </Link>
            <a
              href={`mailto:${LEGAL_CONFIG.supportEmail}`}
              className="inline-flex items-center gap-1 text-[#94A3B8] hover:text-[#06B6D4] transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{LEGAL_CONFIG.supportEmail}</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
