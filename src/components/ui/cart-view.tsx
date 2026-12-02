"use client";

/** The bag as a full page: one product card per line and the total of all of them. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, CreditCard, Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { GlassShatter, SHATTER_MS, makeShards, type Shard } from "@/components/ui/glass-shatter";
import { ProductCard } from "@/components/ui/product-card-1";
import type { Product } from "@/components/ui/skincare-product-shelf";

export const MAX_QUANTITY = 9;

/** One line of the bag: a product in one size. */
export type CartLine = { id: string; size: string; qty: number };

export type CartEntry = CartLine & {
  product: Product;
  /** Price of one unit in this size. Missing while the price is not set. */
  unitPrice?: number;
};

const TEXT = {
  en: {
    title: "Your bag", back: "Back", empty: "Your bag is empty.", browse: "See the products",
    size: "Size", each: "each", remove: "Remove", less: "Decrease quantity", more: "Increase quantity",
    total: "Total", count: (n: number) => `${n} ${n === 1 ? "item" : "items"}`,
    buy: "Buy now", demo: "Demo: nothing will be charged.",
    unpriced: (n: number) => `Plus ${n} ${n === 1 ? "item" : "items"} with price on request`,
  },
  "pt-BR": {
    title: "Sua sacola", back: "Voltar", empty: "Sua sacola está vazia.", browse: "Ver os produtos",
    size: "Tamanho", each: "cada", remove: "Remover", less: "Diminuir quantidade", more: "Aumentar quantidade",
    total: "Total", count: (n: number) => `${n} ${n === 1 ? "item" : "itens"}`,
    buy: "Finalizar compra", demo: "Demonstração: nada será cobrado.",
    unpriced: (n: number) => `Mais ${n} ${n === 1 ? "item" : "itens"} com preço sob consulta`,
  },
};

