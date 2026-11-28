import { ProductShelf } from '@/components/ui/skincare-product-shelf'
import { PRODUCTS } from '@/data/products'

export default function App() {
  return (
    <ProductShelf products={PRODUCTS} brand="3D PRODUCT STORE" locale="pt-BR" currency={'R$ '} />
  )
}
