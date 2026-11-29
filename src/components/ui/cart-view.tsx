"use client";

/** The bag as a full page: one product card per line and the total of the ticked lines. */
import { useEffect, useRef, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, CreditCard, Minus, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { HeaderWall } from "@/components/ui/header-wall";
import { ProductCard } from "@/components/ui/product-card-1";
import type { Product } from "@/components/ui/skincare-product-shelf";

export const MAX_QUANTITY = 9;

/** One line of the bag: a product in one size. */
export type CartLine = { id: string; size: string; qty: number; selected: boolean; wishlisted: boolean };

export type CartEntry = CartLine & {
  product: Product;
  /** Price of one unit in this size. Missing while the price is not set. */
  unitPrice?: number;
};

const TEXT = {
  en: {
    title: "Your bag", back: "Back", empty: "Your bag is empty.", browse: "See the products",
    include: "Include in total", favourite: (name: string) => `Mark ${name} as favourite`,
    size: "Size", each: "each", remove: "Remove", less: "Decrease quantity", more: "Increase quantity",
    total: "Total", ticked: (n: number) => `${n} ${n === 1 ? "item" : "items"} selected`,
    buy: "Buy now", demo: "Demo: nothing will be charged.",
    unpriced: (n: number) => `Plus ${n} ${n === 1 ? "item" : "items"} with price on request`,
  },
  "pt-BR": {
    title: "Sua sacola", back: "Voltar", empty: "Sua sacola está vazia.", browse: "Ver os produtos",
    include: "Somar no total", favourite: (name: string) => `Marcar ${name} como favorito`,
    size: "Tamanho", each: "cada", remove: "Remover", less: "Diminuir quantidade", more: "Aumentar quantidade",
    total: "Total", ticked: (n: number) => `${n} ${n === 1 ? "item selecionado" : "itens selecionados"}`,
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
  /** Buys the ticked lines that have a price. */
  onBuy: (bought: CartEntry[]) => void;
  onClose: () => void;
}) {
  const t = TEXT[locale];
  const backRef = useRef<HTMLButtonElement>(null);
  useEffect(() => backRef.current?.focus({ preventScroll: true }), []);

  const ticked = entries.filter((e) => e.selected);
  const sum = ticked.reduce((total, e) => total + (e.unitPrice ?? 0) * e.qty, 0);
  const count = (list: CartEntry[]) => list.reduce((total, e) => total + e.qty, 0);
  const priced = ticked.filter((e) => e.unitPrice !== undefined);
  const unpriced = ticked.filter((e) => e.unitPrice === undefined);
  // with nothing but unpriced lines ticked, a total of zero would mislead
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
        <HeaderWall className="z-10" />
        {/* stays at the top while the page scrolls under it */}
        <h2 className="pointer-events-none sticky top-0 z-20 py-4 text-[22px] font-semibold tracking-[-0.015em]">
          <button
            ref={backRef}
            type="button"
            title={t.back}
            onClick={onClose}
            className="pointer-events-auto -ml-2 flex h-11 cursor-pointer items-center gap-1.5 transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-[#111111]"
          >
            <ChevronLeft className="size-[22px]" strokeWidth={2} aria-hidden />
            <span className="sr-only">{t.back}: </span>
            {t.title}
          </button>
        </h2>

        {entries.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-24 text-center">
            <p className="text-[17px] text-[#524c44]">{t.empty}</p>
            <Button size="lg" onClick={onClose}>{t.browse}</Button>
          </div>
        ) : (
          <>
            <ul className="flex flex-col gap-4">
              <AnimatePresence>
                {entries.map((entry) => {
                  const p = entry.product;
                  const line = entry.unitPrice === undefined ? undefined : entry.unitPrice * entry.qty;
                  return (
                    <motion.li key={`${entry.id} ${entry.size}`} layout exit={{ opacity: 0 }}>
                      <ProductCard
                        media={renderMedia(p)}
                        title={p.name}
                        subtitle={p.tagline}
                        specifications={[`${t.size}: ${entry.size}`, ...p.benefits.slice(0, 3)]}
                        price={formatPrice(line)}
                        priceNote={entry.unitPrice !== undefined && entry.qty > 1
                          ? <span className="text-muted-foreground">{formatPrice(entry.unitPrice)} {t.each}</span>
                          : undefined}
                        checkLabel={t.include}
                        checked={entry.selected}
                        onCheckedChange={(selected) => onChange(entry, { selected })}
                        wishlisted={entry.wishlisted}
                        onWishlistChange={(wishlisted) => onChange(entry, { wishlisted })}
                        wishlistLabel={t.favourite(p.name)}
                        actions={
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center rounded-lg border">
                              <Button variant="ghost" size="icon-lg" aria-label={t.less} disabled={entry.qty === 1} onClick={() => onChange(entry, { qty: entry.qty - 1 })}>
                                <Minus />
                              </Button>
                              <span className="w-8 text-center text-[15px] tabular-nums" aria-live="polite">{entry.qty}</span>
                              <Button variant="ghost" size="icon-lg" aria-label={t.more} disabled={entry.qty >= MAX_QUANTITY} onClick={() => onChange(entry, { qty: entry.qty + 1 })}>
                                <Plus />
                              </Button>
                            </div>
                            <Button variant="ghost" size="lg" className="text-muted-foreground" onClick={() => onRemove(entry)}>
                              <Trash2 /> {t.remove}
                            </Button>
                          </div>
                        }
                      />
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>

            <div className="mt-6 flex flex-wrap items-end justify-between gap-3 rounded-lg border bg-background p-4 md:p-6" aria-live="polite">
              <div>
                <p className="text-[17px] font-semibold">{t.total}</p>
                <p className="text-sm text-muted-foreground">{t.ticked(count(ticked))}</p>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold tabular-nums">{total}</p>
                {priced.length > 0 && unpriced.length > 0 && <p className="text-sm text-muted-foreground">{t.unpriced(count(unpriced))}</p>}
              </div>
            </div>

            <Button className="mt-4 h-12 w-full text-[16px]" disabled={priced.length === 0} onClick={() => onBuy(priced)}>
              <CreditCard /> {t.buy}
            </Button>
            <p className="mt-2 text-center text-[13px] text-[#524c44]">{t.demo}</p>
          </>
        )}
      </div>
    </motion.div>
  );
}
