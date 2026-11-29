"use client";

/** What customers wrote about one product: a page like the bag's, with outlined cards on the store wall. */
import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { ChevronLeft, Quote, Star } from "lucide-react";

import { HeaderWall } from "@/components/ui/header-wall";

export type Review = {
  name: string;
  text: string;
  /** Whole stars, 1 to 5. */
  rating: number;
};

const TEXT = {
  en: { title: "Reviews", back: "Back", stars: (n: number) => `${n} out of 5 stars`, sample: "These are examples to show the layout, not customer reviews." },
  "pt-BR": { title: "Avaliações", back: "Voltar", stars: (n: number) => `${n} de 5 estrelas`, sample: "São exemplos para mostrar o layout, não avaliações de clientes." },
};

export function ReviewsView({ reviews, productName, sample, locale, onClose }: {
  reviews: Review[];
  productName: string;
  /** Says on screen that the reviews are made up. */
  sample?: boolean;
  locale: keyof typeof TEXT;
  onClose: () => void;
}) {
  const t = TEXT[locale];
  const backRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    backRef.current?.focus({ preventScroll: true });
    return () => opener?.focus({ preventScroll: true });
  }, []);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${t.title}: ${productName}`}
      className="store-wall fixed inset-0 z-40 overflow-y-auto overscroll-contain"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div className="mx-auto w-full max-w-[920px] px-4 pb-12 sm:px-5">
        {/* the arrow and the title are one way back, as on the bag page */}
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
        <p className="text-[17px] font-semibold">{productName}</p>
        {sample && <p className="mt-1 text-[14px] text-[#524c44]">{t.sample}</p>}

        <ul className="mt-4 flex flex-col gap-4">
          {reviews.map((review) => (
            <li key={review.name} className="rounded-lg border border-[#a99e8f] p-6 sm:p-8">
              <div className="flex gap-1.5" role="img" aria-label={t.stars(review.rating)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className={n <= review.rating ? "size-5 fill-[#eab308] text-[#eab308]" : "size-5 text-black/20"} aria-hidden />
                ))}
              </div>
              <figure>
                <blockquote className="relative mt-6">
                  <Quote className="absolute -top-3 -left-2 size-9 rotate-180 text-black/10" aria-hidden />
                  <p className="relative text-[17px] leading-[1.65] font-medium sm:text-[19px]">"{review.text}"</p>
                </blockquote>
                <figcaption className="mt-8 border-t border-[#a99e8f] pt-5 text-[16px] font-semibold">{review.name}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
}
