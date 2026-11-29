import type { CSSProperties } from 'react'

import { WordmarkFooter } from '@/components/ui/wordmark-footer'
import { PRODUCTS } from '@/data/products'

// the footer reads theme tokens: grey text dark enough to read on the wall
const wallText = { '--muted-foreground': '#524c44' } as CSSProperties

const year = new Date().getFullYear()

const scented = ['Perfume', 'Desodorante corporal']

/** What the store says about itself under the shelves. */
export function StoreFooter({ name, onOpen }: { name: string; onOpen: (id: string) => void }) {
  const links = (list: typeof PRODUCTS) => list.map((p) => ({ label: p.short, onSelect: () => onOpen(p.id) }))

  return (
    <WordmarkFooter
      name={name}
      year={year}
      description="Uma vitrine em 3D de perfumes, cuidados com a pele e maquiagem. Abra um produto para girar, aproximar e conhecer a embalagem antes de escolher."
      note="Os modelos 3D são representações. Confira volume, cor e ingredientes na embalagem."
      navLabel="Rodapé"
      className="border-t border-[#a99e8f] bg-transparent"
      style={wallText}
      columns={[
        { title: 'Perfumes e corpo', links: links(PRODUCTS.filter((p) => scented.includes(p.category))) },
        { title: 'Pele e maquiagem', links: links(PRODUCTS.filter((p) => !scented.includes(p.category))) },
        {
          title: 'Como usar a vitrine',
          links: [
            { label: 'Toque em um produto para abrir.' },
            { label: 'Arraste para girar.' },
            { label: 'Com o zoom, mova com dois dedos.' },
            { label: 'Na sacola, marque os itens para ver o total.' },
          ],
        },
      ]}
    />
  )
}
