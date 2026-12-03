import { create } from 'zustand';
import {
  WeightingMode,
  AptitudeFilterMode,
  TerminologyMode,
  PortraitLookMode,
  AnalysisScope,
  DistributionBasis,
} from '../types/trainee';
import { useRosterStore } from './useRosterStore';

const SETTINGS_STORAGE_KEY = 'umamusume-top50-calc-settings';
const TERMINOLOGY_STORAGE_KEY = 'umamusume-top50-terminology-mode';
const PORTRAIT_LOOK_STORAGE_KEY = 'umamusume-top50-portrait-look';
const THEME_STORAGE_KEY = 'umamusume-top50-theme';
const ANALYSIS_SCOPE_STORAGE_KEY = 'umamusume-top50-analysis-scope';
const DISTRIBUTION_BASIS_STORAGE_KEY = 'umamusume-top50-distribution-basis';

export type ThemeMode = 'dark' | 'light';

function applyThemeToDocument(theme: ThemeMode) {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
}

interface SettingsState {
  weightMode: WeightingMode;
  filterMode: AptitudeFilterMode;
  mode: TerminologyMode;
  portraitLook: PortraitLookMode;
  theme: ThemeMode;
  analysisScope: AnalysisScope;
  distributionBasis: DistributionBasis;

  setWeightMode: (mode: WeightingMode) => void;
  setFilterMode: (mode: AptitudeFilterMode) => void;
  setMode: (mode: TerminologyMode) => void;
  setPortraitLook: (look: PortraitLookMode) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setAnalysisScope: (scope: AnalysisScope) => void;
  setDistributionBasis: (basis: DistributionBasis) => void;
  loadSavedSettings: () => void;
  saveCurrentSettings: () => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  weightMode: 'tiered',
  filterMode: 'aOnly',
  mode: 'global',
  portraitLook: 'race',
  theme: 'dark',
  analysisScope: 50,
  distributionBasis: 'equalized',

  setWeightMode: (weightMode) => {
    set({ weightMode });
    if (typeof window !== 'undefined') {
      const isSharedPreview = useRosterStore.getState().isSharedPreview;
      if (!isSharedPreview) {
        try {
          const current = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) || '{}');
          localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ ...current, weightMode }));
        } catch (e) {
          console.error('Failed to save weightMode to LocalStorage', e);
        }
      }
    }
  },

  setFilterMode: (filterMode) => {
    set({ filterMode });
    if (typeof window !== 'undefined') {
      const isSharedPreview = useRosterStore.getState().isSharedPreview;
      if (!isSharedPreview) {
        try {
          const current = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) || '{}');
          localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ ...current, filterMode }));
        } catch (e) {
          console.error('Failed to save filterMode to LocalStorage', e);
        }
      }
    }
  },

  setMode: (mode) => {
    set({ mode });
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(TERMINOLOGY_STORAGE_KEY, mode);
      } catch (e) {
        console.error('Failed to save terminology mode to LocalStorage', e);
      }
    }
  },

  setPortraitLook: (portraitLook) => {
    set({ portraitLook });
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(PORTRAIT_LOOK_STORAGE_KEY, portraitLook);
      } catch (e) {
        console.error('Failed to save portrait look to LocalStorage', e);
      }
    }
  },

  setTheme: (theme) => {
    set({ theme });
    applyThemeToDocument(theme);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, theme);
      } catch (e) {
        console.error('Failed to save theme to LocalStorage', e);
      }
    }
  },

  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
    get().setTheme(next);
  },

  setAnalysisScope: (analysisScope) => {
    set({ analysisScope });
    if (typeof window !== 'undefined') {
      const isSharedPreview = useRosterStore.getState().isSharedPreview;
      if (!isSharedPreview) {
        try {
          localStorage.setItem(ANALYSIS_SCOPE_STORAGE_KEY, String(analysisScope));
        } catch (e) {
          console.error('Failed to save analysis scope to LocalStorage', e);
        }
      }
    }
  },

  setDistributionBasis: (distributionBasis) => {
    set({ distributionBasis });
    if (typeof window !== 'undefined') {
      const isSharedPreview = useRosterStore.getState().isSharedPreview;
      if (!isSharedPreview) {
        try {
          localStorage.setItem(DISTRIBUTION_BASIS_STORAGE_KEY, distributionBasis);
        } catch (e) {
          console.error('Failed to save distribution basis to LocalStorage', e);
        }
      }
    }
  },

  saveCurrentSettings: () => {
    if (typeof window !== 'undefined') {
      try {
        const { weightMode, filterMode, analysisScope, distributionBasis } = get();
        const current = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) || '{}');
        localStorage.setItem(
          SETTINGS_STORAGE_KEY,
          JSON.stringify({ ...current, weightMode, filterMode })
        );
        localStorage.setItem(ANALYSIS_SCOPE_STORAGE_KEY, String(analysisScope));
        localStorage.setItem(DISTRIBUTION_BASIS_STORAGE_KEY, distributionBasis);
      } catch (e) {
        console.error('Failed to save settings to LocalStorage', e);
      }
    }
  },

  loadSavedSettings: () => {
    if (typeof window === 'undefined') return;
    try {
      const validWeights: WeightingMode[] = ['equal', 'tiered', 'linear'];
      const validFilters: AptitudeFilterMode[] = ['aOnly', 'acViable', 'allGrades'];

      // Restore personal defaults before overlaying stored values (ensures clean exit from shared preview)
      let nextWeight: WeightingMode = 'tiered';
      let nextFilter: AptitudeFilterMode = 'aOnly';
      let nextScope: AnalysisScope = 50;
      let nextBasis: DistributionBasis = 'equalized';

      const savedSettings = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        if (parsed && typeof parsed === 'object') {
          if (validWeights.includes(parsed.weightMode)) nextWeight = parsed.weightMode;
          if (validFilters.includes(parsed.filterMode)) nextFilter = parsed.filterMode;
        }
      }

      const savedScope = Number(localStorage.getItem(ANALYSIS_SCOPE_STORAGE_KEY));
      if (savedScope === 5 || savedScope === 15 || savedScope === 30 || savedScope === 50) {
        nextScope = savedScope;
      }

      const savedBasis = localStorage.getItem(DISTRIBUTION_BASIS_STORAGE_KEY);
      if (savedBasis === 'raw' || savedBasis === 'equalized') {
        nextBasis = savedBasis;
      }

      set({
        weightMode: nextWeight,
        filterMode: nextFilter,
        analysisScope: nextScope,
        distributionBasis: nextBasis,
      });

      const savedMode = localStorage.getItem(TERMINOLOGY_STORAGE_KEY);
      if (savedMode === 'global' || savedMode === 'jp') {
        set({ mode: savedMode });
      }

      const savedLook = localStorage.getItem(PORTRAIT_LOOK_STORAGE_KEY);
      if (savedLook === 'race' || savedLook === 'casual') {
        set({ portraitLook: savedLook });
      }

      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      const nextTheme: ThemeMode = savedTheme === 'light' ? 'light' : 'dark';
      set({ theme: nextTheme });
      applyThemeToDocument(nextTheme);
    } catch (e) {
      console.error('Failed to load settings from LocalStorage', e);
    }
  },
}));
