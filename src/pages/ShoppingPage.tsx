import { Header } from '../components/Header'

export function ShoppingPage() {
  return (
    <>
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-2">🛒 Shopping list</h1>
        <p className="text-gray-400">Bottles ranked by how many more drinks they unlock. Coming soon.</p>
      </div>
    </>
  )
}
