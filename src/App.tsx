import { StoreFooter } from '@/components/store-footer'
import { ProductShelf } from '@/components/ui/skincare-product-shelf'
import { PRODUCTS } from '@/data/products'

const BRAND = '3D PRODUCT STORE'

export default function App() {
  return (
    <ProductShelf
      products={PRODUCTS}
      brand={BRAND}
      locale="pt-BR"
      currency={'R$ '}
      footer={(openProduct) => <StoreFooter name={BRAND} onOpen={openProduct} />}
    />
  )
}
