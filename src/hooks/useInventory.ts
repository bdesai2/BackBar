import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Product, InventoryItem } from '../lib/matching'

export type FillLevel = InventoryItem['fill_level']
export type InventoryEntry = InventoryItem & { product: Product }
export type NewProduct = Pick<Product, 'brand' | 'name' | 'generic_type' | 'category' | 'abv'>

const UNIQUE_VIOLATION = '23505'

export function useInventory(userId: string | null) {
  const [items, setItems] = useState<InventoryEntry[]>([])
  const [catalog, setCatalog] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }
    setError(null)
    const [inv, prods] = await Promise.all([
      supabase.from('inventory').select('*, products(*)').eq('user_id', userId),
      supabase.from('products').select('*').order('brand'),
    ])
    if (inv.error) return setError(`Inventory fetch failed: ${inv.error.message}`), setLoading(false)
    if (prods.error) return setError(`Products fetch failed: ${prods.error.message}`), setLoading(false)

    setItems(
      ((inv.data ?? []) as any[])
        .filter((row) => row.products)
        .map(({ products, ...row }) => ({ ...row, product: products as Product }))
    )
    setCatalog((prods.data ?? []) as Product[])
    setLoading(false)
  }, [userId])

  useEffect(() => {
    load()
  }, [load])

  /** Run a mutation, then refresh. Returns an error message or null. */
  const mutate = useCallback(
    async (fn: () => PromiseLike<{ error: { message: string; code?: string } | null }>) => {
      const { error: err } = await fn()
      if (err) {
        setError(err.message)
        return err.message
      }
      await load()
      return null
    },
    [load]
  )

  const addProduct = useCallback(
    (productId: string) =>
      mutate(() => supabase.from('inventory').insert({ user_id: userId as string, product_id: productId })),
    [mutate, userId]
  )

  /** Create an unconfirmed catalog product (or reuse an identical one), then add it. */
  const createAndAdd = useCallback(
    async (np: NewProduct) => {
      const { data, error: err } = await supabase
        .from('products')
        .insert({ ...np, confirmed: false })
        .select()
        .single()

      if (err && err.code !== UNIQUE_VIOLATION) {
        setError(err.message)
        return err.message
      }

      let productId = (data as Product | null)?.id
      if (!productId) {
        // Same brand/name/abv already exists: reuse it
        const existing = catalog.find(
          (p) => p.brand === np.brand && p.name === np.name && (p.abv ?? null) === (np.abv ?? null)
        )
        productId = existing?.id
      }
      if (!productId) return 'Could not find or create that product'
      return addProduct(productId)
    },
    [addProduct, catalog]
  )

  const remove = useCallback(
    (inventoryId: string) => mutate(() => supabase.from('inventory').delete().eq('id', inventoryId)),
    [mutate]
  )

  const setFill = useCallback(
    (inventoryId: string, fill_level: FillLevel) =>
      mutate(() => supabase.from('inventory').update({ fill_level }).eq('id', inventoryId)),
    [mutate]
  )

  /** Add every confirmed catalog product the user doesn't already own. */
  const importStarterBar = useCallback(() => {
    const owned = new Set(items.map((i) => i.product_id))
    const rows = catalog
      .filter((p) => p.confirmed && !owned.has(p.id))
      .map((p) => ({ user_id: userId as string, product_id: p.id }))
    if (rows.length === 0) return Promise.resolve(null)
    return mutate(() => supabase.from('inventory').insert(rows))
  }, [catalog, items, mutate, userId])

  /**
   * Add confirmed scan results in one go. Each entry is an existing product id or a new product
   * (created unconfirmed, or reused if an identical one already exists). Already-owned bottles are skipped.
   */
  const addScanned = useCallback(
    async (entries: ({ productId: string } | { newProduct: NewProduct })[]) => {
      const ids: string[] = []
      for (const entry of entries) {
        if ('productId' in entry) {
          ids.push(entry.productId)
          continue
        }
        const np = entry.newProduct
        const created = await supabase.from('products').insert({ ...np, confirmed: false }).select().single()
        if (!created.error) {
          ids.push((created.data as Product).id)
        } else if (created.error.code === UNIQUE_VIOLATION) {
          let q = supabase.from('products').select('id').eq('brand', np.brand).eq('name', np.name)
          q = np.abv == null ? q.is('abv', null) : q.eq('abv', np.abv)
          const existing = await q.maybeSingle()
          if (existing.data) ids.push((existing.data as { id: string }).id)
          else return setError(created.error.message), created.error.message
        } else {
          setError(created.error.message)
          return created.error.message
        }
      }

      const rows = [...new Set(ids)].map((product_id) => ({ user_id: userId as string, product_id }))
      if (rows.length === 0) return null
      return mutate(() =>
        supabase.from('inventory').upsert(rows, { onConflict: 'user_id,product_id', ignoreDuplicates: true })
      )
    },
    [mutate, userId]
  )

  return { items, catalog, loading, error, addProduct, createAndAdd, remove, setFill, importStarterBar, addScanned }
}
