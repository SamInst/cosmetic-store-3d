import type { CSSProperties } from 'react'
import { Box } from 'lucide-react'

import { Footer7 } from '@/components/ui/footer-7'
import { PRODUCTS } from '@/data/products'

// the footer reads theme tokens: grey text dark enough to read on the wall
const wallText = { '--muted-foreground': '#4d5457' } as CSSProperties

const year = new Date().getFullYear()

const scented = ['Perfume', 'Desodorante corporal']

/** What the store says about itself under the shelves. */
export function StoreFooter({ name, onOpen }: { name: string; onOpen: (id: string) => void }) {
  const links = (list: typeof PRODUCTS) => list.map((p) => ({ name: p.short, onSelect: () => onOpen(p.id) }))

  return (
    <Footer7
      logo={<Box className="size-7" strokeWidth={1.6} aria-hidden />}
      name={name}
      description="Uma vitrine em 3D de perfumes, cuidados com a pele e maquiagem. Abra um produto para girar, aproximar e conhecer a embalagem antes de escolher."
      note="Os modelos 3D são representações. Confira volume, cor e ingredientes na embalagem."
      navLabel="Rodapé"
      className="border-t border-[#aab6b8] bg-[#f2f2f7]"
      style={wallText}
      sections={[
        { title: 'Perfumes e corpo', links: links(PRODUCTS.filter((p) => scented.includes(p.category))) },
        { title: 'Pele e maquiagem', links: links(PRODUCTS.filter((p) => !scented.includes(p.category))) },
        {
          title: 'Como usar a vitrine',
          links: [
            { name: 'Toque em um produto para abrir.' },
            { name: 'Arraste para girar.' },
            { name: 'Com o zoom, mova com dois dedos.' },
            { name: 'Na sacola, ajuste a quantidade e veja o total.' },
          ],
        },
      ]}
      copyright={`© ${year} ${name}`}
      legalLinks={[{ name: 'Vitrine de demonstração: nenhum pagamento é processado.' }]}
    />
  )
}
