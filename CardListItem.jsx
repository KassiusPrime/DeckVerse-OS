import React, { useState } from "react";
import { motion } from "framer-motion";
import { RarityBadge } from "./RarityBadge";
import CardModalDrawer from "./components/CardModalDrawer";
import { Layers, Check, Lock, Skull, Package } from "lucide-react";

export default function CardListItem({ card, isOwned = false, index = 0 }) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (!card) return null;

  const displayImage = card.img_custom || card.img_oficial || card.image_url || "";
  const collectionCode = card.collection_id || card.series || "MULTIVERSE";
  const entityType = (card.entity_type || card.type || "character").toLowerCase();
  const isItem = entityType === "item";
  const isBoss = entityType === "boss";

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: Math.min(index * 0.025, 0.25), duration: 0.22 }}
        onClick={() => setIsModalOpen(true)}
        className={`group relative block rounded-xl border ${
          isOwned
            ? "border-emerald-500/50 bg-emerald-950/20 hover:border-emerald-400 hover:shadow-[0_0_20px_rgba(16,185,129,0.2)]"
            : isBoss
              ? "border-destructive/50 bg-card/70 hover:border-destructive hover:shadow-[0_0_18px_hsl(var(--destructive)/0.25)]"
              : "border-border/60 bg-card/60 hover:bg-card/90 hover:border-primary/60 hover:shadow-[0_0_18px_hsl(var(--primary)/0.2)]"
        } transition-all duration-300 ease-in-out hover:-translate-y-1 overflow-hidden cursor-pointer`}
      >
        {/* Ownership Badge Top Right */}
        <div className="absolute top-2 right-2 z-10 pointer-events-none">
          {isOwned ? (
            <span className="font-mono text-[10px] font-bold text-emerald-300 bg-emerald-950/90 border border-emerald-500/60 px-2 py-0.5 rounded-full shadow-md flex items-center gap-1">
              <Check className="w-3 h-3 text-emerald-400" /> OBTIDA
            </span>
          ) : (
            <span className="font-mono text-[10px] text-muted-foreground bg-black/75 border border-border/60 px-2 py-0.5 rounded-full backdrop-blur-sm flex items-center gap-1">
              <Lock className="w-2.5 h-2.5 text-muted-foreground/80" /> BLOQUEADA
            </span>
          )}
        </div>

        {/* Clean Front Visual: Image */}
        <div className={`aspect-[3/4] bg-muted/20 overflow-hidden relative ${!isOwned ? "brightness-[0.9] contrast-[0.98]" : ""}`}>
          {displayImage ? (
            <img
              src={displayImage}
              alt={card.name}
              loading="lazy"
              decoding="async"
              className={`w-full h-full ${
                isItem ? "object-contain p-3 bg-background/85" : "object-cover object-top"
              } group-hover:scale-105 transition-transform duration-500`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-muted/40">
              <span className="font-heading text-3xl font-bold text-muted-foreground/30">?</span>
            </div>
          )}

          {/* Top Left: Collection Code + Entity Type Badge */}
          <div className="absolute top-2 left-2 flex flex-col items-start gap-1 pointer-events-none z-10">
            <span className="font-mono text-[10px] font-bold text-primary px-2 py-0.5 bg-background/90 border border-primary/40 rounded-sm shadow-sm flex items-center gap-1">
              <Layers className="w-2.5 h-2.5" /> {collectionCode}
            </span>
            {isBoss && (
              <span className="font-mono text-[10px] font-black text-destructive-foreground bg-destructive/90 px-2 py-0.5 rounded-sm shadow-sm flex items-center gap-1">
                <Skull className="w-2.5 h-2.5" /> BOSS
              </span>
            )}
            {isItem && (
              <span className="font-mono text-[10px] font-bold text-secondary-foreground bg-secondary/90 px-2 py-0.5 rounded-sm shadow-sm flex items-center gap-1">
                <Package className="w-2.5 h-2.5" /> ITEM
              </span>
            )}
          </div>

          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-background via-background/60 to-transparent pointer-events-none" />
        </div>

        {/* Clean Front Info: Name & Rarity */}
        <div className="p-3 relative flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-heading text-sm font-bold text-foreground truncate group-hover:text-primary transition-colors">
              {card.name}
            </h3>
            <p className="text-[11px] font-mono text-muted-foreground tracking-wide truncate">
              {card.card_id || card.id}
            </p>
          </div>
          <RarityBadge rarity={card.rarity} />
        </div>
      </motion.div>

      <CardModalDrawer
        card={card}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}
