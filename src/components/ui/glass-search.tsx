"use client";

/**
 * A search field and a filter button in liquid glass: translucent and blurred, with bright edges.
 * It is set in the system font, as on an iPhone. On phones there is no room beside the store name,
 * so it starts as a single glass icon and opens into the full field.
 */
import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";

import { cn } from "@/lib/utils";

export type SortOrder = "default" | "asc" | "desc";

const TEXT = {
  en: {
    search: "Search products", clear: "Clear search", close: "Close search", filters: "Filters", filterTitle: "Filter",
    category: "Category", all: "All", sort: "Sort by", sorts: { default: "Default", asc: "Lowest price", desc: "Highest price" },
    reset: "Clear filters", results: (n: number, total: number) => `${n} of ${total} ${total === 1 ? "product" : "products"}`,
  },
  "pt-BR": {
    search: "Buscar produtos", clear: "Limpar busca", close: "Fechar busca", filters: "Filtros", filterTitle: "Filtrar",
    category: "Categoria", all: "Todos", sort: "Ordenar", sorts: { default: "Padrão", asc: "Menor preço", desc: "Maior preço" },
    reset: "Limpar filtros", results: (n: number, total: number) => `${n} de ${total} ${total === 1 ? "produto" : "produtos"}`,
  },
};

// the system font of the device, whichever it is
const SYSTEM_FONT = `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, Roboto, sans-serif`;

const pill = "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-[#111111] transition-[transform,opacity] duration-100 active:scale-[0.94] focus-visible:outline-none";

