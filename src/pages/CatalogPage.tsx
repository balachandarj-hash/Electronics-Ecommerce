import React, { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowLeftRight,
  LayoutGrid,
  List,
  ShoppingCart,
  SlidersHorizontal,
  Star,
  X,
  Zap,
} from 'lucide-react'
import { CATEGORIES } from '../data/seedData'
import { useStore } from '../context/StoreContext'
import { ProductCard } from '../components/ProductCard'
import { formatUSD, getDiscountPercent } from '../utils/format'

type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'discount'

export const CatalogPage: React.FC = () => {
  const { products, addToCart, toggleCompare, compareIds } = useStore()
  const [searchParams, setSearchParams] = useSearchParams()

  const queryText = searchParams.get('q') || ''
  const selectedCategory = searchParams.get('category') || 'all'
  const dealsOnlyParam = searchParams.get('deals') === 'true'
  const initialSort = (searchParams.get('sort') as SortKey) || 'featured'

  const [selectedBrands, setSelectedBrands] = useState<string[]>([])
  const [maxPrice, setMaxPrice] = useState<number>(3000)
  const [minRating, setMinRating] = useState<number>(0)
  const [inStockOnly, setInStockOnly] = useState<boolean>(false)
  const [dealsOnly, setDealsOnly] = useState<boolean>(dealsOnlyParam)
  const [sortBy, setSortBy] = useState<SortKey>(initialSort)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  const allBrands = useMemo(
    () => Array.from(new Set(products.map((p) => p.brand))).sort(),
    [products],
  )

  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand],
    )
  }

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams)
    if (!value || value === 'all') next.delete(key)
    else next.set(key, value)
    setSearchParams(next)
  }

  const clearAllFilters = () => {
    setSelectedBrands([])
    setMaxPrice(3000)
    setMinRating(0)
    setInStockOnly(false)
    setDealsOnly(false)
    setSearchParams(new URLSearchParams())
  }

  const filteredProducts = useMemo(() => {
    const q = queryText.trim().toLowerCase()
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false
      if (q) {
        const hay = `${p.name} ${p.brand} ${p.sku} ${p.shortDescription} ${p.category}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      if (selectedBrands.length > 0 && !selectedBrands.includes(p.brand)) return false
      if (p.price > maxPrice) return false
      if (p.rating < minRating) return false
      if (inStockOnly && p.stock === 0) return false
      if ((dealsOnly || dealsOnlyParam) && !p.isDeal && !(p.originalPrice && p.originalPrice > p.price)) {
        return false
      }
      return true
    })

    const sorted = [...list]
    if (sortBy === 'price-asc') sorted.sort((a, b) => a.price - b.price)
    else if (sortBy === 'price-desc') sorted.sort((a, b) => b.price - a.price)
    else if (sortBy === 'rating') sorted.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount)
    else if (sortBy === 'discount') {
      sorted.sort(
        (a, b) =>
          getDiscountPercent(b.price, b.originalPrice) -
          getDiscountPercent(a.price, a.originalPrice),
      )
    } else {
      sorted.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || b.reviewCount - a.reviewCount)
    }
    return sorted
  }, [
    products,
    selectedCategory,
    queryText,
    selectedBrands,
    maxPrice,
    minRating,
    inStockOnly,
    dealsOnly,
    dealsOnlyParam,
    sortBy,
  ])

  const activeCategoryMeta = CATEGORIES.find((c) => c.id === selectedCategory)
  const hasFilters =
    selectedCategory !== 'all' ||
    Boolean(queryText) ||
    selectedBrands.length > 0 ||
    maxPrice < 3000 ||
    minRating > 0 ||
    inStockOnly ||
    dealsOnly ||
    dealsOnlyParam

  return (
    <div className="container">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>{activeCategoryMeta ? activeCategoryMeta.name : 'All Electronics'}</span>
        {queryText && (
          <>
            <span>/</span>
            <strong>Search: "{queryText}"</strong>
          </>
        )}
      </div>

      <div className="catalog-layout">
        {/* Left Faceted Sidebar */}
        <aside className="filter-sidebar" aria-label="Product Filters">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 7 }}>
              <SlidersHorizontal size={16} /> Filters
            </h3>
            {hasFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                style={{
                  border: 'none',
                  background: 'none',
                  color: 'var(--electric-600)',
                  fontSize: 12.5,
                  fontWeight: 600,
                }}
              >
                Reset all
              </button>
            )}
          </div>

          <div className="filter-group">
            <h4>Department</h4>
            <label className="filter-option">
              <input
                type="radio"
                name="category"
                checked={selectedCategory === 'all'}
                onChange={() => updateParam('category', 'all')}
              />
              All Electronics ({products.length})
            </label>
            {CATEGORIES.map((c) => (
              <label key={c.id} className="filter-option">
                <input
                  type="radio"
                  name="category"
                  checked={selectedCategory === c.id}
                  onChange={() => updateParam('category', c.id)}
                />
                {c.shortName} ({products.filter((p) => p.category === c.id).length})
              </label>
            ))}
          </div>

          <div className="filter-group">
            <h4>Max Price: <span className="mono">{formatUSD(maxPrice)}</span></h4>
            <input
              type="range"
              min={150}
              max={3000}
              step={50}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--electric-600)' }}
            />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {[250, 500, 1000, 2000, 3000].map((tier) => (
                <button
                  key={tier}
                  type="button"
                  className={`btn btn-sm ${maxPrice === tier ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ padding: '4px 8px', fontSize: 11.5 }}
                  onClick={() => setMaxPrice(tier)}
                >
                  {tier === 3000 ? 'Any' : `≤ $${tier}`}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <h4>Brand</h4>
            {allBrands.map((brand) => (
              <label key={brand} className="filter-option">
                <input
                  type="checkbox"
                  checked={selectedBrands.includes(brand)}
                  onChange={() => toggleBrand(brand)}
                />
                {brand}
              </label>
            ))}
          </div>

          <div className="filter-group">
            <h4>Customer Rating</h4>
            {[4.8, 4.5, 4.0, 0].map((r) => (
              <label key={r} className="filter-option">
                <input
                  type="radio"
                  name="minRating"
                  checked={minRating === r}
                  onChange={() => setMinRating(r)}
                />
                {r === 0 ? 'All ratings' : `${r.toFixed(1)}★ & Up`}
              </label>
            ))}
          </div>

          <div className="filter-group">
            <h4>Availability & Deals</h4>
            <label className="filter-option">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
              />
              In Stock Only
            </label>
            <label className="filter-option">
              <input
                type="checkbox"
                checked={dealsOnly || dealsOnlyParam}
                onChange={(e) => {
                  setDealsOnly(e.target.checked)
                  updateParam('deals', e.target.checked ? 'true' : null)
                }}
              />
              Today's Deals & On Sale
            </label>
          </div>
        </aside>

        {/* Main Product Results */}
        <div>
          <div className="catalog-toolbar">
            <div>
              <h1 style={{ fontSize: 20 }}>
                {dealsOnly || dealsOnlyParam
                  ? "Today's Electronics Deals"
                  : activeCategoryMeta
                    ? activeCategoryMeta.name
                    : queryText
                      ? `Search Results for "${queryText}"`
                      : 'All Electronics'}
              </h1>
              <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                Showing <strong>{filteredProducts.length}</strong> of {products.length} products
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <select
                aria-label="Sort products"
                className="select"
                style={{ width: 'auto', padding: '7px 12px', fontSize: 13 }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Avg. Customer Review</option>
                <option value="discount">Biggest Savings</option>
              </select>

              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  className={`icon-btn ${viewMode === 'grid' ? 'active' : ''}`}
                  aria-label="Grid view"
                  onClick={() => setViewMode('grid')}
                >
                  <LayoutGrid size={16} />
                </button>
                <button
                  type="button"
                  className={`icon-btn ${viewMode === 'list' ? 'active' : ''}`}
                  aria-label="List view"
                  onClick={() => setViewMode('list')}
                >
                  <List size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* Active Filter Chips */}
          {hasFilters && (
            <div className="active-chips">
              {selectedCategory !== 'all' && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => updateParam('category', 'all')}
                >
                  Dept: {activeCategoryMeta?.shortName} <X size={13} />
                </button>
              )}
              {queryText && (
                <button type="button" className="filter-chip" onClick={() => updateParam('q', null)}>
                  Query: "{queryText}" <X size={13} />
                </button>
              )}
              {selectedBrands.map((b) => (
                <button key={b} type="button" className="filter-chip" onClick={() => toggleBrand(b)}>
                  {b} <X size={13} />
                </button>
              ))}
              {maxPrice < 3000 && (
                <button type="button" className="filter-chip" onClick={() => setMaxPrice(3000)}>
                  Under {formatUSD(maxPrice)} <X size={13} />
                </button>
              )}
              {minRating > 0 && (
                <button type="button" className="filter-chip" onClick={() => setMinRating(0)}>
                  {minRating}★ & Up <X size={13} />
                </button>
              )}
            </div>
          )}

          {filteredProducts.length === 0 ? (
            <div className="panel-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
              <h3 style={{ fontSize: 18, marginBottom: 8 }}>No electronics match these filters</h3>
              <p style={{ color: 'var(--ink-muted)', marginBottom: 18 }}>
                Try widening your price ceiling, clearing brand filters, or browsing all departments.
              </p>
              <button type="button" className="btn btn-primary" onClick={clearAllFilters}>
                Clear All Filters
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="product-grid-3">
              {filteredProducts.map((prod) => (
                <ProductCard key={prod.id} product={prod} showDealBar={dealsOnly || dealsOnlyParam} />
              ))}
            </div>
          ) : (
            <div className="product-list">
              {filteredProducts.map((prod) => {
                const discount = getDiscountPercent(prod.price, prod.originalPrice)
                const isCompared = compareIds.includes(prod.id)
                return (
                  <div key={prod.id} className="product-list-card">
                    <Link to={`/product/${prod.id}`} className="product-media">
                      <img src={prod.image} alt={prod.name} />
                    </Link>
                    <div>
                      <span className="product-brand">{prod.brand}</span>
                      <Link
                        to={`/product/${prod.id}`}
                        style={{ display: 'block', fontSize: 17, fontWeight: 700, marginBottom: 6 }}
                      >
                        {prod.name}
                      </Link>
                      <div className="rating-row">
                        <span className="stars-inline">
                          {[1, 2, 3, 4, 5].map((i) => (
                            <Star
                              key={i}
                              size={13}
                              fill={i <= Math.round(prod.rating) ? 'currentColor' : 'none'}
                            />
                          ))}
                        </span>
                        <span className="rating-num">{prod.rating.toFixed(1)}</span>
                        <span className="rating-count">({prod.reviewCount} reviews)</span>
                      </div>
                      <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)', marginBottom: 10 }}>
                        {prod.shortDescription}
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: 12.5 }}>
                        <span className="voltfast-badge">
                          <Zap size={13} fill="currentColor" /> VoltFast Free 2-Day
                        </span>
                        <span style={{ color: 'var(--ink-muted)' }}>{prod.warranty}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div className="price-block" style={{ marginBottom: 0 }}>
                        <span className="price-current">{formatUSD(prod.price)}</span>
                        {prod.originalPrice && prod.originalPrice > prod.price && (
                          <span className="price-original">{formatUSD(prod.originalPrice)}</span>
                        )}
                      </div>
                      {discount > 0 && (
                        <span className="price-off">Save {discount}% today</span>
                      )}
                      <button
                        type="button"
                        className="btn btn-amber btn-full"
                        disabled={prod.stock === 0}
                        onClick={() => addToCart(prod.id)}
                      >
                        <ShoppingCart size={15} /> Add to Cart
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm btn-full ${isCompared ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => toggleCompare(prod.id)}
                      >
                        <ArrowLeftRight size={14} /> {isCompared ? 'Comparing' : 'Compare Specs'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
