import React, { createContext, useContext, useEffect, useState } from "react";

const STORAGE_KEY = "deckverse_theme_prefs_v1";

export const MATERIAL_SEEDS = [
  { id: "cyan", label: "Ciano Nexus", hex: "#80d8ff" },
  { id: "lavender", label: "Lavanda AnymeX", hex: "#d0bcff" },
  { id: "emerald", label: "Esmeralda Omnitrix", hex: "#69f0ae" },
  { id: "amber", label: "Ouro Stand", hex: "#ffd180" },
  { id: "rose", label: "Carmesim Marvel", hex: "#ff80ab" },
];

const DEFAULT_PREFS = {
  theme: "material-you", // "material-you" | "cyber-dark" | "manga"
  seedHex: "#80d8ff",
  wallpaperUrl: "",
  wallpaperScrim: 0.62,
  wallpaperBlur: 4,
};

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [prefs, setPrefs] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      return saved ? { ...DEFAULT_PREFS, ...saved } : DEFAULT_PREFS;
    } catch {
      return DEFAULT_PREFS;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", prefs.theme);
    if (prefs.theme === "material-you") {
      root.style.setProperty("--dv-accent", prefs.seedHex);
    } else {
      root.style.removeProperty("--dv-accent");
    }
    root.style.setProperty("--dv-wallpaper-scrim", String(prefs.wallpaperScrim));
    root.style.setProperty("--dv-wallpaper-blur", `${prefs.wallpaperBlur}px`);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignora se o localStorage estiver cheio por imagem grande
    }
  }, [prefs]);

  const updatePrefs = (patch) => setPrefs((prev) => ({ ...prev, ...patch }));
  const clearWallpaper = () => updatePrefs({ wallpaperUrl: "" });

  return (
    <ThemeContext.Provider value={{ prefs, updatePrefs, clearWallpaper }}>
      {prefs.wallpaperUrl && (
        <>
          <div
            className="dv-wallpaper-layer"
            style={{ backgroundImage: `url("${prefs.wallpaperUrl}")` }}
          />
          <div className="dv-wallpaper-scrim" />
        </>
      )}
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemePrefs() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useThemePrefs deve ser usado dentro de <ThemeProvider>");
  }
  return ctx;
}