export function CartView({ entries, locale, formatPrice, renderMedia, onChange, onRemove, onBuy, onClose }: {
  entries: CartEntry[];
  locale: keyof typeof TEXT;
  /** Gives the "price on request" wording when the number is missing. */
  formatPrice: (value: number | undefined) => string;
  renderMedia: (product: Product) => ReactNode;
  onChange: (line: CartLine, changes: Partial<CartLine>) => void;
  onRemove: (line: CartLine) => void;
  /** Buys the lines that have a price. */
  onBuy: (bought: CartEntry[]) => void;
  onClose: () => void;
}) {
  const t = TEXT[locale];
  const backRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    backRef.current?.focus({ preventScroll: true });
  }, []);

  // a removed card explodes like glass first, and leaves the bag when the pieces are gone
  const [shattering, setShattering] = useState({} as Record<string, { width: number; height: number; shards: Shard[] }>);
  const removeWithGlass = (entry: CartEntry, key: string, card: HTMLElement | null) => {
    if (shattering[key]) return;
    if (!card || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return onRemove(entry);
    const { width, height } = card.getBoundingClientRect();
    // the trash button is in the top right corner: that is where the glass is hit
    setShattering((all) => ({ ...all, [key]: { width, height, shards: makeShards(width, height, width - 26, 26) } }));
    window.setTimeout(() => onRemove(entry), SHATTER_MS);
  };

  const sum = entries.reduce((total, e) => total + (e.unitPrice ?? 0) * e.qty, 0);
  const count = (list: CartEntry[]) => list.reduce((total, e) => total + e.qty, 0);
  const priced = entries.filter((e) => e.unitPrice !== undefined);
  const unpriced = entries.filter((e) => e.unitPrice === undefined);
  // with nothing but unpriced lines, a total of zero would mislead
  const total = priced.length === 0 && unpriced.length > 0 ? formatPrice(undefined) : formatPrice(sum);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={t.title}
      className="fixed inset-0 z-[35] overflow-y-auto store-wall"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div className="mx-auto w-full max-w-[920px] px-4 pb-12 sm:px-5">
        {/* the arrow and the title are one way back */}
        {/* stays at the top while the page scrolls under it */}
        <h2 className="pointer-events-none sticky top-0 z-20 py-4 text-[22px] font-semibold tracking-[-0.015em]">
          <button
            ref={backRef}
            type="button"
            title={t.back}
            onClick={onClose}
            className="glass pointer-events-auto grid size-11 cursor-pointer place-items-center rounded-full transition-opacity hover:opacity-60 focus-visible:[--glass-opacity:0.45] focus-visible:outline-none"
          >
            <ChevronLeft className="size-[22px]" strokeWidth={2} aria-hidden />
            <span className="sr-only">{t.back}: </span>
            <span className="sr-only">{t.title}</span>
          </button>
        </h2>

        {entries.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-24 text-center">
            <p className="text-[17px] text-[#4d5457]">{t.empty}</p>
            <button type="button" onClick={onClose} className="glass glass-dark inline-flex h-12 cursor-pointer items-center justify-center rounded-full px-6 text-[16px] font-medium text-white transition-transform active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]">{t.browse}</button>
          </div>
        ) : (
          <>
            <ul className="flex flex-col gap-4">
              <AnimatePresence>
                {entries.map((entry) => {
                  const p = entry.product;
                  const key = `${entry.id} ${entry.size}`;
                  const breaking = shattering[key];
                  const line = entry.unitPrice === undefined ? undefined : entry.unitPrice * entry.qty;
                  return (
                    <motion.li key={key} layout exit={{ opacity: 0 }} className="relative">
                      <ProductCard
                        // the card goes at once and the glass pieces take its place
                        animate={{ opacity: breaking ? 0 : 1, y: 0 }}
                        transition={{ duration: breaking ? 0.12 : 0.3, ease: "easeOut" }}
                        style={breaking ? { pointerEvents: "none" } : undefined}
                        media={renderMedia(p)}
                        title={p.name}
                        specifications={[`${t.size}: ${entry.size}`]}
                        price={formatPrice(line)}
                        priceNote={entry.unitPrice !== undefined && entry.qty > 1
                          ? <span className="text-muted-foreground">{formatPrice(entry.unitPrice)} {t.each}</span>
                          : undefined}
                        onRemove={(event) => removeWithGlass(entry, key, event.currentTarget.closest("li"))}
                        removeLabel={`${t.remove}: ${p.name}`}
                        actions={
                          <div className="glass flex items-center rounded-full">
                            <Button variant="ghost" size="icon-sm" aria-label={t.less} disabled={entry.qty === 1} onClick={() => onChange(entry, { qty: entry.qty - 1 })}>
                              <Minus />
                            </Button>
                            <span className="w-6 text-center text-[15px] tabular-nums" aria-live="polite">{entry.qty}</span>
                            <Button variant="ghost" size="icon-sm" aria-label={t.more} disabled={entry.qty >= MAX_QUANTITY} onClick={() => onChange(entry, { qty: entry.qty + 1 })}>
                              <Plus />
                            </Button>
                          </div>
                        }
                      />
                      {breaking && <GlassShatter width={breaking.width} height={breaking.height} shards={breaking.shards} />}
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>

            {/* the total box: the label and the count at the left, the value at the right */}
            <div className="glass mt-6 flex flex-wrap items-end justify-between gap-3 rounded-3xl p-4 md:p-6" aria-live="polite">
              <div>
                <p className="text-[17px] font-semibold">{t.total}</p>
                <p className="text-sm text-muted-foreground">{t.count(count(entries))}</p>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold tabular-nums">{total}</p>
                {priced.length > 0 && unpriced.length > 0 && <p className="text-sm text-muted-foreground">{t.unpriced(count(unpriced))}</p>}
              </div>
            </div>

            {/* the buy button under it: small, and on the right */}
            <button
              type="button"
              disabled={priced.length === 0}
              onClick={() => onBuy(priced)}
              className="glass glass-dark mt-3 ml-auto flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 text-[14px] font-medium whitespace-nowrap text-white transition-transform active:scale-[0.97] disabled:cursor-default disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
            >
              <CreditCard className="size-3.5 shrink-0" aria-hidden /> {t.buy}
            </button>
            <p className="mt-2 text-right text-[13px] text-[#4d5457]">{t.demo}</p>
          </>
        )}
      </div>
    </motion.div>
  );
}
