import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeftRight,
  CheckCircle2,
  Heart,
  Lock,
  MessageSquare,
  RotateCcw,
  Shield,
  ShoppingCart,
  Star,
  Truck,
  Zap,
} from 'lucide-react'
import { CATEGORIES } from '../data/seedData'
import { useStore } from '../context/StoreContext'
import { ProductCard } from '../components/ProductCard'
import {
  formatDateShort,
  formatUSD,
  getDiscountPercent,
  getEstimatedDeliveryDate,
} from '../utils/format'

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const {
    products,
    reviews,
    questions,
    user,
    isAdmin,
    wishlist,
    compareIds,
    addToCart,
    toggleWishlist,
    toggleCompare,
    recordProductView,
    submitReview,
    submitQuestion,
    answerQuestion,
  } = useStore()

  const product = products.find((p) => p.id === id)

  const [activeImage, setActiveImage] = useState<string>('')
  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(undefined)
  const [quantity, setQuantity] = useState<number>(1)
  const [protectionPlan, setProtectionPlan] = useState<boolean>(false)
  const [activeTab, setActiveTab] = useState<'specs' | 'reviews' | 'qa'>('specs')

  // Review form
  const [revRating, setRevRating] = useState(5)
  const [revTitle, setRevTitle] = useState('')
  const [revBody, setRevBody] = useState('')
  const [revSubmitting, setRevSubmitting] = useState(false)

  // Q&A form
  const [qaInput, setQaInput] = useState('')
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({})

  useEffect(() => {
    if (product) {
      setActiveImage(product.image)
      setSelectedVariantId(product.variants[0]?.id)
      setQuantity(1)
      setProtectionPlan(false)
      recordProductView(product.id)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [product?.id])

  const productReviews = useMemo(
    () => reviews.filter((r) => r.productId === product?.id),
    [reviews, product?.id],
  )

  const productQuestions = useMemo(
    () => questions.filter((q) => q.productId === product?.id),
    [questions, product?.id],
  )

  const relatedProducts = useMemo(() => {
    if (!product) return []
    return products
      .filter((p) => p.id !== product.id && (p.category === product.category || p.brand === product.brand))
      .slice(0, 4)
  }, [products, product])

  if (!product) {
    return (
      <div className="container" style={{ marginTop: 40 }}>
        <div className="panel-card" style={{ textAlign: 'center', padding: 48 }}>
          <h1 style={{ fontSize: 24, marginBottom: 10 }}>Product Not Found</h1>
          <p style={{ color: 'var(--ink-muted)', marginBottom: 20 }}>
            This item may have been moved or removed from the VoltEdge catalog.
          </p>
          <Link to="/catalog" className="btn btn-primary">
            Browse Electronics Catalog
          </Link>
        </div>
      </div>
    )
  }

  const categoryMeta = CATEGORIES.find((c) => c.id === product.category)
  const selectedVariant = product.variants.find((v) => v.id === selectedVariantId) || product.variants[0]
  const effectivePrice = Math.max(1, product.price + (selectedVariant?.priceDelta ?? 0))
  const effectiveOriginal = product.originalPrice
    ? product.originalPrice + (selectedVariant?.priceDelta ?? 0)
    : undefined
  const discount = getDiscountPercent(effectivePrice, effectiveOriginal)
  const protectionCost = Math.round(effectivePrice * 0.08)
  const effectiveSku = selectedVariant ? `${product.sku}-${selectedVariant.skuSuffix}` : product.sku
  const gallery = product.gallery.length > 0 ? product.gallery : [product.image]

  const isWishlisted = wishlist.includes(product.id)
  const isCompared = compareIds.includes(product.id)

  const handleBuyNow = () => {
    addToCart(product.id, { variantId: selectedVariant?.id, quantity, protectionPlan })
    navigate('/checkout')
  }

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!revTitle.trim() || !revBody.trim()) return
    setRevSubmitting(true)
    try {
      await submitReview({
        productId: product.id,
        rating: revRating,
        title: revTitle,
        body: revBody,
      })
      setRevTitle('')
      setRevBody('')
      setRevRating(5)
    } finally {
      setRevSubmitting(false)
    }
  }

  const handleQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!qaInput.trim()) return
    await submitQuestion(product.id, qaInput)
    setQaInput('')
  }

  return (
    <div className="container">
      {/* Breadcrumbs */}
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to={`/catalog?category=${product.category}`}>
          {categoryMeta?.name || product.category}
        </Link>
        <span>/</span>
        <span style={{ color: 'var(--ink-primary)', fontWeight: 600 }}>{product.brand}</span>
      </nav>

      {/* Main 3-Column PDP Grid */}
      <div className="pdp-grid">
        {/* Left: Image Gallery */}
        <div className="pdp-gallery">
          <div className="pdp-main-img-wrap">
            <img src={activeImage || product.image} alt={product.name} />
          </div>
          {gallery.length > 1 && (
            <div className="pdp-thumbs">
              {gallery.map((src, i) => (
                <button
                  key={`${src}-${i}`}
                  type="button"
                  className={`pdp-thumb ${activeImage === src ? 'active' : ''}`}
                  onClick={() => setActiveImage(src)}
                >
                  <img src={src} alt={`${product.name} view ${i + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Center: Details & Variant Configuration */}
        <div className="pdp-info">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <span className="product-brand" style={{ marginBottom: 0 }}>
              Visit the {product.brand} Store
            </span>
            <span className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              SKU: {effectiveSku}
            </span>
          </div>

          <h1 className="pdp-title">{product.name}</h1>

          <div className="rating-row" style={{ paddingBottom: 14, borderBottom: '1px solid var(--border-subtle)' }}>
            <span className="stars-inline">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star key={i} size={15} fill={i <= Math.round(product.rating) ? 'currentColor' : 'none'} />
              ))}
            </span>
            <span className="rating-num">{product.rating.toFixed(1)}</span>
            <button
              type="button"
              onClick={() => setActiveTab('reviews')}
              style={{ border: 'none', background: 'none', color: 'var(--electric-600)', fontSize: 13, fontWeight: 600 }}
            >
              {product.reviewCount} ratings · {productQuestions.length} answered questions
            </button>
          </div>

          <div style={{ padding: '16px 0', borderBottom: '1px solid var(--border-subtle)' }}>
            <div className="price-block" style={{ marginBottom: 4 }}>
              {discount > 0 && (
                <span style={{ fontSize: 20, fontWeight: 700, color: '#dc2626' }}>-{discount}%</span>
              )}
              <span className="price-current" style={{ fontSize: 28 }}>
                {formatUSD(effectivePrice)}
              </span>
            </div>
            {effectiveOriginal && effectiveOriginal > effectivePrice && (
              <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                List Price: <span className="mono" style={{ textDecoration: 'line-through' }}>{formatUSD(effectiveOriginal)}</span>
                {' · '}
                <strong style={{ color: '#059669' }}>
                  You save {formatUSD(effectiveOriginal - effectivePrice)}
                </strong>
              </p>
            )}
          </div>

          {/* Variants */}
          {product.variants.length > 0 && (
            <div style={{ padding: '16px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                Configuration: <strong style={{ color: 'var(--ink-primary)' }}>{selectedVariant?.label}</strong>
              </div>
              <div className="pdp-variants">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className={`variant-btn ${selectedVariant?.id === v.id ? 'active' : ''}`}
                    onClick={() => setSelectedVariantId(v.id)}
                  >
                    {v.colorHex && (
                      <span className="color-swatch" style={{ backgroundColor: v.colorHex }} />
                    )}
                    <span>{v.label}</span>
                    {v.priceDelta !== 0 && (
                      <span className="mono" style={{ fontSize: 11.5, opacity: 0.8 }}>
                        ({v.priceDelta > 0 ? `+${formatUSD(v.priceDelta)}` : formatUSD(v.priceDelta)})
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Description & Highlights */}
          <div style={{ paddingTop: 16 }}>
            <p style={{ color: 'var(--ink-secondary)', marginBottom: 14, lineHeight: 1.6 }}>
              {product.shortDescription}
            </p>
            <h3 style={{ fontSize: 15, marginBottom: 6 }}>About this hardware</h3>
            <ul className="highlights-list">
              {product.highlights.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right: Amazon-Style Buy Box */}
        <aside className="pdp-buybox" aria-label="Purchase Options">
          <div className="mono" style={{ fontSize: 26, fontWeight: 700, marginBottom: 8 }}>
            {formatUSD(effectivePrice)}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--electric-600)', fontWeight: 700 }}>
              <Zap size={15} fill="currentColor" /> VoltFast FREE 2-Day Delivery
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--ink-secondary)' }}>
              <Truck size={15} /> Fastest delivery: <strong>{getEstimatedDeliveryDate('nextday')}</strong>
            </div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>
              {product.stock === 0 ? (
                <span className="stock-out">Currently Out of Stock</span>
              ) : product.stock <= 8 ? (
                <span className="stock-low">Only {product.stock} left in stock — order soon</span>
              ) : (
                <span className="stock-ok">In Stock ({product.stock} ready to ship)</span>
              )}
            </div>
          </div>

          {/* Protection Plan */}
          <label className="protection-box">
            <input
              type="checkbox"
              checked={protectionPlan}
              onChange={(e) => setProtectionPlan(e.target.checked)}
              style={{ marginTop: 3, accentColor: 'var(--electric-600)' }}
            />
            <div style={{ fontSize: 12.5 }}>
              <strong>Add 2-Year VoltCare Accidental Protection</strong>
              <div style={{ color: 'var(--ink-muted)' }}>
                Covers drops, spills & power surges for{' '}
                <span className="mono" style={{ fontWeight: 700, color: 'var(--ink-primary)' }}>
                  +{formatUSD(protectionCost)}
                </span>
              </div>
            </div>
          </label>

          {/* Quantity */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <label htmlFor="pdp-qty" style={{ fontSize: 13.5, fontWeight: 600 }}>
              Quantity
            </label>
            <div className="qty-stepper">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
              >
                -
              </button>
              <span id="pdp-qty">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              type="button"
              id="pdp-add-to-cart"
              className="btn btn-amber btn-full btn-lg"
              disabled={product.stock === 0}
              onClick={() =>
                addToCart(product.id, {
                  variantId: selectedVariant?.id,
                  quantity,
                  protectionPlan,
                })
              }
            >
              <ShoppingCart size={18} /> Add to Cart
            </button>

            <button
              type="button"
              id="pdp-buy-now"
              className="btn btn-primary btn-full btn-lg"
              disabled={product.stock === 0}
              onClick={handleBuyNow}
            >
              Buy Now
            </button>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
              <button
                type="button"
                className={`btn btn-sm ${isWishlisted ? 'btn-navy' : 'btn-secondary'}`}
                onClick={() => toggleWishlist(product.id)}
              >
                <Heart size={14} fill={isWishlisted ? 'currentColor' : 'none'} />
                {isWishlisted ? 'Wishlisted' : 'Wishlist'}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${isCompared ? 'btn-navy' : 'btn-secondary'}`}
                onClick={() => toggleCompare(product.id)}
              >
                <ArrowLeftRight size={14} />
                {isCompared ? 'Comparing' : 'Compare'}
              </button>
            </div>
          </div>

          <div
            style={{
              marginTop: 16,
              paddingTop: 14,
              borderTop: '1px solid var(--border-subtle)',
              fontSize: 12.5,
              color: 'var(--ink-muted)',
              display: 'flex',
              flexDirection: 'column',
              gap: 7,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Lock size={14} /> Secure encrypted checkout
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Shield size={14} /> {product.warranty}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <RotateCcw size={14} /> Eligible for 30-day free return
            </div>
          </div>
        </aside>
      </div>

      {/* Tabbed Technical Specs, Reviews & Q&A */}
      <section className="pdp-tabs-section">
        <div className="tab-bar" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'specs'}
            className={`tab-btn ${activeTab === 'specs' ? 'active' : ''}`}
            onClick={() => setActiveTab('specs')}
          >
            Technical Specifications
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'reviews'}
            className={`tab-btn ${activeTab === 'reviews' ? 'active' : ''}`}
            onClick={() => setActiveTab('reviews')}
          >
            Customer Reviews ({productReviews.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'qa'}
            className={`tab-btn ${activeTab === 'qa' ? 'active' : ''}`}
            onClick={() => setActiveTab('qa')}
          >
            Questions & Answers ({productQuestions.length})
          </button>
        </div>

        <div className="tab-panel">
          {activeTab === 'specs' && (
            <table className="specs-table">
              <tbody>
                <tr>
                  <th>Brand</th>
                  <td>{product.brand}</td>
                </tr>
                <tr>
                  <th>Model SKU</th>
                  <td className="mono">{effectiveSku}</td>
                </tr>
                {Object.entries(product.specs).map(([k, v]) => (
                  <tr key={k}>
                    <th>{k}</th>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'reviews' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.4fr)', gap: 28 }}>
              {/* Write a Review */}
              <div style={{ background: 'var(--surface-subtle)', padding: 20, borderRadius: 'var(--radius-md)', height: 'fit-content' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                  <span className="mono" style={{ fontSize: 34, fontWeight: 800 }}>
                    {product.rating.toFixed(1)}
                  </span>
                  <div>
                    <div className="stars-inline">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star key={i} size={16} fill={i <= Math.round(product.rating) ? 'currentColor' : 'none'} />
                      ))}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                      Based on {product.reviewCount} global ratings
                    </div>
                  </div>
                </div>

                <h4 style={{ fontSize: 15, marginBottom: 10 }}>Write a Customer Review</h4>
                {!user ? (
                  <p style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
                    <Link to="/auth" style={{ color: 'var(--electric-600)', fontWeight: 600 }}>
                      Sign in
                    </Link>{' '}
                    to publish your review for this product.
                  </p>
                ) : (
                  <form onSubmit={handleReviewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>Your Rating</div>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRevRating(star)}
                            style={{ background: 'none', border: 'none', padding: 2, color: '#FF9900' }}
                            aria-label={`${star} stars`}
                          >
                            <Star size={22} fill={star <= revRating ? 'currentColor' : 'none'} />
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="field">
                      <label htmlFor="rev-title">Headline</label>
                      <input
                        id="rev-title"
                        className="input"
                        required
                        placeholder="Summarize your experience"
                        value={revTitle}
                        onChange={(e) => setRevTitle(e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="rev-body">Review Details</label>
                      <textarea
                        id="rev-body"
                        className="textarea"
                        required
                        placeholder="How is the build quality, speed, battery, or display?"
                        value={revBody}
                        onChange={(e) => setRevBody(e.target.value)}
                      />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={revSubmitting}>
                      Publish Review
                    </button>
                  </form>
                )}
              </div>

              {/* Reviews Feed */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {productReviews.length === 0 ? (
                  <p style={{ color: 'var(--ink-muted)' }}>
                    No written reviews yet for this model. Be the first to share your thoughts!
                  </p>
                ) : (
                  productReviews.map((rev) => (
                    <article
                      key={rev.id}
                      style={{
                        paddingBottom: 16,
                        borderBottom: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <strong>{rev.userName}</strong>
                          {rev.verifiedPurchase && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                fontSize: 11.5,
                                fontWeight: 700,
                                color: '#059669',
                              }}
                            >
                              <CheckCircle2 size={13} /> Verified Purchase
                            </span>
                          )}
                        </div>
                        <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                          {formatDateShort(rev.createdAt)}
                        </span>
                      </div>
                      <div className="stars-inline" style={{ marginBottom: 6 }}>
                        {[1, 2, 3, 4, 5].map((i) => (
                          <Star key={i} size={13} fill={i <= rev.rating ? 'currentColor' : 'none'} />
                        ))}
                      </div>
                      <h4 style={{ fontSize: 14.5, marginBottom: 4 }}>{rev.title}</h4>
                      <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
                        {rev.body}
                      </p>
                    </article>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'qa' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <form onSubmit={handleQuestionSubmit} style={{ display: 'flex', gap: 10 }}>
                <input
                  className="input"
                  placeholder="Have a technical question about compatibility, ports, or warranty? Ask here..."
                  value={qaInput}
                  onChange={(e) => setQaInput(e.target.value)}
                />
                <button type="submit" className="btn btn-primary">
                  <MessageSquare size={15} /> Ask Question
                </button>
              </form>

              {productQuestions.length === 0 ? (
                <p style={{ color: 'var(--ink-muted)' }}>No questions asked yet for this product.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {productQuestions.map((q) => (
                    <div
                      key={q.id}
                      style={{
                        padding: 16,
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--surface-subtle)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ fontWeight: 700, marginBottom: 6 }}>
                        Q: {q.question}{' '}
                        <span style={{ fontWeight: 400, fontSize: 12, color: 'var(--ink-muted)' }}>
                          — asked by {q.userName} on {formatDateShort(q.createdAt)}
                        </span>
                      </div>
                      {q.answer ? (
                        <div style={{ fontSize: 13.5, color: 'var(--ink-secondary)' }}>
                          <strong style={{ color: 'var(--electric-600)' }}>A:</strong> {q.answer}{' '}
                          <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                            ({q.answeredBy})
                          </span>
                        </div>
                      ) : isAdmin ? (
                        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                          <input
                            className="input"
                            placeholder="Write official specialist answer..."
                            value={answerDrafts[q.id] || ''}
                            onChange={(e) =>
                              setAnswerDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                            }
                          />
                          <button
                            type="button"
                            className="btn btn-navy btn-sm"
                            onClick={() => {
                              if (!answerDrafts[q.id]?.trim()) return
                              answerQuestion(q.id, answerDrafts[q.id])
                              setAnswerDrafts((prev) => ({ ...prev, [q.id]: '' }))
                            }}
                          >
                            Post Answer
                          </button>
                        </div>
                      ) : (
                        <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                          Awaiting answer from a VoltEdge Tech Specialist.
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="section-block">
          <div className="section-header">
            <h2 className="section-title">Customers Also Viewed</h2>
          </div>
          <div className="product-grid">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
