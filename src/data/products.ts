import type { Product } from '@/components/ui/skincare-product-shelf'

/**
 * The store's catalogue. Only the soap's "Rosa Mosqueta" and "100 ml" were read from a 3D model.
 * Check every other field against the real product before publishing.
 */
export const PRODUCTS: Product[] = [
  {
    id: 'sabonete-rosa-mosqueta',
    kind: 'tube',
    model: { src: '/models/sabonete-facial.glb' },
    name: 'Sabonete Facial Rosa Mosqueta',
    short: 'Sabonete Rosa Mosqueta',
    category: 'Limpeza facial',
    // colours are only used by the drawn packs, not by a 3D model
    color: '#f7c9d9',
    cap: '#e8267d',
    label: '#f7c9d9',
    ink: '#8a1146',
    price: 19.9, // EXAMPLE PRICE: replace with the real one
    sizes: ['100 ml'],
    tagline: 'Limpeza do rosto com rosa mosqueta.',
    description: 'Sabonete facial com rosa mosqueta, em bisnaga de 100 ml.',
    benefits: ['Com rosa mosqueta', 'Bisnaga de 100 ml', 'Para o rosto'],
    ingredients: 'Consulte a lista de ingredientes na embalagem.',
    howTo: 'Aplique no rosto molhado, massageie com movimentos suaves e enxágue bem.',
  },
  {
    id: 'serum-facial',
    kind: 'dropper',
    model: { src: '/models/serum-facial.glb', height: 0.8 },
    name: 'Sérum Facial',
    short: 'Sérum Facial',
    category: 'Sérum',
    color: '#f7c9d9',
    cap: '#e8267d',
    label: '#f7c9d9',
    ink: '#8a1146',
    price: 29.9, // EXAMPLE PRICE: replace with the real one
    sizes: ['30 ml'], // UNCONFIRMED: the volume is not readable on the model's label
    tagline: 'Sérum para o rosto.',
    description: 'Sérum facial.',
    benefits: ['Para o rosto'],
    ingredients: 'Consulte a lista de ingredientes na embalagem.',
    howTo: 'Siga as instruções da embalagem.',
  },
  {
    id: 'bruma',
    kind: 'mist',
    // the model shows the box and the spray bottle side by side
    model: { src: '/models/bruma.glb', height: 0.88 },
    name: 'Bruma', // only this word is readable on the label
    short: 'Bruma',
    category: 'Bruma',
    color: '#f7c9d9',
    cap: '#e8267d',
    label: '#f7c9d9',
    ink: '#8a1146',
    price: 24.9, // EXAMPLE PRICE: replace with the real one
    sizes: ['100 ml'], // UNCONFIRMED: check the volume on the real bottle
    tagline: 'Bruma em spray.',
    description: 'Bruma em frasco spray.',
    benefits: ['Frasco spray'],
    ingredients: 'Consulte a lista de ingredientes na embalagem.',
    howTo: 'Siga as instruções da embalagem.',
  },
]
