import * as React from "react"

import { cn } from "@/lib/utils"

/** A line in a column: a link with `href`, a button with `onSelect`, or plain text with neither. */
export type FooterItem = { name: string; href?: string; onSelect?: () => void }

interface Footer7Props extends React.HTMLAttributes<HTMLElement> {
  /** The mark beside the name: an icon or a small image. */
  logo?: React.ReactNode
  name: string
  description?: string
  /** A smaller line under the description. */
  note?: string
  /** What screen readers call the footer navigation. */
  navLabel?: string
  sections: Array<{ title: string; links: FooterItem[] }>
  /** Icons that link to the store's accounts. Leave out until there are accounts to link. */
  socialLinks?: Array<{ icon: React.ReactElement; href: string; label: string }>
  copyright: string
  /** The line at the end of the bottom bar. */
  legalLinks?: FooterItem[]
}

// at least 44 px tall wherever a finger taps it
const tap = "max-md:inline-flex max-md:min-h-11 max-md:items-center pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center"
const action = "cursor-pointer text-left font-medium transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-foreground"

function Item({ item, className }: { item: FooterItem; className?: string }) {
  if (item.href) return <a href={item.href} className={cn(action, className)}>{item.name}</a>
  if (item.onSelect) return <button type="button" onClick={item.onSelect} className={cn(action, className)}>{item.name}</button>
  return <span className={className}>{item.name}</span>
}

export const Footer7 = ({
  logo,
  name,
  description,
  note,
  navLabel = "Footer",
  sections,
  socialLinks,
  copyright,
  legalLinks,
  className,
  ...props
}: Footer7Props) => {
  return (
    <footer className={cn("py-16 md:py-24", className)} {...props}>
      <div className="mx-auto w-full max-w-[1200px] px-6 md:px-10">
        <div className="flex w-full flex-col justify-between gap-10 lg:flex-row lg:items-start lg:text-left">
          <div className="flex w-full flex-col justify-between gap-6 lg:items-start">
            <div className="flex items-center gap-2.5 lg:justify-start">
              {logo}
              <h2 className="text-xl font-semibold tracking-[0.06em]">{name}</h2>
            </div>
            <div className="flex max-w-[360px] flex-col gap-3">
              {description && <p className="text-sm text-muted-foreground">{description}</p>}
              {note && <p className="text-[13px] text-muted-foreground">{note}</p>}
            </div>
            {socialLinks && socialLinks.length > 0 && (
              <ul className="flex items-center space-x-6 text-muted-foreground">
                {socialLinks.map((social) => (
                  <li key={social.label} className="font-medium hover:text-primary">
                    <a href={social.href} aria-label={social.label} className={tap}>
                      {social.icon}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <nav aria-label={navLabel} className="grid w-full gap-8 md:grid-cols-3 lg:gap-12">
            {sections.map((section) => (
              <div key={section.title}>
                <h3 className="mb-4 font-bold">{section.title}</h3>
                <ul className="space-y-3 text-sm text-muted-foreground pointer-coarse:space-y-0">
                  {section.links.map((link) => (
                    <li key={link.name}>
                      <Item item={link} className={tap} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-10 flex flex-col justify-between gap-4 border-t border-[#c6c6c8] pt-8 text-xs font-medium text-muted-foreground md:flex-row md:items-center md:text-left">
          <p className="order-2 md:order-1">{copyright}</p>
          {legalLinks && legalLinks.length > 0 && (
            <ul className="order-1 flex flex-col gap-2 md:order-2 md:flex-row">
              {legalLinks.map((link) => (
                <li key={link.name} className="hover:text-primary">
                  <Item item={link} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </footer>
  )
}
