import { create } from 'zustand';

export type ToastIconName =
  | 'gif'
  | 'done'
  | 'loading'
  | 'error'
  | 'copy'
  | 'template'
  | 'link'
  | 'undo'
  | 'redo'
  | 'verified'
  | 'warning';

export interface ToastItem {
  message: string;
  icon: ToastIconName;
  duration?: number;
  persistent?: boolean;
}

interface ToastState {
  toast: ToastItem | null;
  setToast: (toast: ToastItem | null) => void;
}

export const useToastStore = create<ToastState>((set) => ({
  toast: null,
  setToast: (toast) => set({ toast }),
}));
