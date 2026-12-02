'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  LayoutGrid,
  ListOrdered,
  Database,
  Sparkles,
  Swords,
  Globe,
  Sun,
  Moon,
  Settings,
} from 'lucide-react';
import { PortraitLookMode } from '../types/trainee';
import { ThemeMode } from '../stores/useSettingsStore';
import { AppLogo } from './AppLogo';

export type TabType = 'dashboard' | 'roster' | 'database' | 'sorter' | 'presets';

interface HeaderProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  mode: 'global' | 'jp';
  setMode: (m: 'global' | 'jp') => void;
  portraitLook?: PortraitLookMode;
  setPortraitLook?: (look: PortraitLookMode) => void;
  theme?: ThemeMode;
  onToggleTheme?: () => void;
  onOpenSettings?: () => void;
  activeCount: number;
  totalCount: number;
  onOpenExport: () => void;
  isReadOnly?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  mode,
  setMode,
  portraitLook = 'race',
  setPortraitLook,
  theme = 'dark',
  onToggleTheme,
  onOpenSettings,
  activeCount,
  totalCount,
  onOpenExport,
  isReadOnly = false,
}) => {
  const tabs: { id: TabType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard & Profile', icon: LayoutGrid },
    { id: 'roster', label: `My Top 50 Oshis (${activeCount})`, icon: ListOrdered },
    { id: 'database', label: totalCount > 0 ? `Uma Database (${totalCount})` : 'Uma Database', icon: Database },
    ...(!isReadOnly
      ? [
          { id: 'sorter' as TabType, label: '🏆 Oshi Sorter', icon: Swords },
          { id: 'presets' as TabType, label: '✨ Starter Rosters', icon: Sparkles },
        ]
      : []),
  ];

  const handleLogoClick = (e: React.MouseEvent) => {
    setActiveTab('dashboard');
    if (typeof window !== 'undefined' && window.location.search) {
      e.preventDefault();
      window.location.href = window.location.pathname;
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#070b16]/85 light:bg-white/86 backdrop-blur-xl border-b border-slate-800/80 light:border-slate-200/95 shadow-lg light:shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3.5 pb-3 space-y-3">
        {/* Top Branding & Action Row */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Clickable App Logo & Title */}
          <Link
            href="/"
            onClick={handleLogoClick}
            title="Reset to clean URL and return to Dashboard"
            className="flex items-center gap-3.5 min-w-0 group cursor-pointer select-none transition-all duration-200 active:scale-[0.99]"
          >
            <div className="translate-y-[1.5px] shrink-0 transition-transform duration-300 group-hover:scale-105">
              <AppLogo />
            </div>
            <div className="flex flex-col justify-center min-w-0">
              <h1 className="w-fit inline-block text-base sm:text-xl font-black tracking-tight leading-snug bg-gradient-to-r from-amber-400 via-rose-400 to-cyan-400 light:from-amber-600 light:via-rose-600 light:to-cyan-600 bg-clip-text text-transparent group-hover:brightness-110 transition-all">
                Umawife Analyzer
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-400 light:text-slate-600 font-medium leading-snug mt-0.5 truncate group-hover:text-slate-300 light:group-hover:text-slate-800 transition-colors">
                Oshi Matchmaker &amp; Fandom Profile — Rank your Top 50 &amp; explore Tracen lore.
              </p>
            </div>
          </Link>

          {/* Right Action Group */}
          <div className="flex flex-wrap items-center justify-end gap-2 self-end lg:self-center shrink-0">
            {/* Global Race | Casual Portrait Toggle */}
            {setPortraitLook && (
              <div
                className="inline-flex items-center bg-slate-900/90 light:bg-slate-100 border border-slate-800 light:border-slate-200 rounded-xl p-1 text-xs shrink-0 whitespace-nowrap"
                role="group"
                aria-label="Global portrait look mode"
              >
                {(
                  [
                    {
                      id: 'race' as PortraitLookMode,
                      label: '🏁 Race',
                      activeBg: 'bg-pink-600 shadow-pink-600/25',
                    },
                    {
                      id: 'casual' as PortraitLookMode,
                      label: '👕 Casual',
                      activeBg: 'bg-cyan-600 shadow-cyan-600/25',
                    },
                  ] as const
                ).map((opt) => {
                  const active = portraitLook === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPortraitLook(opt.id)}
                      data-keep-white={active ? 'true' : undefined}
                      className={`relative px-2 py-1 rounded-lg font-bold text-[11px] transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'text-white'
                          : 'text-slate-400 light:text-slate-600 hover:text-white light:hover:text-slate-900'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="headerPortraitLookPill"
                          transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                          className={`absolute inset-0 rounded-lg shadow-sm ${opt.activeBg}`}
                        />
                      )}
                      <span className="relative z-10">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Terminology Toggle */}
            <div
              className="flex items-center bg-slate-900/90 light:bg-slate-100 border border-slate-800 light:border-slate-200 rounded-xl p-1 text-xs shrink-0 whitespace-nowrap"
              role="group"
              aria-label="Terminology mode"
            >
              <span className="px-1.5 text-slate-400 light:text-slate-500 text-[11px] hidden sm:flex items-center gap-1 font-medium whitespace-nowrap">
                <Globe className="w-3 h-3 shrink-0" />
              </span>
              {(
                [
                  { id: 'global' as const, label: 'Global' },
                  { id: 'jp' as const, label: 'JP' },
                ] as const
              ).map((opt) => {
                const active = mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMode(opt.id)}
                    data-keep-white={active ? 'true' : undefined}
                    className={`relative px-2 py-1 rounded-lg font-bold text-[11px] transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'text-white'
                        : 'text-slate-400 light:text-slate-600 hover:text-white light:hover:text-slate-900'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="headerTerminologyPill"
                        transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                        className="absolute inset-0 rounded-lg bg-pink-600 shadow-sm shadow-pink-600/25"
                      />
                    )}
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Dark / Light Mode Toggle */}
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 light:bg-slate-100 light:hover:bg-slate-200/80 border border-slate-800 light:border-slate-200 text-amber-300 hover:text-amber-200 light:text-indigo-600 transition-all active:scale-95 shrink-0 cursor-pointer"
              >
                {theme === 'dark' ? (
                  <Sun className="w-3.5 h-3.5" />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-indigo-600" />
                )}
              </button>
            )}

            {/* Top-Right Settings & Roster Tools Gear Button (Accessible in Read-Only mode for sandboxed scoring) */}
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Open Settings & Roster Tools"
                title={
                  isReadOnly
                    ? 'Scoring & Formula Engine (Sandbox)'
                    : 'Settings, Scoring Engine & Roster Tools'
                }
                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 light:bg-slate-100 light:hover:bg-slate-200/80 border border-slate-800 light:border-slate-200 text-slate-300 hover:text-white light:text-slate-700 light:hover:text-slate-900 transition-all active:scale-95 shrink-0 cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Roster Counter */}
            <div className="px-2.5 py-1.5 rounded-xl bg-slate-900 light:bg-slate-100 border border-slate-800 light:border-slate-200 text-xs font-mono font-bold text-slate-300 light:text-slate-700 shrink-0 whitespace-nowrap">
              <span className="text-pink-400 light:text-pink-600">{activeCount}</span>/50
            </div>

            {/* Export Card Shortcut */}
            <button
              type="button"
              disabled={isReadOnly}
              onClick={!isReadOnly ? onOpenExport : undefined}
              data-keep-white={!isReadOnly ? 'true' : undefined}
              title={
                isReadOnly
                  ? 'Export card is disabled in shared preview mode'
                  : 'Export Oshi Profile Card'
              }
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
                isReadOnly
                  ? 'bg-slate-900 light:bg-slate-100 border border-slate-800 light:border-slate-200 text-slate-500 cursor-not-allowed opacity-50'
                  : 'bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white shadow-md shadow-pink-500/20 active:scale-95 cursor-pointer'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Export Card</span>
            </button>
          </div>
        </div>

        {/* Modernized Floating Glass Pill-Rail Tab Navigation */}
        <nav
          aria-label="Primary sections"
          className="flex items-center overflow-x-auto no-scrollbar snap-x snap-mandatory"
        >
          <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-slate-900/70 light:bg-slate-100/90 border border-slate-800/80 light:border-slate-200/90 backdrop-blur-md shadow-inner min-w-max">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative snap-start flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs font-bold whitespace-nowrap rounded-xl transition-colors cursor-pointer ${
                    isActive
                      ? 'text-white light:text-slate-900'
                      : 'text-slate-400 light:text-slate-600 hover:text-slate-200 light:hover:text-slate-900'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeHeaderTabPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-pink-600/90 via-rose-600/90 to-pink-500/90 light:from-white light:via-white light:to-white shadow-md shadow-pink-600/25 light:shadow-sm border border-pink-400/40 light:border-slate-200/95"
                    />
                  )}
                  <span
                    className={`relative z-10 w-5 h-5 rounded-lg flex items-center justify-center transition-colors ${
                      isActive
                        ? 'bg-white/20 text-white light:bg-pink-100 light:text-pink-600'
                        : 'bg-slate-800/80 light:bg-white/80 text-slate-400 light:text-slate-500'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                  </span>
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </header>
  );
};