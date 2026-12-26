import React, { useState } from "react";
import { RotateCw } from "lucide-react";

/**
 * Componente de carta com giro 3D (usado quando há exatamente 1 transformação / 2 versões).
 * Tocar na imagem gira a carta em 180° mostrando a outra versão no verso.
 */
export default function FlipCardImage({
  frontImage,
  frontName,
  frontBadge = "Forma Base",
  backImage,
  backName,
  backBadge = "Transformação",
  className = "",
}) {
  const [flipped, setFlipped] = useState(false);

  return (
    <button
      type="button"
      onClick={() => setFlipped((f) => !f)}
      aria-label={flipped ? `Ver ${frontName}` : `Virar para ${backName}`}
      className={`group relative block w-full aspect-[2/3] cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${className}`}
      style={{ perspective: "1200px" }}
    >
      <div
        className="relative h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          transformStyle: "preserve-3d",
          transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
        }}
      >
        {/* FRENTE (Forma Base) */}
        <div
          className="absolute inset-0 overflow-hidden rounded-3xl border border-white/10 bg-card shadow-xl"
          style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
        >
          <img
            src={frontImage}
            alt={frontName}
            className="h-full w-full object-cover object-top"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="inline-block rounded-full bg-primary/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary backdrop-blur-md">
                  {frontBadge}
                </span>
                <p className="mt-1 text-base font-black text-white">{frontName}</p>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-bold text-white/90 backdrop-blur-md transition group-hover:bg-primary/80">
                <RotateCw className="h-3 w-3" /> Virar
              </span>
            </div>
          </div>
        </div>

        {/* VERSO (Transformação) */}
        <div
          className="absolute inset-0 overflow-hidden rounded-3xl border border-primary/40 bg-card shadow-xl"
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
          }}
        >
          <img
            src={backImage}
            alt={backName}
            className="h-full w-full object-cover object-top"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="inline-block rounded-full bg-secondary/25 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-secondary backdrop-blur-md">
                  {backBadge}
                </span>
                <p className="mt-1 text-base font-black text-white">{backName}</p>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-bold text-white/90 backdrop-blur-md transition group-hover:bg-primary/80">
                <RotateCw className="h-3 w-3" /> Voltar
              </span>
            </div>
          </div>
        </div>
      </div>
    </button>
  );
}
