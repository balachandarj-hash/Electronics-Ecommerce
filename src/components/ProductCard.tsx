import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeftRight, Heart, ShoppingCart, Star, Zap } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import type { Product } from '../types/store'
import { formatUSD, getDiscountPercent } from '../utils/format'

interface ProductCardProps {
  product: Product
  showDealBar?: boolean
}

function getBadgeClass(badge?: Product['badge']): string {
  switch (badge) {
    case 'VoltEdge Choice':
      return 'badge-tag badge-choice'
    case 'Lightning Deal':
      return 'badge-tag badge-deal'
    case 'Best Seller':
      return 'badge-tag badge-bestseller'
    case 'New Arrival':
      return 'badge-tag badge-new'
    case 'Top Rated':
      return 'badge-tag badge-top'
    default:
      return 'badge-tag badge-choice'
  }
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, showDealBar = false }) => {
  const { addToCart, wishlist, toggleWishlist, compareIds, toggleCompare } = useStore()
  const isWishlisted = wishlist.includes(product.id)
  const isCompared = compareIds.includes(product.id)
  const discount = getDiscountPercent(product.price, product.originalPrice)

  return (
    <article className="product-card" data-product-id={product.id}>
      <div className="product-badge-stack">
        {product.badge && <span className={getBadgeClass(product.badge)}>{product.badge}</span>}
        {discount >= 10 && <span className="badge-tag badge-deal">-{discount}% OFF</span>}
      </div>

      <div className="product-quick-actions">
        <button
          type="button"
          className={`icon-btn ${isWishlisted ? 'active' : ''}`}
          title={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
          aria-label="Toggle Wishlist"
          onClick={() => toggleWishlist(product.id)}
        >
          <Heart size={16} fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>
        <button
          type="button"
          className={`icon-btn ${isCompared ? 'active' : ''}`}
          title={isCompared ? 'Remove from Compare' : 'Compare Specs'}
          aria-label="Compare Product"
          onClick={() => toggleCompare(product.id)}
        >
          <ArrowLeftRight size={15} />
        </button>
      </div>

      <Link to={`/product/${product.id}`} className="product-media">
        <img src={product.image} alt={product.name} loading="lazy" />
      </Link>

      <div className="product-body">
        <span className="product-brand">{product.brand}</span>
        <Link to={`/product/${product.id}`} className="product-title">
          {product.name}
        </Link>

        <div className="rating-row">
          <span className="stars-inline" aria-label={`Rated ${product.rating} out of 5`}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Star
                key={i}
                size={13}
                fill={i <= Math.round(product.rating) ? 'currentColor' : 'none'}
              />
            ))}
          </span>
          <span className="rating-num">{product.rating.toFixed(1)}</span>
          <span className="rating-count">({product.reviewCount})</span>
        </div>

        <div className="price-block">
          <span className="price-current">{formatUSD(product.price)}</span>
          {product.originalPrice && product.originalPrice > product.price && (
            <>
              <span className="price-original">{formatUSD(product.originalPrice)}</span>
              <span className="price-off">Save {formatUSD(product.originalPrice - product.price)}</span>
            </>
          )}
        </div>

        <div className="voltfast-row">
          {product.voltFast ? (
            <span className="voltfast-badge">
              <Zap size={13} fill="currentColor" /> VoltFast Free 2-Day
            </span>
          ) : (
            <span>Free Standard Shipping</span>
          )}
          {product.stock === 0 ? (
            <span className="stock-out">Out of Stock</span>
          ) : product.stock <= 8 ? (
            <span className="stock-low">Only {product.stock} left</span>
          ) : (
            <span className="stock-ok">In Stock</span>
          )}
        </div>

        {showDealBar && product.dealClaimedPercent !== undefined && (
          <div className="deal-progress">
            <div className="deal-progress-bar">
              <div
                className="deal-progress-fill"
                style={{ width: `${Math.min(100, product.dealClaimedPercent)}%` }}
              />
            </div>
            <span className="deal-progress-label">{product.dealClaimedPercent}% claimed</span>
          </div>
        )}

        <div className="product-card-footer">
          <button
            type="button"
            className="btn btn-amber btn-sm btn-full"
            disabled={product.stock === 0}
            onClick={() => addToCart(product.id)}
          >
            <ShoppingCart size={15} />
            {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  )
}
