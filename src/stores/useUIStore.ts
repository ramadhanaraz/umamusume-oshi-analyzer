import { create } from 'zustand';
import { TabType } from '../components/Header';
import { Trainee } from '../types/trainee';
import { OshiSlot } from '../utils/calculator';

export type SettingsTabType = 'scoring' | 'roster-tools';

interface UIState {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;

  activeSlotRank: number | null;
  actionMenuRank: number | null;
  openedFromActionMenu: boolean;
  setActiveSlotRank: (rank: number | null) => void;
  setActionMenuRank: (rank: number | null) => void;
  setOpenedFromActionMenu: (val: boolean) => void;

  bioModalTrainee: Trainee | null;
  setBioModalTrainee: (trainee: Trainee | null) => void;

  isSettingsOpen: boolean;
  settingsTab: SettingsTabType;
  openSettingsModal: (tab?: SettingsTabType) => void;
  closeSettingsModal: () => void;
  setSettingsTab: (tab: SettingsTabType) => void;

  isClearModalOpen: boolean;
  isImportConfirmOpen: boolean;
  isExportOpen: boolean;
  isWrappedOpen: boolean;
  isQuizOpen: boolean;
  compatibilityFriendSlots: OshiSlot[] | null;
  setIsClearModalOpen: (open: boolean) => void;
  setIsImportConfirmOpen: (open: boolean) => void;
  setIsExportOpen: (open: boolean) => void;
  setIsWrappedOpen: (open: boolean) => void;
  setIsQuizOpen: (open: boolean) => void;
  setCompatibilityFriendSlots: (slots: OshiSlot[] | null) => void;

  closeAllModals: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  activeTab: 'dashboard',
  setActiveTab: (activeTab) => set({ activeTab }),

  activeSlotRank: null,
  actionMenuRank: null,
  openedFromActionMenu: false,
  setActiveSlotRank: (activeSlotRank) => set({ activeSlotRank }),
  setActionMenuRank: (actionMenuRank) => set({ actionMenuRank }),
  setOpenedFromActionMenu: (openedFromActionMenu) => set({ openedFromActionMenu }),

  bioModalTrainee: null,
  setBioModalTrainee: (bioModalTrainee) => set({ bioModalTrainee }),

  isSettingsOpen: false,
  settingsTab: 'scoring',
  openSettingsModal: (tab = 'scoring') => set({ isSettingsOpen: true, settingsTab: tab }),
  closeSettingsModal: () => set({ isSettingsOpen: false }),
  setSettingsTab: (settingsTab) => set({ settingsTab }),

  isClearModalOpen: false,
  isImportConfirmOpen: false,
  isExportOpen: false,
  isWrappedOpen: false,
  isQuizOpen: false,
  compatibilityFriendSlots: null,
  setIsClearModalOpen: (isClearModalOpen) => set({ isClearModalOpen }),
  setIsImportConfirmOpen: (isImportConfirmOpen) => set({ isImportConfirmOpen }),
  setIsExportOpen: (isExportOpen) => set({ isExportOpen }),
  setIsWrappedOpen: (isWrappedOpen) => set({ isWrappedOpen }),
  setIsQuizOpen: (isQuizOpen) => set({ isQuizOpen }),
  setCompatibilityFriendSlots: (compatibilityFriendSlots) => set({ compatibilityFriendSlots }),

  closeAllModals: () =>
    set({
      activeSlotRank: null,
      actionMenuRank: null,
      openedFromActionMenu: false,
      bioModalTrainee: null,
      isSettingsOpen: false,
      isClearModalOpen: false,
      isImportConfirmOpen: false,
      isExportOpen: false,
      isWrappedOpen: false,
      isQuizOpen: false,
      compatibilityFriendSlots: null,
    }),
}));
