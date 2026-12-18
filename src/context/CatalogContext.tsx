import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { fetchCategories, fetchProducts } from '../services/catalog'
import type { Category } from '../types/category'
import type { Product } from '../types/product'
import { useAuth } from './AuthContext'

interface CatalogContextValue {
  ready: boolean
  error: string
  revision: number
  categories: Category[]
  products: Product[]
  reload: () => Promise<void>
}

const CatalogContext = createContext<CatalogContextValue | null>(null)
const REFRESH_MS = 5 * 60_000

export function CatalogProvider({ children }: { children: ReactNode }) {
  const { ready: authReady, session } = useAuth()
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const inflight = useRef<Promise<void> | null>(null)

  const reload = useCallback(async () => {
    if (inflight.current) return inflight.current
    setError('')
    inflight.current = (async () => {
      try {
        const [nextCategories, nextProducts] = await Promise.all([
          fetchCategories(),
          fetchProducts(),
        ])
        setCategories(nextCategories)
        setProducts(nextProducts)
        setRevision(Date.now())
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Catalog request failed')
      } finally {
        setReady(true)
        inflight.current = null
      }
    })()
    return inflight.current
  }, [])

  useEffect(() => {
    if (!authReady) return
    void reload()
  }, [authReady, reload, session?.user.id])

  useEffect(() => {
    function refreshIfVisible() {
      if (document.visibilityState === 'visible') void reload()
    }
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) void reload()
    }

    document.addEventListener('visibilitychange', refreshIfVisible)
    window.addEventListener('focus', refreshIfVisible)
    window.addEventListener('pageshow', onPageShow)
    const timer = window.setInterval(refreshIfVisible, REFRESH_MS)

    return () => {
      document.removeEventListener('visibilitychange', refreshIfVisible)
      window.removeEventListener('focus', refreshIfVisible)
      window.removeEventListener('pageshow', onPageShow)
      window.clearInterval(timer)
    }
  }, [reload])

  const value = useMemo(
    () => ({ ready, error, revision, categories, products, reload }),
    [ready, error, revision, categories, products, reload],
  )

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

export function useCatalog(): CatalogContextValue {
  const value = useContext(CatalogContext)
  if (!value) throw new Error('useCatalog must be used within CatalogProvider')
  return value
}
