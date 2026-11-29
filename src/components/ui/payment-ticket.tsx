"use client";

/**
 * The ticket shown after "buying" the bag. There are no payments in this store, so the ticket says
 * on its face that it is a demo: no money moved and no order was sent.
 */
import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { ChevronLeft, CircleCheck, CreditCard } from "lucide-react";

import { HeaderWall } from "@/components/ui/header-wall";

export type Ticket = {
  /** Digits only. */
  id: string;
  amount: number;
  items: number;
  issuedAt: Date;
};

const TEXT = {
  en: {
    title: "Ticket", back: "Back", thanks: "Thank you!", issued: "Your demo ticket is ready",
    id: "Ticket ID", amount: "Amount", date: "Date and time", method: "Demo payment",
    items: (n: number) => `${n} ${n === 1 ? "item" : "items"}, nothing charged`,
    notice: "Demo only: no payment was made and no order was sent. This is not a receipt.",
  },
  "pt-BR": {
    title: "Comprovante", back: "Voltar", thanks: "Obrigado!", issued: "Seu comprovante de demonstração está pronto",
    id: "Número", amount: "Valor", date: "Data e hora", method: "Pagamento de demonstração",
    items: (n: number) => `${n} ${n === 1 ? "item" : "itens"}, nada foi cobrado`,
    notice: "Apenas demonstração: nenhum pagamento foi feito e nenhum pedido foi enviado. Isto não é um recibo.",
  },
};

/** Bars drawn from the digits. A picture only: it is no real barcode, so no scanner or bank reads it. */
function Bars({ digits }: { digits: string }) {
  let x = 0;
  const bars = [...digits.repeat(3)].map((digit, i) => {
    const width = 1 + (Number(digit) % 3);
    const bar = <rect key={i} x={x} width={width} height="50" />;
    x += width + 1 + ((Number(digit) + i) % 2);
    return bar;
  });
  return (
    <svg aria-hidden viewBox={`0 0 ${x} 50`} preserveAspectRatio="none" className="mx-auto h-12 w-[78%] fill-[#111111]">
      {bars}
    </svg>
  );
}

const dashed = "border-t border-dashed border-[#a99e8f]";
const small = "text-[12px] text-[#625b52]";

export function PaymentTicket({ ticket, locale, formatPrice, onClose }: {
  ticket: Ticket;
  locale: keyof typeof TEXT;
  formatPrice: (value: number) => string;
  onClose: () => void;
}) {
  const t = TEXT[locale];
  const backRef = useRef<HTMLButtonElement>(null);
  useEffect(() => backRef.current?.focus({ preventScroll: true }), []);

  const day = ticket.issuedAt.toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric" });
  const time = ticket.issuedAt.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={t.title}
      className="store-wall fixed inset-0 z-40 overflow-y-auto overscroll-contain"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div className="mx-auto w-full max-w-[920px] px-4 pb-12 sm:px-5">
        <HeaderWall className="z-10" />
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

        <motion.div
          className="mx-auto w-full max-w-[346px] drop-shadow-[0_18px_28px_rgba(60,44,28,0.18)]"
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1, ease: "easeOut" }}
        >
          <div className="rounded-t-2xl bg-white px-7 pt-7">
            <div className="mx-auto grid size-[58px] place-items-center rounded-full bg-black/[0.06]">
              <CircleCheck className="size-9" strokeWidth={1.6} aria-hidden />
            </div>
            <p className="mt-5 text-center text-[22px] font-semibold tracking-[-0.015em]">{t.thanks}</p>
            <p className="mt-1.5 text-center text-[14px] text-[#625b52]">{t.issued}</p>
            <dl className={`mt-8 flex justify-between gap-3 pt-5 ${dashed}`}>
              <div>
                <dt className={small}>{t.id}</dt>
                <dd className="mt-0.5 font-mono text-[14px]">{ticket.id}</dd>
              </div>
              <div className="text-right">
                <dt className={small}>{t.amount}</dt>
                <dd className="mt-0.5 text-[17px] font-bold tabular-nums">{formatPrice(ticket.amount)}</dd>
              </div>
            </dl>
          </div>

          {/* the row with a bite out of each side, where a paper ticket tears */}
          <div aria-hidden className="-my-px h-[34px] bg-white [mask:radial-gradient(circle_at_0_50%,#0000_15px,#000_15.5px)_left/51%_100%_no-repeat,radial-gradient(circle_at_100%_50%,#0000_15px,#000_15.5px)_right/51%_100%_no-repeat]" />

          <div className="rounded-b-2xl bg-white px-7 pb-7">
            <dl>
              <dt className={small}>{t.date}</dt>
              <dd className="mt-0.5 text-[14px] font-semibold">{day} • {time}</dd>
            </dl>
            <div className="mt-6 flex items-center gap-4 rounded-lg bg-black/[0.04] p-4">
              <CreditCard className="size-6 shrink-0" strokeWidth={1.6} aria-hidden />
              <div>
                <p className="text-[14px] font-semibold">{t.method}</p>
                <p className="mt-0.5 text-[13px] text-[#625b52]">{t.items(ticket.items)}</p>
              </div>
            </div>
            <div className={`mt-6 pt-8 ${dashed}`}>
              <Bars digits={ticket.id} />
              <p className="mt-3 text-center text-[13px] tracking-[0.32em] text-[#625b52] tabular-nums">DEMO{ticket.id.slice(-8)}</p>
              <p className="mt-5 text-center text-[12px] leading-snug font-semibold">{t.notice}</p>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
