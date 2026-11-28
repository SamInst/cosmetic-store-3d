import type { Product } from '@/components/ui/skincare-product-shelf'

/**
 * The store's catalogue.
 * Prices and descriptions come from the loja-cosmetic project (src/data/produtos.js).
 * Brands, volumes and benefits were read from that project's product photos.
 * Neither source has ingredient lists or directions for use.
 * The Sceptre perfume is not in that project, see the note on its entry.
 */

/** Colours are only used by the drawn packs, not by a 3D model. */
const unusedPackColours = { color: '#f7c9d9', cap: '#e8267d', label: '#f7c9d9', ink: '#8a1146' }
const seeThePack = {
  ingredients: 'Consulte a lista de ingredientes na embalagem.',
  howTo: 'Siga as instruções da embalagem.',
}

export const PRODUCTS: Product[] = [
  {
    ...unusedPackColours,
    id: 'sceptre-bronzite',
    kind: 'perfume',
    model: { src: '/models/sceptre-bronzite.glb', height: 0.94 },
    name: 'Sceptre Bronzite',
    short: 'Sceptre Bronzite',
    category: 'Perfume',
    // no price yet
    sizes: ['100 ml'],
    // brand, concentration, volume and origin are stamped under the bottle
    tagline: 'Maison Alhambra. Eau de parfum cítrico e amadeirado.',
    // notes from online listings (grapefruit, Indian ginger, ambroxan), not from the maker;
    // some retailers list different ones
    description:
      'Perfume de perfil cítrico e amadeirado: abre fresco com toranja, ganha um toque especiado de gengibre indiano e termina no ambroxan, com um fundo ambarado.',
    benefits: [
      'Notas de saída: toranja',
      'Notas de coração: gengibre indiano',
      'Notas de fundo: ambroxan',
      'Eau de parfum em spray, 100 ml',
      'Fabricado nos Emirados Árabes Unidos',
    ],
    ingredients: seeThePack.ingredients,
    howTo: 'Borrife sobre a pele. Somente para uso externo.',
  },
  {
    ...unusedPackColours,
    ...seeThePack,
    id: 'sabonete-rosa-mosqueta',
    kind: 'tube',
    model: { src: '/models/sabonete-facial.glb' },
    name: 'Sabonete Líquido Pré Make Rosa Mosqueta',
    short: 'Sabonete Pré Make',
    category: 'Limpeza facial',
    price: 20,
    sizes: ['100 ml'],
    tagline: 'Face Beautiful Profissional. Limpa, hidrata e nutre antes da maquiagem.',
    description:
      'Sabonete facial suave que remove impurezas, controla a oleosidade e deixa a pele limpa, fresca e macia desde o primeiro uso.',
    benefits: ['Pré-maquiagem', 'Com óleo de rosa mosqueta e colágeno', 'Limpa, hidrata e nutre'],
  },
  {
    ...unusedPackColours,
    ...seeThePack,
    id: 'serum-facial',
    kind: 'dropper',
    model: { src: '/models/serum-facial.glb', height: 0.8 },
    name: 'Sérum Antiacne',
    short: 'Sérum Antiacne',
    category: 'Sérum',
    price: 18,
    sizes: ['30 ml'],
    tagline: 'Phállebeauty Cosmetics. Tratamento e prevenção.',
    // the store's text; it does not mention acne, unlike the label
    description:
      'Sérum facial leve e de rápida absorção, que hidrata profundamente, melhora a textura da pele e deixa um brilho saudável imediato.',
    benefits: [
      'Diminui o surgimento de novos cravos e espinhas',
      'Controla a oleosidade',
      'Reduz imperfeições',
      'Corrige lesões de acne',
      'Dermatologicamente testado',
    ],
  },
  {
    ...unusedPackColours,
    ...seeThePack,
    id: 'bruma',
    kind: 'mist',
    // the model shows the box and the spray bottle side by side
    model: { src: '/models/bruma.glb', height: 0.88 },
    name: 'Bruma Matte',
    short: 'Bruma Matte',
    category: 'Bruma',
    price: 15,
    sizes: ['130 ml'],
    tagline: 'Lady Beauty. Fixa a maquiagem e controla a oleosidade.',
    description:
      'Bruma facial refrescante que hidrata, fixa a maquiagem e devolve o viço natural da pele ao longo do dia.',
    benefits: [
      'Com colágeno',
      'Fixa a maquiagem',
      'Controle da oleosidade',
      'Para todos os tipos de pele',
      'Livre de corantes',
      'Livre de crueldade',
      'Produto 100% vegano',
    ],
  },
  {
    ...unusedPackColours,
    ...seeThePack,
    id: 'base-bruna-tavares',
    kind: 'bottle',
    model: { src: '/models/base-bruna-tavares.glb', height: 0.84 },
    name: 'Base Bruna Tavares',
    short: 'Base Bruna Tavares',
    category: 'Base',
    price: 50,
    sizes: ['Tamanho único'], // neither the project nor the photos give the volume or the shade
    tagline: 'Cobertura média com acabamento natural.',
    description:
      'Cobertura média, acabamento natural e textura leve que se adapta à pele, garantindo duração e uniformidade ao longo do dia.',
    benefits: ['Cobertura média', 'Acabamento natural', 'Textura leve'],
  },
  {
    ...unusedPackColours,
    ...seeThePack,
    id: 'paleta-sombras-sarah',
    kind: 'jar',
    // an open, flat pack: a quarter turn faces the lid forward, and the tilt shows the shades
    model: { src: '/models/paleta-sombras-sarah.glb', yaw: Math.PI / 2, tilt: 0.55, height: 0.52 },
    name: "Paleta de Sombras Sarah's Beauty",
    short: "Paleta Sarah's Beauty",
    category: 'Olhos',
    price: 25,
    sizes: ['15 cores'],
    tagline: "Sarah's Beauty. 15 cores para os olhos.",
    description:
      'Cores pigmentadas, textura macia e fácil de esfumar, perfeita para criar desde looks suaves até marcantes.',
    benefits: ['15 cores', 'Cores pigmentadas', 'Textura macia e fácil de esfumar'],
  },
]
