import { create } from "zustand";
import { darkPalette, lightPalette, type ThemePalette } from "../theme/tokens";

interface UiState {
  themeMode: "dark" | "light";
  isOfflineSimulated: boolean;
  lastSystemBanner: string | null;
  setThemeMode: (mode: "dark" | "light") => void;
  setOfflineSimulated: (offline: boolean) => void;
  showSystemBanner: (msg: string) => void;
  clearSystemBanner: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  themeMode: "dark",
  isOfflineSimulated: false,
  lastSystemBanner: null,
  setThemeMode: (themeMode) => set({ themeMode }),
  setOfflineSimulated: (isOfflineSimulated) => set({ isOfflineSimulated }),
  showSystemBanner: (lastSystemBanner) => set({ lastSystemBanner }),
  clearSystemBanner: () => set({ lastSystemBanner: null }),
}));

export function useThemePalette(): ThemePalette {
  const mode = useUiStore((s) => s.themeMode);
  return mode === "dark" ? darkPalette : lightPalette;
}
