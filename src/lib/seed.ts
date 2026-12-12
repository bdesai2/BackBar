import { supabase } from './supabase'

export async function seedUserInventory(userId: string) {
  // Map bottle names from inventory.md to product names
  const bottleMapping: Record<string, { brand: string; name: string }> = {
    // Spirits
    'Goodnight Loving (1.75 L)': { brand: 'Goodnight Loving', name: 'Goodnight Loving' },
    'Empress 1908 Indigo Gin': { brand: 'Empress', name: '1908 Indigo Gin' },
    'Havana Club Añejo 7': { brand: 'Havana Club', name: 'Añejo 7' },
    'Monkey Shoulder': { brand: 'Monkey Shoulder', name: 'Monkey Shoulder' },
    'The Glenlivet Triple Cask Matured': { brand: 'The Glenlivet', name: 'Triple Cask Matured' },
    'Suntory Toki Black (smoky)': { brand: 'Suntory', name: 'Toki Black' },
    'Ole Smoky Peanut Butter (30%)': { brand: 'Ole Smoky', name: 'Peanut Butter' },
    'Stoli Salted Karamel': { brand: 'Stoli', name: 'Salted Karamel' },
    'Mango Shotta (mango-jalapeño, 26%)': { brand: 'Mango Shotta', name: 'Mango Shotta' },
    'Absente Absinthe Refined (55%)': { brand: 'Absente', name: 'Absinthe Refined' },
    // Liqueurs
    'Gallo Extra Dry': { brand: 'Gallo', name: 'Extra Dry Vermouth' },
    "Evangeline's Praline": { brand: 'Evangeline', name: 'Praline' },
    'Malibu Original': { brand: 'Malibu', name: 'Original Coconut Rum' },
    'Curaçao Blue (Leñez)': { brand: 'Leñez', name: 'Curaçao Blue' },
    'Limoncello: small gift bottle (brand unknown)': { brand: 'Unknown', name: 'Limoncello' },
    'Limoncello: Villa Cardea': { brand: 'Villa Cardea', name: 'Limoncello' },
    'Mr. Stacks (15%)': { brand: 'Mr. Stacks', name: 'Amaretto' },
    'Sour apple schnapps: Mr. Stacks': { brand: 'Mr. Stacks', name: 'Sour Apple Schnapps' },
    'Pineapple liqueur: Drillaud': { brand: 'Drillaud', name: 'Pineapple Liqueur' },
    'Paan liqueur: Jaan (25%, Canada)': { brand: 'Jaan', name: 'Paan Liqueur' },
    'Pastis: Henri Bardouin Grand Cru': { brand: 'Henri Bardouin', name: 'Grand Cru Pastis' },
    // Bitters
    'Angostura Aromatic (multiple bottles)': { brand: 'Angostura', name: 'Aromatic Bitters' },
    'Angostura Orange': { brand: 'Angostura', name: 'Orange Bitters' },
    'Fee Brothers Lemon': { brand: 'Fee Brothers', name: 'Lemon Bitters' },
    'Wild Life Distillery Alberta Botanical': { brand: 'Wild Life Distillery', name: 'Alberta Botanical Bitters' },
    // Syrups
    "Grenadine: Rose's": { brand: 'Rose\'s', name: 'Grenadine' },
    "Agave nectar: Spec's Light Organic": { brand: 'Spec\'s', name: 'Light Organic Agave Nectar' },
    // Wine
    'Red: Tuesday Night Red (Chile)': { brand: 'Tuesday Night', name: 'Red' },
  }

  // Get product IDs to link to
  const { data: products, error: productError } = await supabase
    .from('products')
    .select('id, brand, name')

  if (productError) {
    throw new Error(`Failed to fetch products: ${productError.message}`)
  }

  if (!products) {
    throw new Error('No products found')
  }

  // Match bottles to products and create inventory
  const inventoryToInsert = Object.entries(bottleMapping).map(([displayName, mapping]) => {
    const product = products.find(
      (p) => p.brand.toLowerCase() === mapping.brand.toLowerCase() &&
             p.name.toLowerCase() === mapping.name.toLowerCase()
    )

    if (!product) {
      console.warn(`No product found for: ${displayName}`)
      return null
    }

    return {
      user_id: userId,
      product_id: product.id,
      fill_level: 'full',
      added_at: new Date().toISOString(),
    }
  }).filter((item) => item !== null)

  if (inventoryToInsert.length === 0) {
    throw new Error('No inventory items could be matched to products')
  }

  const { error: inventoryError } = await supabase
    .from('inventory')
    .insert(inventoryToInsert)

  if (inventoryError) {
    throw new Error(`Failed to seed inventory: ${inventoryError.message}`)
  }

  return { inventoryCount: inventoryToInsert.length }
}

export async function createUserPrefs(userId: string) {
  const { error } = await supabase
    .from('user_prefs')
    .insert({
      user_id: userId,
      no_egg: true,
      no_dairy: true,
      units: 'oz',
    })

  if (error && !error.message.includes('duplicate')) {
    throw new Error(`Failed to create user preferences: ${error.message}`)
  }

  return { created: true }
}
