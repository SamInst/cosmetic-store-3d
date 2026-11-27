import { ProductShelf } from '@/components/ui/skincare-product-shelf'
import { PRODUCTS } from '@/data/products'

export default function App() {
  return (
    <ProductShelf products={PRODUCTS} brand="LOJA DE COSMÉTICOS" locale="pt-BR" currency={'R$ '}>
      {/* hidden on phones, where a fixed line would cover the price and buttons */}
      <p className="fixed right-5 bottom-4 z-40 m-0 hidden text-[12px] text-[#6e6e73] md:block">
        Design da prateleira:{' '}
        <a
          href="https://aakashmehra.com/ref/productshelf"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#1d1d1f] underline-offset-4 hover:underline"
        >
          aakashmehra.com
        </a>
      </p>
    </ProductShelf>
  )
}
