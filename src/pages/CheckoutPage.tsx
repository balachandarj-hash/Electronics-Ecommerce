import React, { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  Plus,
  Truck,
  Wallet,
  Banknote,
} from 'lucide-react'
import { useStore } from '../context/StoreContext'
import type { Address, DeliverySpeed, PaymentMethod } from '../types/store'
import { formatUSD, getEstimatedDeliveryDate } from '../utils/format'

export const CheckoutPage: React.FC = () => {
  const {
    user,
    cart,
    products,
    coupons,
    saveAddress,
    placeOrder,
    notify,
  } = useStore()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const initialCoupon = searchParams.get('coupon') || ''

  const [selectedAddrId, setSelectedAddrId] = useState<string>(
    user?.addresses.find((a) => a.isDefault)?.id || user?.addresses[0]?.id || 'new',
  )
  const [newAddress, setNewAddress] = useState<Omit<Address, 'id'>>({
    label: 'Home',
    fullName: user?.displayName || '',
    phone: user?.phone || '',
    street: '',
    apt: '',
    city: '',
    state: 'CA',
    zipCode: '',
    country: 'United States',
    isDefault: true,
  })

  const [deliverySpeed, setDeliverySpeed] = useState<DeliverySpeed>('voltfast')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card')
  const [cardNumber, setCardNumber] = useState('4532 8910 2234 4242')
  const [cardName, setCardName] = useState(user?.displayName || '')
  const [cardExp, setCardExp] = useState('09/29')
  const [cardCvc, setCardCvc] = useState('842')

  const [couponCode, setCouponCode] = useState(initialCoupon)
  const [submitting, setSubmitting] = useState(false)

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
        return { ...item, product, variant, unitPrice, protectionPrice }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
  }, [cart, products])

  const subtotal = resolvedCart.reduce((s, r) => s + r.unitPrice * r.quantity, 0)
  const protectionTotal = resolvedCart.reduce((s, r) => s + r.protectionPrice * r.quantity, 0)

  const matchedCoupon = coupons.find(
    (c) => c.active && c.code.toUpperCase() === couponCode.trim().toUpperCase(),
  )

  let discountTotal = 0
  if (matchedCoupon && subtotal >= matchedCoupon.minOrderAmount) {
    if (matchedCoupon.discountType === 'percent') {
      discountTotal = Number(((subtotal * matchedCoupon.value) / 100).toFixed(2))
    } else if (matchedCoupon.discountType === 'fixed') {
      discountTotal = Math.min(subtotal, matchedCoupon.value)
    }
  }

  let shippingCost = 0
  if (deliverySpeed === 'nextday') {
    shippingCost = matchedCoupon?.discountType === 'shipping' ? 0 : 19.99
  } else if (deliverySpeed === 'voltfast') {
    shippingCost = subtotal >= 99 || matchedCoupon?.discountType === 'shipping' ? 0 : 9.99
  }

  const taxable = Math.max(0, subtotal + protectionTotal - discountTotal)
  const taxTotal = Number((taxable * 0.0825).toFixed(2))
  const total = Number((taxable + shippingCost + taxTotal).toFixed(2))

  if (!user) {
    return (
      <div className="container" style={{ marginTop: 36 }}>
        <div className="panel-card" style={{ maxWidth: 520, margin: '0 auto', textAlign: 'center', padding: 36 }}>
          <Lock size={34} color="var(--electric-600)" style={{ margin: '0 auto 12px' }} />
          <h1 style={{ fontSize: 22, marginBottom: 8 }}>Sign in to Complete Checkout</h1>
          <p style={{ color: 'var(--ink-muted)', marginBottom: 20 }}>
            Sign in with your VoltEdge account (or use one-click Demo Customer login) to track your order and save addresses.
          </p>
          <Link
            to={`/auth?redirect=${encodeURIComponent(initialCoupon ? `/checkout?coupon=${initialCoupon}` : '/checkout')}`}
            className="btn btn-amber btn-lg"
          >
            Sign In / Create Account
          </Link>
        </div>
      </div>
    )
  }

  if (resolvedCart.length === 0) {
    return (
      <div className="container" style={{ marginTop: 36 }}>
        <div className="panel-card" style={{ maxWidth: 520, margin: '0 auto', textAlign: 'center', padding: 36 }}>
          <h1 style={{ fontSize: 22, marginBottom: 8 }}>Your Cart is Empty</h1>
          <p style={{ color: 'var(--ink-muted)', marginBottom: 20 }}>
            Add electronics to your cart before proceeding to checkout.
          </p>
          <Link to="/catalog" className="btn btn-primary">
            Shop Electronics
          </Link>
        </div>
      </div>
    )
  }

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault()

    let shippingAddress: Address
    if (selectedAddrId === 'new' || user.addresses.length === 0) {
      if (!newAddress.fullName.trim() || !newAddress.street.trim() || !newAddress.city.trim() || !newAddress.zipCode.trim()) {
        notify('error', 'Incomplete shipping address', 'Please fill out your full name, street, city, and ZIP code.')
        return
      }
      shippingAddress = { ...newAddress, id: `addr-${Date.now()}` }
      await saveAddress(shippingAddress)
    } else {
      const found = user.addresses.find((a) => a.id === selectedAddrId)
      if (!found) return
      shippingAddress = found
    }

    setSubmitting(true)
    try {
      const digits = cardNumber.replace(/\D/g, '')
      const order = await placeOrder({
        shippingAddress,
        deliverySpeed,
        paymentMethod,
        paymentLast4: paymentMethod === 'card' ? digits.slice(-4) || '4242' : undefined,
        couponCode: matchedCoupon?.code,
      })
      navigate(`/account?tab=orders&highlight=${order.id}`)
    } catch (err) {
      notify('error', 'Order failed', err instanceof Error ? err.message : 'Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container">
      <div className="breadcrumbs">
        <Link to="/cart">Cart</Link>
        <span>/</span>
        <strong>Secure Checkout</strong>
      </div>

      <h1 style={{ fontSize: 26, marginBottom: 4 }}>Secure Checkout</h1>
      <p style={{ color: 'var(--ink-muted)', marginBottom: 20 }}>
        Complete your shipping, delivery speed, and payment method below.
      </p>

      <form onSubmit={handleSubmitOrder} className="two-col-layout" style={{ marginTop: 0 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Step 1: Shipping Address */}
          <section className="panel-card">
            <h2 style={{ fontSize: 17, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <MapPin size={18} color="var(--electric-600)" /> 1. Shipping Address
            </h2>

            {user.addresses.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
                {user.addresses.map((addr) => (
                  <label
                    key={addr.id}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10,
                      padding: 12,
                      borderRadius: 'var(--radius-sm)',
                      border:
                        selectedAddrId === addr.id
                          ? '2px solid var(--electric-600)'
                          : '1px solid var(--border-subtle)',
                      background: selectedAddrId === addr.id ? 'var(--electric-50)' : '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="radio"
                      name="shippingAddress"
                      checked={selectedAddrId === addr.id}
                      onChange={() => setSelectedAddrId(addr.id)}
                      style={{ marginTop: 3, accentColor: 'var(--electric-600)' }}
                    />
                    <div style={{ fontSize: 13.5 }}>
                      <strong>{addr.fullName}</strong>{' '}
                      <span
                        style={{
                          padding: '1px 7px',
                          borderRadius: 4,
                          background: '#e2e8f0',
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        {addr.label}
                      </span>
                      <div style={{ color: 'var(--ink-secondary)' }}>
                        {addr.street}
                        {addr.apt ? `, ${addr.apt}` : ''}, {addr.city}, {addr.state} {addr.zipCode}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{addr.phone}</div>
                    </div>
                  </label>
                ))}

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ width: 'fit-content' }}
                  onClick={() => setSelectedAddrId('new')}
                >
                  <Plus size={14} /> Ship to a New Address
                </button>
              </div>
            )}

            {(selectedAddrId === 'new' || user.addresses.length === 0) && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 6 }}>
                <div className="form-grid-2">
                  <div className="field">
                    <label>Full Name *</label>
                    <input
                      className="input"
                      required
                      value={newAddress.fullName}
                      onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Phone Number *</label>
                    <input
                      className="input"
                      required
                      placeholder="+1 (415) 555-0199"
                      value={newAddress.phone}
                      onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-grid-2">
                  <div className="field">
                    <label>Street Address *</label>
                    <input
                      className="input"
                      required
                      placeholder="123 Market Street"
                      value={newAddress.street}
                      onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Apt / Suite (Optional)</label>
                    <input
                      className="input"
                      placeholder="Apt 4B"
                      value={newAddress.apt}
                      onChange={(e) => setNewAddress({ ...newAddress, apt: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-grid-3">
                  <div className="field">
                    <label>City *</label>
                    <input
                      className="input"
                      required
                      value={newAddress.city}
                      onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>State *</label>
                    <input
                      className="input"
                      required
                      value={newAddress.state}
                      onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>ZIP Code *</label>
                    <input
                      className="input"
                      required
                      value={newAddress.zipCode}
                      onChange={(e) => setNewAddress({ ...newAddress, zipCode: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Step 2: Delivery Speed */}
          <section className="panel-card">
            <h2 style={{ fontSize: 17, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <Truck size={18} color="var(--electric-600)" /> 2. Delivery Speed
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                {
                  id: 'voltfast' as DeliverySpeed,
                  title: 'VoltFast 2-Day Air',
                  eta: `Arrives by ${getEstimatedDeliveryDate('voltfast')}`,
                  cost: subtotal >= 99 ? 'FREE' : '$9.99',
                },
                {
                  id: 'nextday' as DeliverySpeed,
                  title: 'Next-Day Priority Air',
                  eta: `Arrives by ${getEstimatedDeliveryDate('nextday')}`,
                  cost: '$19.99',
                },
                {
                  id: 'standard' as DeliverySpeed,
                  title: 'Standard Ground Shipping',
                  eta: `Arrives by ${getEstimatedDeliveryDate('standard')}`,
                  cost: 'FREE',
                },
              ].map((opt) => (
                <label
                  key={opt.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: 13,
                    borderRadius: 'var(--radius-sm)',
                    border:
                      deliverySpeed === opt.id
                        ? '2px solid var(--electric-600)'
                        : '1px solid var(--border-subtle)',
                    background: deliverySpeed === opt.id ? 'var(--electric-50)' : '#fff',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input
                      type="radio"
                      name="deliverySpeed"
                      checked={deliverySpeed === opt.id}
                      onChange={() => setDeliverySpeed(opt.id)}
                      style={{ accentColor: 'var(--electric-600)' }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{opt.title}</div>
                      <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>{opt.eta}</div>
                    </div>
                  </div>
                  <strong className="mono" style={{ color: opt.cost === 'FREE' ? '#059669' : 'var(--ink-primary)' }}>
                    {opt.cost}
                  </strong>
                </label>
              ))}
            </div>
          </section>

          {/* Step 3: Payment Method */}
          <section className="panel-card">
            <h2 style={{ fontSize: 17, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <CreditCard size={18} color="var(--electric-600)" /> 3. Payment Method
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 16 }}>
              {[
                { id: 'card' as PaymentMethod, label: 'Credit / Debit Card', Icon: CreditCard },
                { id: 'wallet' as PaymentMethod, label: 'VoltPay / Apple Pay', Icon: Wallet },
                { id: 'cod' as PaymentMethod, label: 'Cash on Delivery', Icon: Banknote },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPaymentMethod(id)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 6,
                    padding: 12,
                    borderRadius: 'var(--radius-sm)',
                    border:
                      paymentMethod === id
                        ? '2px solid var(--electric-600)'
                        : '1px solid var(--border-strong)',
                    background: paymentMethod === id ? 'var(--electric-50)' : '#fff',
                    fontWeight: 600,
                    fontSize: 12.5,
                    color: 'var(--ink-primary)',
                  }}
                >
                  <Icon size={20} color={paymentMethod === id ? 'var(--electric-600)' : 'var(--ink-muted)'} />
                  {label}
                </button>
              ))}
            </div>

            {paymentMethod === 'card' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="field">
                  <label>Cardholder Name</label>
                  <input
                    className="input"
                    required
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Card Number (Simulated Checkout)</label>
                  <input
                    className="input mono"
                    required
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                  />
                </div>
                <div className="form-grid-2">
                  <div className="field">
                    <label>Expiration (MM/YY)</label>
                    <input
                      className="input mono"
                      required
                      value={cardExp}
                      onChange={(e) => setCardExp(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label>Security Code (CVC)</label>
                    <input
                      className="input mono"
                      required
                      value={cardCvc}
                      onChange={(e) => setCardCvc(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === 'wallet' && (
              <div
                style={{
                  padding: 14,
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-subtle)',
                  fontSize: 13.5,
                  color: 'var(--ink-secondary)',
                }}
              >
                Instant Express Authorization via <strong>VoltPay / Apple Pay</strong>. No card entry needed.
              </div>
            )}

            {paymentMethod === 'cod' && (
              <div
                style={{
                  padding: 14,
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-subtle)',
                  fontSize: 13.5,
                  color: 'var(--ink-secondary)',
                }}
              >
                Pay by card or cash upon delivery at your doorstep. Signature verification required for orders over $500.
              </div>
            )}
          </section>
        </div>

        {/* Right: Order Review & Place Order */}
        <aside className="panel-card" style={{ position: 'sticky', top: 122 }}>
          <h3 style={{ fontSize: 17, marginBottom: 14 }}>Order Review</h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 240, overflowY: 'auto', marginBottom: 14 }}>
            {resolvedCart.map((item) => (
              <div
                key={`${item.productId}-${item.variantId || 'def'}`}
                style={{ display: 'flex', alignItems: 'center', gap: 10 }}
              >
                <img
                  src={item.product.image}
                  alt={item.product.name}
                  style={{ width: 48, height: 48, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 12.5,
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {item.product.name}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                    Qty {item.quantity} {item.variantLabel ? `· ${item.variantLabel}` : ''}
                  </div>
                </div>
                <span className="mono" style={{ fontSize: 13, fontWeight: 700 }}>
                  {formatUSD((item.unitPrice + item.protectionPrice) * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 5 }}>
              Promo Code
            </label>
            <input
              className="input"
              placeholder="VOLT10, SAVE50, TECH20, FREESHIP"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
            />
            {matchedCoupon && subtotal >= matchedCoupon.minOrderAmount && (
              <div style={{ fontSize: 12, color: '#059669', fontWeight: 600, marginTop: 4 }}>
                <CheckCircle2 size={12} style={{ verticalAlign: 'middle' }} /> {matchedCoupon.code} applied!
              </div>
            )}
          </div>

          <div className="summary-row">
            <span>Subtotal</span>
            <span className="mono">{formatUSD(subtotal)}</span>
          </div>
          {protectionTotal > 0 && (
            <div className="summary-row">
              <span>VoltCare Protection</span>
              <span className="mono">{formatUSD(protectionTotal)}</span>
            </div>
          )}
          {discountTotal > 0 && (
            <div className="summary-row" style={{ color: '#059669', fontWeight: 600 }}>
              <span>Discount</span>
              <span className="mono">-{formatUSD(discountTotal)}</span>
            </div>
          )}
          <div className="summary-row">
            <span>Shipping</span>
            <span className="mono">{shippingCost === 0 ? 'FREE' : formatUSD(shippingCost)}</span>
          </div>
          <div className="summary-row">
            <span>Estimated Tax</span>
            <span className="mono">{formatUSD(taxTotal)}</span>
          </div>

          <div className="summary-total">
            <span>Order Total</span>
            <span className="mono">{formatUSD(total)}</span>
          </div>

          <button
            type="submit"
            id="checkout-place-order"
            className="btn btn-amber btn-full btn-lg"
            style={{ marginTop: 18 }}
            disabled={submitting}
          >
            {submitting ? 'Placing Order…' : `Place Your Order (${formatUSD(total)})`}
          </button>

          <p style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 10, textAlign: 'center' }}>
            Orders immediately appear in your Account Tracking page and the Admin Order Processing Dashboard.
          </p>
        </aside>
      </form>
    </div>
  )
}
