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
  autoSeedFromWallpaper: true,
  wallpaperUrl: "",
  wallpaperScrim: 0.62,
  wallpaperBlur: 4,
};

function rgbToHex(r, g, b) {
  return (
    "#" +
    [r, g, b]
      .map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0"))
      .join("")
  );
}

function extractDominantColor(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, 16, 16);
        const data = ctx.getImageData(0, 0, 16, 16).data;
        let r = 0, g = 0, b = 0, count = 0;
        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 128) continue;
          const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          if (lum < 25 || lum > 235) continue; // ignora preto/branco puros
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          count += 1;
        }
        if (!count) return resolve(null);
        // Clareia levemente para garantir contraste bom no dark mode
        const rr = Math.min(245, r / count + 32);
        const gg = Math.min(245, g / count + 32);
        const bb = Math.min(245, b / count + 32);
        resolve(rgbToHex(rr, gg, bb));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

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

  useEffect(() => {
    if (!prefs.wallpaperUrl || !prefs.autoSeedFromWallpaper || prefs.theme !== "material-you") return;
    let cancelled = false;
    extractDominantColor(prefs.wallpaperUrl).then((hex) => {
      if (!cancelled && hex && hex !== prefs.seedHex) {
        setPrefs((prev) => ({ ...prev, seedHex: hex }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [prefs.wallpaperUrl, prefs.autoSeedFromWallpaper, prefs.theme]);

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
