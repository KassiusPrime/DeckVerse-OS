import React from "react";
import { Image as ImageIcon, Palette, RotateCcw, Upload } from "lucide-react";
import { MATERIAL_SEEDS, useThemePrefs } from "../context/ThemeContext";

const THEMES = [
  { id: "material-you", name: "Material You", desc: "Estilo AnymeX: cantos suaves, blur e cor seed dinâmica" },
  { id: "cyber-dark", name: "Cyber Dark", desc: "Terminal tático Vantablack com ciano e roxo neon" },
  { id: "manga", name: "Mangá", desc: "Alto contraste, papel claro e bordas sólidas" },
];

export default function ThemeSettingsPanel() {
  const { prefs, updatePrefs, clearWallpaper } = useThemePrefs();

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2.5 * 1024 * 1024) {
      alert("Escolha uma imagem menor que 2,5 MB para manter o app rápido.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => updatePrefs({ wallpaperUrl: String(reader.result || "") });
    reader.readAsDataURL(file);
  };

  return (
    <div className="dv-glass-panel p-5 space-y-6">
      <div className="flex items-center gap-2">
        <Palette className="w-5 h-5" style={{ color: "var(--dv-accent)" }} />
        <h2 className="text-base font-black">Aparência & Wallpaper</h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {THEMES.map((t) => {
          const active = prefs.theme === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => updatePrefs({ theme: t.id })}
              className="text-left p-3.5 transition-all"
              style={{
                borderRadius: "var(--dv-radius-card)",
                border: active ? "2px solid var(--dv-accent)" : "1px solid var(--dv-border)",
                background: active ? "var(--dv-surface-elevated)" : "transparent",
              }}
            >
              <span className="block text-sm font-black">{t.name}</span>
              <span className="block text-[11px] text-muted-foreground mt-1">{t.desc}</span>
            </button>
          );
        })}
      </div>

      {prefs.theme === "material-you" && (
        <div className="space-y-2">
          <span className="text-xs font-bold text-muted-foreground">Cor Seed (Material You)</span>
          <div className="flex flex-wrap gap-2">
            {MATERIAL_SEEDS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => updatePrefs({ seedHex: s.hex })}
                className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold transition-transform active:scale-95"
                style={{
                  borderRadius: "var(--dv-radius-pill)",
                  border: prefs.seedHex === s.hex ? `2px solid ${s.hex}` : "1px solid var(--dv-border)",
                  background: "var(--dv-surface-elevated)",
                }}
              >
                <span className="w-3 h-3 rounded-full" style={{ background: s.hex }} />
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
            <ImageIcon className="w-4 h-4" /> Papel de Parede
          </span>
          {prefs.wallpaperUrl && (
            <button
              type="button"
              onClick={clearWallpaper}
              className="flex items-center gap-1 text-[11px] font-bold text-rose-400 hover:underline"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Remover
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="url"
            value={prefs.wallpaperUrl.startsWith("data:") ? "" : prefs.wallpaperUrl}
            onChange={(e) => updatePrefs({ wallpaperUrl: e.target.value })}
            placeholder="Cole a URL de um wallpaper (ex.: Supabase / CDN)"
            className="flex-1 h-10 px-3 text-xs bg-background/60 border border-border rounded-xl"
          />
          <label className="inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-black cursor-pointer border border-border rounded-xl hover:bg-muted/30">
            <Upload className="w-3.5 h-3.5" /> Galeria
            <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleFileUpload} />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <label className="block space-y-1">
            <span className="text-[11px] text-muted-foreground">Escurecimento ({Math.round(prefs.wallpaperScrim * 100)}%)</span>
            <input
              type="range"
              min="0.2"
              max="0.9"
              step="0.05"
              value={prefs.wallpaperScrim}
              onChange={(e) => updatePrefs({ wallpaperScrim: Number(e.target.value) })}
              className="w-full"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] text-muted-foreground">Desfoque / Blur ({prefs.wallpaperBlur}px)</span>
            <input
              type="range"
              min="0"
              max="20"
              step="1"
              value={prefs.wallpaperBlur}
              onChange={(e) => updatePrefs({ wallpaperBlur: Number(e.target.value) })}
              className="w-full"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
