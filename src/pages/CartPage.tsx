import React, { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Lock,
  Shield,
  ShoppingCart,
  Tag,
  Trash2,
  Zap,
} from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { formatUSD } from '../utils/format'

export const CartPage: React.FC = () => {
  const {
    cart,
    savedForLater,
    products,
    coupons,
    updateCartItem,
    removeFromCart,
    saveItemForLater,
    moveSavedToCart,
    removeSavedItem,
  } = useStore()
  const navigate = useNavigate()

  const [couponInput, setCouponInput] = useState('')
  const [appliedCode, setAppliedCode] = useState<string>('')
  const [couponMsg, setCouponMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const resolvedCart = useMemo(() => {
    return cart
      .map((item) => {
        const product = products.find((p) => p.id === item.productId)
        if (!product) return null
        const variant = item.variantId
          ? product.variants.find((v) => v.id === item.variantId)
          : product.variants[0]
        const unitPrice = Math.max(1, product.price + (variant?.priceDelta ?? 0))
        const protectionPrice = item.protectionPlan ? Math.round(unitPrice * 0.08) : 0
        return {
          ...item,
          product,
          variant,
          unitPrice,
          protectionPrice,
          lineTotal: (unitPrice + protectionPrice) * item.quantity,
        }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
  }, [cart, products])

  const subtotal = resolvedCart.reduce((s, r) => s + r.unitPrice * r.quantity, 0)
  const protectionTotal = resolvedCart.reduce((s, r) => s + r.protectionPrice * r.quantity, 0)

  const activeCoupon = coupons.find(
    (c) => c.active && c.code.toUpperCase() === appliedCode.toUpperCase(),
  )

  let discount = 0
  if (activeCoupon && subtotal >= activeCoupon.minOrderAmount) {
    if (activeCoupon.discountType === 'percent') {
      discount = Number(((subtotal * activeCoupon.value) / 100).toFixed(2))
    } else if (activeCoupon.discountType === 'fixed') {
      discount = Math.min(subtotal, activeCoupon.value)
    }
  }

  const freeShipRemaining = Math.max(0, 99 - subtotal)
  const estimatedTax = Number((Math.max(0, subtotal + protectionTotal - discount) * 0.0825).toFixed(2))
  const estimatedTotal = Number((Math.max(0, subtotal + protectionTotal - discount) + estimatedTax).toFixed(2))

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault()
    const code = couponInput.trim().toUpperCase()
    if (!code) return
    const match = coupons.find((c) => c.active && c.code.toUpperCase() === code)
    if (!match) {
      setCouponMsg({ type: 'err', text: `Promo code "${code}" is invalid or inactive.` })
      setAppliedCode('')
      return
    }
    if (subtotal < match.minOrderAmount) {
      setCouponMsg({
        type: 'err',
        text: `Code ${match.code} requires a minimum subtotal of ${formatUSD(match.minOrderAmount)}.`,
      })
      setAppliedCode('')
      return
    }
    setAppliedCode(match.code)
    setCouponMsg({ type: 'ok', text: `${match.code} applied: ${match.description}` })
  }

  return (
    <div className="container">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <span>/</span>
        <strong>Shopping Cart</strong>
      </div>

      <h1 style={{ fontSize: 26, marginBottom: 4 }}>Shopping Cart</h1>
      <p style={{ color: 'var(--ink-muted)', marginBottom: 18 }}>
        {resolvedCart.length === 0
          ? 'Your cart is currently empty.'
          : `${resolvedCart.reduce((s, i) => s + i.quantity, 0)} items ready for checkout`}
      </p>

      <div className="two-col-layout" style={{ marginTop: 0 }}>
        {/* Left: Cart Items + Saved for Later */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div className="panel-card">
            {resolvedCart.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '44px 16px' }}>
                <ShoppingCart size={44} color="#94a3b8" style={{ margin: '0 auto 12px' }} />
                <h2 style={{ fontSize: 20, marginBottom: 8 }}>Your VoltEdge Cart is Empty</h2>
                <p style={{ color: 'var(--ink-muted)', marginBottom: 20 }}>
                  Explore flagship laptops, 4K OLED displays, studio audio, and today's lightning deals.
                </p>
                <Link to="/catalog" className="btn btn-amber btn-lg">
                  Shop Electronics
                </Link>
              </div>
            ) : (
              <div>
                {resolvedCart.map((row) => (
                  <div key={`${row.productId}-${row.variantId || 'def'}`} className="cart-row">
                    <Link to={`/product/${row.productId}`}>
                      <img src={row.product.image} alt={row.product.name} className="cart-thumb" />
                    </Link>

                    <div>
                      <span className="product-brand">{row.product.brand}</span>
                      <Link
                        to={`/product/${row.productId}`}
                        style={{ display: 'block', fontWeight: 700, fontSize: 15, marginBottom: 4 }}
                      >
                        {row.product.name}
                      </Link>
                      {row.variantLabel && (
                        <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginBottom: 6 }}>
                          Configuration: <strong>{row.variantLabel}</strong>
                        </div>
                      )}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5, marginBottom: 10 }}>
                        <span className="stock-ok">In Stock</span>
                        <span className="voltfast-badge">
                          <Zap size={12} fill="currentColor" /> VoltFast Eligible
                        </span>
                      </div>

                      <label
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: 12.5,
                          color: 'var(--ink-secondary)',
                          marginBottom: 12,
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(row.protectionPlan)}
                          onChange={(e) =>
                            updateCartItem(row.productId, row.variantId, {
                              protectionPlan: e.target.checked,
                            })
                          }
                          style={{ accentColor: 'var(--electric-600)' }}
                        />
                        <Shield size={13} color="var(--electric-600)" />
                        2-Year VoltCare Protection (+{formatUSD(Math.round(row.unitPrice * 0.08))}/ea)
                      </label>

                      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                        <div className="qty-stepper">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartItem(row.productId, row.variantId, { quantity: row.quantity - 1 })
                            }
                          >
                            -
                          </button>
                          <span>{row.quantity}</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartItem(row.productId, row.variantId, {
                                quantity: Math.min(row.product.stock || 99, row.quantity + 1),
                              })
                            }
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => saveItemForLater(row.productId, row.variantId)}
                        >
                          <Bookmark size={14} /> Save for later
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--danger-600)' }}
                          onClick={() => removeFromCart(row.productId, row.variantId)}
                        >
                          <Trash2 size={14} /> Remove
                        </button>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div className="mono" style={{ fontSize: 18, fontWeight: 700 }}>
                        {formatUSD(row.lineTotal)}
                      </div>
                      <div className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                        {formatUSD(row.unitPrice)} each
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Saved for Later */}
          {savedForLater.length > 0 && (
            <div className="panel-card">
              <h3 style={{ fontSize: 17, marginBottom: 14 }}>
                Saved for Later ({savedForLater.length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {savedForLater.map((item) => {
                  const prod = products.find((p) => p.id === item.productId)
                  if (!prod) return null
                  return (
                    <div
                      key={`${item.productId}-${item.variantId || 'def'}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 14,
                        paddingBottom: 14,
                        borderBottom: '1px solid var(--border-subtle)',
                      }}
                    >
                      <img
                        src={prod.image}
                        alt={prod.name}
                        style={{ width: 68, height: 68, borderRadius: 8, objectFit: 'cover' }}
                      />
                      <div style={{ flex: 1 }}>
                        <Link to={`/product/${prod.id}`} style={{ fontWeight: 600, fontSize: 14 }}>
                          {prod.name}
                        </Link>
                        <div className="mono" style={{ fontWeight: 700, marginTop: 3 }}>
                          {formatUSD(prod.price)}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => moveSavedToCart(item.productId, item.variantId)}
                        >
                          Move to Cart
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => removeSavedItem(item.productId, item.variantId)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right: Order Summary */}
        <aside className="panel-card" style={{ position: 'sticky', top: 122 }}>
          <h3 style={{ fontSize: 17, marginBottom: 14 }}>Order Summary</h3>

          {resolvedCart.length > 0 && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: freeShipRemaining === 0 ? 'var(--success-50)' : 'var(--electric-50)',
                color: freeShipRemaining === 0 ? '#065f46' : 'var(--electric-700)',
                fontSize: 12.5,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 16,
              }}
            >
              <CheckCircle2 size={16} />
              {freeShipRemaining === 0
                ? 'Your order qualifies for FREE VoltFast 2-Day Shipping!'
                : `Add ${formatUSD(freeShipRemaining)} more to unlock FREE VoltFast 2-Day Shipping.`}
            </div>
          )}

          <div className="summary-row">
            <span>Items Subtotal</span>
            <span className="mono">{formatUSD(subtotal)}</span>
          </div>
          {protectionTotal > 0 && (
            <div className="summary-row">
              <span>VoltCare Protection</span>
              <span className="mono">{formatUSD(protectionTotal)}</span>
            </div>
          )}
          {discount > 0 && (
            <div className="summary-row" style={{ color: '#059669', fontWeight: 600 }}>
              <span>Promo ({appliedCode})</span>
              <span className="mono">-{formatUSD(discount)}</span>
            </div>
          )}
          <div className="summary-row">
            <span>Estimated Shipping</span>
            <span className="mono" style={{ color: '#059669', fontWeight: 600 }}>
              {resolvedCart.length === 0 ? '$0.00' : freeShipRemaining === 0 ? 'FREE' : '$9.99'}
            </span>
          </div>
          <div className="summary-row">
            <span>Estimated Tax (8.25%)</span>
            <span className="mono">{formatUSD(estimatedTax)}</span>
          </div>

          <div className="summary-total">
            <span>Estimated Total</span>
            <span className="mono">{formatUSD(estimatedTotal)}</span>
          </div>

          {/* Promo Code Form */}
          <form onSubmit={handleApplyCoupon} style={{ marginTop: 18 }}>
            <label
              htmlFor="cart-coupon-input"
              style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}
            >
              <Tag size={14} /> Have a Promo Code?
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="cart-coupon-input"
                className="input"
                placeholder="Try VOLT10 or SAVE50"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
              />
              <button type="submit" className="btn btn-secondary">
                Apply
              </button>
            </div>
            {couponMsg && (
              <div
                style={{
                  marginTop: 6,
                  fontSize: 12,
                  fontWeight: 600,
                  color: couponMsg.type === 'ok' ? '#059669' : '#dc2626',
                }}
              >
                {couponMsg.text}
              </div>
            )}
          </form>

          <button
            type="button"
            id="cart-proceed-checkout"
            className="btn btn-amber btn-full btn-lg"
            style={{ marginTop: 18 }}
            disabled={resolvedCart.length === 0}
            onClick={() =>
              navigate(appliedCode ? `/checkout?coupon=${encodeURIComponent(appliedCode)}` : '/checkout')
            }
          >
            Proceed to Checkout <ArrowRight size={17} />
          </button>

          <div
            style={{
              marginTop: 12,
              fontSize: 12,
              color: 'var(--ink-muted)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <Lock size={13} /> 256-bit TLS Encrypted Checkout
          </div>
        </aside>
      </div>
    </div>
  )
}
