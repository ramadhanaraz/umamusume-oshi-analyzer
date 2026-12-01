import { create } from 'zustand';
import { TabType } from '../components/Header';
import { Trainee } from '../types/trainee';
import { OshiSlot } from '../utils/calculator';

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

  isClearModalOpen: boolean;
  isImportConfirmOpen: boolean;
  isExportOpen: boolean;
  compatibilityFriendSlots: OshiSlot[] | null;
  setIsClearModalOpen: (open: boolean) => void;
  setIsImportConfirmOpen: (open: boolean) => void;
  setIsExportOpen: (open: boolean) => void;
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

  isClearModalOpen: false,
  isImportConfirmOpen: false,
  isExportOpen: false,
  compatibilityFriendSlots: null,
  setIsClearModalOpen: (isClearModalOpen) => set({ isClearModalOpen }),
  setIsImportConfirmOpen: (isImportConfirmOpen) => set({ isImportConfirmOpen }),
  setIsExportOpen: (isExportOpen) => set({ isExportOpen }),
  setCompatibilityFriendSlots: (compatibilityFriendSlots) => set({ compatibilityFriendSlots }),

  closeAllModals: () =>
    set({
      activeSlotRank: null,
      actionMenuRank: null,
      openedFromActionMenu: false,
      bioModalTrainee: null,
      isClearModalOpen: false,
      isImportConfirmOpen: false,
      isExportOpen: false,
      compatibilityFriendSlots: null,
    }),
}));
