"use client"

import * as React from "react"
import { Plus } from "lucide-react"

import { cn } from "@/lib/utils"

// at least 44 px tall wherever a finger taps it
const tap = "max-md:inline-flex max-md:min-h-11 max-md:items-center pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center"
const display = "var(--font-display, var(--font-sans, sans-serif))"
const link = "cursor-pointer text-left text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground"

/** A line in a column: a link with `href`, a button with `onSelect`, or plain text with neither. */
export type FooterItem = { label: string; href?: string; onSelect?: () => void }
export type FooterColumn = { title: string; links: FooterItem[] }

export interface WordmarkFooterProps extends React.HTMLAttributes<HTMLElement> {
  /** The product name: the wordmark top left and the large name at the bottom. */
  name: string
  /** The name in the © line. */
  legalName?: string
  year: number
  description?: string
  /** A smaller line under the description. */
  note?: string
  email?: string
  /** A short status line next to a green dot, such as "All systems normal". */
  status?: string
  /** What screen readers call the footer navigation. */
  navLabel?: string
  columns: FooterColumn[]
  /** A small link at the end of the bottom line. */
  credit?: { label: string; href: string }
}

function Item({ item, className }: { item: FooterItem; className: string }) {
  if (item.href) return <a href={item.href} className={cn(link, className)}>{item.label}</a>
  if (item.onSelect) return <button type="button" onClick={item.onSelect} className={cn(link, className)}>{item.label}</button>
  // text needs no tall tap target
  return <span className="block py-1 text-[14px] leading-[22px] text-muted-foreground">{item.label}</span>
}

/**
 * A footer with a short description, link columns that fold on phones, and the product name set large,
 * fading into the background.
 */
export function WordmarkFooter({
  name,
  legalName,
  year,
  description,
  note,
  email,
  status,
  navLabel = "Footer",
  columns,
  credit,
  className,
  ...props
}: WordmarkFooterProps) {
  const fade = React.useId()

  return (
    <footer className={cn("relative overflow-hidden bg-background text-foreground", className)} {...props}>
      <div className="mx-auto grid w-full max-w-[1200px] gap-12 px-6 pt-16 pb-10 max-md:gap-6 max-md:pt-12 max-md:pb-6 md:grid-cols-12 md:px-10">
        <div className="md:col-span-4">
          <span className="block text-[20px] leading-none font-semibold tracking-[0.1em]" style={{ fontFamily: display }}>
            {name}
          </span>
          {description && <p className="mt-4 max-w-[320px] text-[14px] leading-[22px] text-muted-foreground">{description}</p>}
          {note && <p className="mt-3 max-w-[320px] text-[13px] leading-[20px] text-muted-foreground">{note}</p>}
          {status && (
            <p className="mt-6 inline-flex items-center gap-2 text-[13px] text-muted-foreground">
              <span className="size-2 rounded-full bg-emerald-500 dark:bg-emerald-400" aria-hidden="true" />
              {status}
            </p>
          )}
        </div>
        <nav aria-label={navLabel} className="grid grid-cols-2 gap-8 max-md:hidden md:col-span-8 md:col-start-5 lg:grid-cols-3 lg:pl-8">
          {columns.map((col) => (
            <div key={col.title}>
              <p className="text-[14px] font-semibold">{col.title}</p>
              <ul className="mt-4 grid content-start gap-2.5 pointer-coarse:mt-2 pointer-coarse:gap-0">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Item item={l} className={cn("text-[14px]", tap)} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        {/* phones: each column folds away; tap a heading to open it */}
        <nav aria-label={navLabel} className="-mx-4 grid gap-1 md:hidden">
          {columns.map((col) => (
            <details key={col.title} className="group rounded-2xl open:bg-foreground/[0.04]">
              <summary className="flex h-14 cursor-pointer list-none items-center justify-between px-4 [&::-webkit-details-marker]:hidden">
                <span className="text-[15px] font-semibold">{col.title}</span>
                <Plus className="size-4 text-muted-foreground transition-transform duration-300 group-open:rotate-45 motion-reduce:transition-none" strokeWidth={1.75} aria-hidden="true" />
              </summary>
              <ul className="px-4 pb-3">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Item item={l} className="block w-full py-3 text-[15px]" />
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </nav>
      </div>
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-2 px-6 pb-6 text-[13px] text-muted-foreground sm:flex-row sm:items-center sm:gap-6 md:px-10">
        <p className="tabular-nums">
          © {year} {legalName ?? name}
        </p>
        {email && (
          <a href={`mailto:${email}`} className={cn("hover:text-foreground", tap)}>
            {email}
          </a>
        )}
        {credit && (
          <a href={credit.href} className={cn("hover:text-foreground sm:ml-auto", tap)}>
            {credit.label}
          </a>
        )}
      </div>
      {/* the name, set large and fading into the background; drawn to the width, so a long name still fits */}
      <svg aria-hidden="true" viewBox="0 0 1000 80" className="pointer-events-none mx-auto block w-full max-w-[1200px] px-4 select-none md:px-8">
        <defs>
          <linearGradient id={fade} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: "var(--primary)", stopOpacity: 0.34 }} />
            <stop offset="1" style={{ stopColor: "var(--primary)", stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        <text x="0" y="74" textLength="1000" lengthAdjust="spacingAndGlyphs" fontSize="100" fontWeight="700" fill={`url(#${fade})`} style={{ fontFamily: display }}>
          {name}
        </text>
      </svg>
    </footer>
  )
}

export default WordmarkFooter
