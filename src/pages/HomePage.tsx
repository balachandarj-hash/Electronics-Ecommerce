import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Headphones,
  RotateCcw,
  ShieldCheck,
  Truck,
} from 'lucide-react'
import { CATEGORIES, HERO_SLIDES } from '../data/seedData'
import { useStore } from '../context/StoreContext'
import { ProductCard } from '../components/ProductCard'

export const HomePage: React.FC = () => {
  const { products, recentlyViewed } = useStore()
  const [slideIdx, setSlideIdx] = useState(0)
  const [countdown, setCountdown] = useState('11:42:18')

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)
    }, 6500)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const end = new Date()
    end.setHours(23, 59, 59, 999)
    const tick = () => {
      const diff = Math.max(0, end.getTime() - Date.now())
      const h = Math.floor(diff / 3600000)
      const m = Math.floor((diff % 3600000) / 60000)
      const s = Math.floor((diff % 60000) / 1000)
      setCountdown(
        `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`,
      )
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  const currentSlide = HERO_SLIDES[slideIdx]

  const lightningDeals = useMemo(
    () => products.filter((p) => p.isDeal).slice(0, 4),
    [products],
  )

  const featuredProducts = useMemo(
    () => products.filter((p) => p.featured).slice(0, 8),
    [products],
  )

  const recentProducts = useMemo(
    () =>
      recentlyViewed
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .slice(0, 4),
    [recentlyViewed, products],
  )

  return (
    <div>
      {/* Hero Carousel */}
      <section className="hero-section" aria-label="Featured Campaigns">
        <div className="hero-slide">
          <img
            src={currentSlide.image}
            alt={currentSlide.title}
            className="hero-bg-image"
          />
          <div className="hero-scrim" />
          <div className="container">
            <div className="hero-content">
              <div className="hero-eyebrow">{currentSlide.eyebrow}</div>
              <h1 className="hero-title">{currentSlide.title}</h1>
              <p className="hero-subtitle">{currentSlide.subtitle}</p>
              <div className="hero-price-row">
                <span className="hero-price">{currentSlide.priceTag}</span>
                <span className="hero-savings">{currentSlide.savingsTag}</span>
              </div>
              <div className="hero-ctas">
                <Link to={currentSlide.ctaPrimaryLink} className="btn btn-amber btn-lg">
                  {currentSlide.ctaPrimary}
                </Link>
                <Link to={currentSlide.ctaSecondaryLink} className="btn hero-btn-outline btn-lg">
                  {currentSlide.ctaSecondary}
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="hero-controls">
          <div className="container hero-controls-inner">
            <div className="hero-dots">
              {HERO_SLIDES.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  className={`hero-dot ${idx === slideIdx ? 'active' : ''}`}
                  aria-label={`Slide ${idx + 1}`}
                  onClick={() => setSlideIdx(idx)}
                />
              ))}
            </div>
            <div className="hero-arrows">
              <button
                type="button"
                className="hero-arrow"
                aria-label="Previous Slide"
                onClick={() =>
                  setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
                }
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                className="hero-arrow"
                aria-label="Next Slide"
                onClick={() => setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="container">
        {/* Shop by Department */}
        <section className="section-block">
          <div className="section-header">
            <div>
              <h2 className="section-title">Shop by Electronics Department</h2>
              <p className="section-subtitle">
                Precision-curated hardware across computing, audio, displays, and smart home
              </p>
            </div>
            <Link to="/catalog" className="section-link">
              View all {products.length} products <ChevronRight size={15} />
            </Link>
          </div>

          <div className="category-grid">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                to={`/catalog?category=${cat.id}`}
                className="category-card"
              >
                <img src={cat.image} alt={cat.name} className="category-thumb" loading="lazy" />
                <div className="category-info">
                  <h3>{cat.name}</h3>
                  <p>{cat.tagline}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Today's Lightning Deals */}
        {lightningDeals.length > 0 && (
          <section className="section-block">
            <div className="deals-panel">
              <div className="section-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <div>
                    <h2 className="section-title">Today's Lightning Deals</h2>
                    <p className="section-subtitle">
                      Limited-inventory flash discounts — use code <strong className="mono">VOLT10</strong> at checkout for extra savings
                    </p>
                  </div>
                  <div className="deal-countdown" aria-label="Deal countdown timer">
                    <Clock size={14} color="#FF9900" />
                    Ends in <span>{countdown}</span>
                  </div>
                </div>
                <Link to="/catalog?deals=true" className="section-link">
                  See all deals <ChevronRight size={15} />
                </Link>
              </div>

              <div className="product-grid">
                {lightningDeals.map((prod) => (
                  <ProductCard key={prod.id} product={prod} showDealBar />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Featured Best Sellers */}
        <section className="section-block">
          <div className="section-header">
            <div>
              <h2 className="section-title">Top-Rated Electronics & Best Sellers</h2>
              <p className="section-subtitle">
                Verified customer favorites with VoltFast free 2-day delivery
              </p>
            </div>
            <Link to="/catalog?sort=rating" className="section-link">
              Browse top rated <ChevronRight size={15} />
            </Link>
          </div>

          <div className="product-grid">
            {featuredProducts.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        </section>

        {/* Recently Viewed */}
        {recentProducts.length > 0 && (
          <section className="section-block">
            <div className="section-header">
              <div>
                <h2 className="section-title">Recently Viewed</h2>
                <p className="section-subtitle">Pick up right where you left off</p>
              </div>
            </div>
            <div className="product-grid">
              {recentProducts.map((prod) => (
                <ProductCard key={prod.id} product={prod} />
              ))}
            </div>
          </section>
        )}

        {/* Trust Strip */}
        <section className="trust-strip" aria-label="VoltEdge Guarantees">
          <div className="trust-item">
            <div className="trust-icon">
              <Truck size={20} />
            </div>
            <div>
              <h4>VoltFast Free 2-Day Delivery</h4>
              <p>Complimentary 2-day air shipping on orders $99+ across the US.</p>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-icon">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h4>2-Year VoltCare Hardware Warranty</h4>
              <p>Certified genuine electronics direct from authorized manufacturers.</p>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-icon">
              <RotateCcw size={20} />
            </div>
            <div>
              <h4>30-Day Hassle-Free Returns</h4>
              <p>Instant prepaid return labels directly from your Orders page.</p>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-icon">
              <Headphones size={20} />
            </div>
            <div>
              <h4>24/7 Hardware Specialists</h4>
              <p>Real engineers ready to help with specs, compatibility, and setup.</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