export function GlassSearch({
  query, onQueryChange, categories, category, onCategoryChange, sort, onSortChange, count, total, locale,
  onOpenChange, hidden, className,
}: {
  query: string;
  onQueryChange: (query: string) => void;
  categories: string[];
  /** The chosen category, or null for all. */
  category: string | null;
  onCategoryChange: (category: string | null) => void;
  sort: SortOrder;
  onSortChange: (sort: SortOrder) => void;
  /** How many products match now, and how many there are. */
  count: number;
  total: number;
  locale: keyof typeof TEXT;
  /** Tells the page when the field is open on a phone, so it can clear the store name away. */
  onOpenChange?: (open: boolean) => void;
  /** Out of the way, for example while a product page is open. */
  hidden?: boolean;
  className?: string;
}) {
  const t = TEXT[locale];
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const filterButton = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  // phones only: the field is open. From md up it is always shown.
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState(false);
  const filtered = category !== null || sort !== "default";

  useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  // a tap outside the filter panel closes it
  useEffect(() => {
    if (!panel) return;
    const away = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setPanel(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [panel]);

  const openField = () => {
    // focused right away, inside the tap, so a phone raises its keyboard
    input.current?.focus();
    setOpen(true);
  };
  const clear = () => {
    if (query) onQueryChange("");
    else setOpen(false);
    input.current?.focus();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    if (panel) {
      e.stopPropagation();
      setPanel(false);
      filterButton.current?.focus();
    } else if (query) {
      e.stopPropagation();
      onQueryChange("");
    }
  };
  // leaving the field empty closes it again on a phone
  const onBlur = (e: FocusEvent) => {
    if (!wrap.current?.contains(e.relatedTarget as Node | null) && !query && !panel) setOpen(false);
  };
  const reset = () => {
    onCategoryChange(null);
    onSortChange("default");
  };

  return (
    <div
      ref={wrap}
      inert={hidden}
      aria-hidden={hidden || undefined}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      style={{ fontFamily: SYSTEM_FONT }}
      className={cn(
        "fixed top-4 z-30 flex items-center gap-2 transition-opacity duration-300",
        open ? "right-[60px] left-3" : "right-[60px]",
        // leaves room for the store name on one side and the bag on the other
        "md:right-auto md:left-1/2 md:w-[min(440px,calc(100vw-520px))] md:-translate-x-1/2",
        hidden && "pointer-events-none opacity-0",
        className,
      )}
    >
      {/* the bag sits right after the filter button (after the search icon on a phone, until the field opens), and they share one glass capsule */}
      <div aria-hidden className="glass pointer-events-none absolute top-0 -right-11 -z-10 h-11 w-[88px] rounded-full" />
      <form role="search" onSubmit={(e) => e.preventDefault()} className={cn("glass flex h-11 min-w-0 items-center rounded-full transition-[background-color] focus-within:[--glass-opacity:0.45]", open ? "flex-1" : "glass-joined-phone max-md:w-11 max-md:flex-none md:flex-1")}>
        <button type="button" tabIndex={-1} aria-label={t.search} onClick={openField} className={pill}>
          <Search className="size-[19px]" strokeWidth={1.8} aria-hidden />
        </button>
        <input
          ref={input}
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={t.search}
          aria-label={t.search}
          autoComplete="off"
          enterKeyHint="search"
          // 16px, so that a phone does not zoom the page when the field is focused
          className={cn(
            "h-full min-w-0 flex-1 bg-transparent text-[16px] text-[#111111] outline-none placeholder:text-[#6c6c70] [&::-webkit-search-cancel-button]:hidden",
            !open && "max-md:pointer-events-none max-md:w-0 max-md:flex-none",
          )}
        />
        {/* on a phone the open field always has it, to close it; elsewhere only while there is text */}
        {(query || open) && (
          <button type="button" aria-label={query ? t.clear : t.close} onClick={clear} className={cn("grid size-11 shrink-0 cursor-pointer place-items-center", !query && "md:hidden")}>
            <span className="grid size-[18px] place-items-center rounded-full bg-[#6c6c70]/70 text-white"><X className="size-3" strokeWidth={3} aria-hidden /></span>
          </button>
        )}
      </form>

      <button
        ref={filterButton}
        type="button"
        aria-label={t.filters}
        aria-expanded={panel}
        aria-controls={panelId}
        onClick={() => setPanel((v) => !v)}
        className={cn(pill, "glass glass-joined relative focus-visible:[--glass-opacity:0.45]", !open && "max-md:hidden")}
      >
        <SlidersHorizontal className="size-[19px]" strokeWidth={1.8} aria-hidden />
        {filtered && <span className="absolute top-2 right-2 size-2 rounded-full bg-[#111111] ring-2 ring-white/80" aria-hidden />}
      </button>

      {panel && (
        <div
          id={panelId}
          role="group"
          aria-label={t.filterTitle}
          className="glass glass-strong fixed top-[68px] right-3 left-3 rounded-[26px] p-4 text-[#111111] md:absolute md:top-[calc(100%+8px)] md:right-0 md:left-auto md:w-[330px]"
        >
          <div className="flex items-center justify-between">
            <p className="text-[17px] font-semibold">{t.filterTitle}</p>
            <button type="button" onClick={reset} disabled={!filtered} className="min-h-9 cursor-pointer px-1 text-[15px] text-[#111111] enabled:hover:opacity-60 disabled:cursor-default disabled:opacity-40">
              {t.reset}
            </button>
          </div>

          <p className="mt-3 mb-2 text-[13px] text-[#6c6c70]">{t.category}</p>
          <div className="flex flex-wrap gap-2">
            {[null, ...categories].map((name) => (
              <button
                key={name ?? "all"}
                type="button"
                aria-pressed={category === name}
                onClick={() => onCategoryChange(name)}
                className="min-h-9 cursor-pointer rounded-full bg-white/45 px-3.5 text-[14px] shadow-[inset_0_0_0_0.75px_rgb(255_255_255/0.8)] transition-colors hover:bg-white/70 aria-pressed:bg-[#060608] aria-pressed:bg-[linear-gradient(180deg,rgb(255_255_255/0.3),rgb(255_255_255/0.06)_47%,transparent_50%)] aria-pressed:text-white aria-pressed:backdrop-blur-md aria-pressed:shadow-[inset_0_0_0_0.75px_rgb(255_255_255/0.3),inset_0_1px_1px_rgb(255_255_255/0.45)]"
              >
                {name ?? t.all}
              </button>
            ))}
          </div>

          <p className="mt-4 mb-2 text-[13px] text-[#6c6c70]">{t.sort}</p>
          <div className="flex rounded-full bg-black/[0.07] p-1">
            {(["default", "asc", "desc"] as const).map((order) => (
              <button
                key={order}
                type="button"
                aria-pressed={sort === order}
                onClick={() => onSortChange(order)}
                className="min-h-9 flex-1 cursor-pointer rounded-full px-2 text-[14px] transition-colors aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:shadow-[0_1px_4px_rgba(0,0,0,0.18)]"
              >
                {t.sorts[order]}
              </button>
            ))}
          </div>

          <p role="status" className="mt-4 text-center text-[13px] text-[#6c6c70] tabular-nums">{t.results(count, total)}</p>
        </div>
      )}
    </div>
  );
}
