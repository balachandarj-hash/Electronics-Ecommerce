import React, { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Check,
  Heart,
  MapPin,
  Package,
  Plus,
  Printer,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  Truck,
  User,
  X,
} from 'lucide-react'
import { useStore } from '../context/StoreContext'
import type { Address, Order } from '../types/store'
import {
  formatDateShort,
  formatDateTime,
  formatUSD,
  getStatusBadgeClass,
  ORDER_FLOW_STEPS,
} from '../utils/format'

export const AccountPage: React.FC = () => {
  const {
    user,
    isAdmin,
    orders,
    products,
    wishlist,
    addToCart,
    toggleWishlist,
    saveAddress,
    deleteAddress,
    cancelCustomerOrder,
    requestOrderReturn,
  } = useStore()

  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = (searchParams.get('tab') as 'orders' | 'wishlist' | 'addresses' | 'profile') || 'orders'
  const highlightOrderId = searchParams.get('highlight')

  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null)
  const [returnModalOrder, setReturnModalOrder] = useState<Order | null>(null)
  const [returnReason, setReturnReason] = useState('Item does not match setup requirements')
  const [addrModalOpen, setAddrModalOpen] = useState(false)
  const [newAddr, setNewAddr] = useState<Omit<Address, 'id'>>({
    label: 'Home',
    fullName: user?.displayName || '',
    phone: user?.phone || '',
    street: '',
    apt: '',
    city: '',
    state: 'CA',
    zipCode: '',
    country: 'United States',
    isDefault: false,
  })

  const myOrders = useMemo(() => {
    if (!user) return []
    return orders.filter((o) => o.userId === user.uid)
  }, [orders, user])

  const wishlistProducts = useMemo(() => {
    return wishlist
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
  }, [wishlist, products])

  const setTab = (tab: string) => {
    setSearchParams({ tab })
  }

  if (!user) {
    return (
      <div className="container" style={{ marginTop: 40 }}>
        <div className="panel-card" style={{ maxWidth: 480, margin: '0 auto', textAlign: 'center', padding: 36 }}>
          <User size={36} color="var(--electric-600)" style={{ margin: '0 auto 12px' }} />
          <h1 style={{ fontSize: 22, marginBottom: 8 }}>Sign in to Your Account</h1>
          <p style={{ color: 'var(--ink-muted)', marginBottom: 20 }}>
            Track shipments, view invoices, manage saved addresses, and access your Wishlist.
          </p>
          <Link to="/auth?redirect=/account" className="btn btn-amber btn-lg">
            Sign In / Create Account
          </Link>
        </div>
      </div>
    )
  }

  const handleSaveNewAddress = async (e: React.FormEvent) => {
    e.preventDefault()
    await saveAddress({ ...newAddr, id: `addr-${Date.now()}` })
    setAddrModalOpen(false)
    setNewAddr({
      label: 'Home',
      fullName: user.displayName,
      phone: user.phone || '',
      street: '',
      apt: '',
      city: '',
      state: 'CA',
      zipCode: '',
      country: 'United States',
      isDefault: false,
    })
  }

  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!returnModalOrder) return
    await requestOrderReturn(returnModalOrder.id, returnReason)
    setReturnModalOrder(null)
  }

  return (
    <div className="container" style={{ marginTop: 24 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
          marginBottom: 20,
        }}
      >
        <div>
          <h1 style={{ fontSize: 26 }}>Your Account</h1>
          <p style={{ color: 'var(--ink-muted)' }}>
            Signed in as <strong>{user.displayName}</strong> ({user.email})
          </p>
        </div>
        {isAdmin && (
          <Link to="/admin" className="btn btn-navy">
            <ShieldCheck size={16} /> Open Admin Order Dashboard
          </Link>
        )}
      </div>

      {/* Tabs */}
      <div className="pdp-tabs-section" style={{ marginTop: 0 }}>
        <div className="tab-bar">
          <button
            type="button"
            className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setTab('orders')}
          >
            <Package size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Orders & Tracking ({myOrders.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'wishlist' ? 'active' : ''}`}
            onClick={() => setTab('wishlist')}
          >
            <Heart size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Wishlist ({wishlistProducts.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'addresses' ? 'active' : ''}`}
            onClick={() => setTab('addresses')}
          >
            <MapPin size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Saved Addresses ({user.addresses.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setTab('profile')}
          >
            <User size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Profile
          </button>
        </div>

        <div className="tab-panel">
          {/* ORDERS TAB */}
          {activeTab === 'orders' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {myOrders.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 36 }}>
                  <Package size={40} color="#94a3b8" style={{ margin: '0 auto 10px' }} />
                  <h3 style={{ marginBottom: 6 }}>No orders placed yet</h3>
                  <p style={{ color: 'var(--ink-muted)', marginBottom: 16 }}>
                    Once you complete checkout, live shipment tracking and invoices appear here.
                  </p>
                  <Link to="/catalog" className="btn btn-amber">
                    Explore Electronics
                  </Link>
                </div>
              ) : (
                myOrders.map((order) => {
                  const flowIdx = ORDER_FLOW_STEPS.indexOf(order.status)
                  const isCancelled = order.status === 'Cancelled' || order.status === 'Refunded'
                  const isHighlighted = highlightOrderId === order.id

                  return (
                    <article
                      key={order.id}
                      style={{
                        border: isHighlighted
                          ? '2px solid var(--electric-600)'
                          : '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-md)',
                        overflow: 'hidden',
                        background: '#ffffff',
                      }}
                    >
                      {/* Order Header Strip */}
                      <div
                        style={{
                          background: 'var(--surface-subtle)',
                          padding: '12px 18px',
                          borderBottom: '1px solid var(--border-subtle)',
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 12,
                        }}
                      >
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 22, fontSize: 12.5 }}>
                          <div>
                            <span style={{ color: 'var(--ink-muted)', display: 'block' }}>ORDER PLACED</span>
                            <strong>{formatDateShort(order.createdAt)}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--ink-muted)', display: 'block' }}>TOTAL</span>
                            <strong className="mono">{formatUSD(order.total)}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--ink-muted)', display: 'block' }}>SHIP TO</span>
                            <strong>
                              {order.shippingAddress.fullName} ({order.shippingAddress.city},{' '}
                              {order.shippingAddress.state})
                            </strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--ink-muted)', display: 'block' }}>ORDER #</span>
                            <strong className="mono">{order.id}</strong>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className={getStatusBadgeClass(order.status)}>{order.status}</span>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setInvoiceOrder(order)}
                          >
                            <Printer size={14} /> Invoice
                          </button>
                        </div>
                      </div>

                      <div style={{ padding: 18 }}>
                        {/* Tracking Banner */}
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            marginBottom: 8,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5 }}>
                            <Truck size={16} color="var(--electric-600)" />
                            {isCancelled ? (
                              <strong style={{ color: 'var(--danger-600)' }}>Order {order.status}</strong>
                            ) : (
                              <span>
                                Estimated Delivery: <strong>{order.estimatedDelivery}</strong>
                                {order.carrier && (
                                  <>
                                    {' · '}
                                    {order.carrier}{' '}
                                    {order.trackingNumber && (
                                      <span className="mono" style={{ color: 'var(--electric-600)', fontWeight: 600 }}>
                                        ({order.trackingNumber})
                                      </span>
                                    )}
                                  </>
                                )}
                              </span>
                            )}
                          </div>

                          <div style={{ display: 'flex', gap: 8 }}>
                            {['Pending', 'Confirmed'].includes(order.status) && (
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => cancelCustomerOrder(order.id)}
                              >
                                Cancel Order
                              </button>
                            )}
                            {order.status === 'Delivered' && !order.returnRequested && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => setReturnModalOrder(order)}
                              >
                                <RotateCcw size={14} /> Request Return
                              </button>
                            )}
                            {order.returnRequested && (
                              <span className="status-pill status-pending">Return Requested</span>
                            )}
                          </div>
                        </div>

                        {/* Shipment Progress Stepper */}
                        {!isCancelled && (
                          <div className="shipment-stepper">
                            {ORDER_FLOW_STEPS.map((step, idx) => {
                              const completed = idx < flowIdx || order.status === 'Delivered'
                              const current = idx === flowIdx && order.status !== 'Delivered'
                              return (
                                <div
                                  key={step}
                                  className={`step-node ${completed ? 'completed' : current ? 'current' : ''}`}
                                >
                                  <div className="step-dot">
                                    {completed ? <Check size={13} /> : idx + 1}
                                  </div>
                                  <span className="step-label">{step}</span>
                                </div>
                              )
                            })}
                          </div>
                        )}

                        {/* Order Items */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 14 }}>
                          {order.items.map((item, i) => (
                            <div
                              key={`${item.productId}-${i}`}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 14,
                                paddingTop: i > 0 ? 12 : 0,
                                borderTop: i > 0 ? '1px solid var(--surface-page)' : 'none',
                              }}
                            >
                              <img
                                src={item.image}
                                alt={item.name}
                                style={{ width: 64, height: 64, borderRadius: 8, objectFit: 'cover' }}
                              />
                              <div style={{ flex: 1 }}>
                                <Link to={`/product/${item.productId}`} style={{ fontWeight: 600, fontSize: 14 }}>
                                  {item.name}
                                </Link>
                                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                                  Qty {item.quantity} · <span className="mono">{formatUSD(item.unitPrice)}</span>
                                  {item.variantLabel ? ` · ${item.variantLabel}` : ''}
                                  {item.protectionPlan ? ' · +2-Yr VoltCare' : ''}
                                </div>
                              </div>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => {
                                  addToCart(item.productId)
                                  navigate('/cart')
                                }}
                              >
                                <ShoppingCart size={14} /> Buy Again
                              </button>
                            </div>
                          ))}
                        </div>

                        {/* Latest Tracking Timeline */}
                        <details style={{ marginTop: 14, fontSize: 13 }}>
                          <summary style={{ cursor: 'pointer', fontWeight: 600, color: 'var(--electric-600)' }}>
                            View Full Tracking History ({order.timeline.length} updates)
                          </summary>
                          <div style={{ marginTop: 10, paddingLeft: 14, borderLeft: '2px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {[...order.timeline].reverse().map((ev, idx) => (
                              <div key={idx}>
                                <strong>{ev.status}</strong>{' '}
                                <span style={{ color: 'var(--ink-muted)', fontSize: 12 }}>
                                  · {formatDateTime(ev.timestamp)}
                                </span>
                                <div style={{ color: 'var(--ink-secondary)' }}>{ev.note}</div>
                              </div>
                            ))}
                          </div>
                        </details>
                      </div>
                    </article>
                  )
                })
              )}
            </div>
          )}

          {/* WISHLIST TAB */}
          {activeTab === 'wishlist' && (
            <div>
              {wishlistProducts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 36 }}>
                  <Heart size={40} color="#94a3b8" style={{ margin: '0 auto 10px' }} />
                  <h3 style={{ marginBottom: 6 }}>Your Wishlist is Empty</h3>
                  <p style={{ color: 'var(--ink-muted)', marginBottom: 16 }}>
                    Tap the heart icon on any laptop, monitor, or accessory to save it here.
                  </p>
                  <Link to="/catalog" className="btn btn-primary">
                    Browse Electronics
                  </Link>
                </div>
              ) : (
                <div className="product-grid-3">
                  {wishlistProducts.map((p) => (
                    <div key={p.id} className="panel-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <Link to={`/product/${p.id}`}>
                        <img
                          src={p.image}
                          alt={p.name}
                          style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', borderRadius: 8 }}
                        />
                      </Link>
                      <Link to={`/product/${p.id}`} style={{ fontWeight: 700, fontSize: 14 }}>
                        {p.name}
                      </Link>
                      <div className="mono" style={{ fontSize: 18, fontWeight: 700 }}>
                        {formatUSD(p.price)}
                      </div>
                      <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                        <button
                          type="button"
                          className="btn btn-amber btn-sm"
                          style={{ flex: 1 }}
                          onClick={() => addToCart(p.id)}
                        >
                          Add to Cart
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => toggleWishlist(p.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ADDRESSES TAB */}
          {activeTab === 'addresses' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3>Saved Shipping Addresses</h3>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setAddrModalOpen(true)}>
                  <Plus size={15} /> Add Address
                </button>
              </div>
              {user.addresses.length === 0 ? (
                <p style={{ color: 'var(--ink-muted)' }}>No saved addresses yet.</p>
              ) : (
                <div className="form-grid-2">
                  {user.addresses.map((a) => (
                    <div
                      key={a.id}
                      style={{
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-md)',
                        padding: 16,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>
                          {a.label}{' '}
                          {a.isDefault && (
                            <span style={{ color: 'var(--electric-600)', fontSize: 11.5 }}>(Default)</span>
                          )}
                        </strong>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--danger-600)' }}
                          onClick={() => deleteAddress(a.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <div style={{ fontWeight: 600 }}>{a.fullName}</div>
                      <div style={{ color: 'var(--ink-secondary)' }}>
                        {a.street}
                        {a.apt ? `, ${a.apt}` : ''}
                      </div>
                      <div style={{ color: 'var(--ink-secondary)' }}>
                        {a.city}, {a.state} {a.zipCode}
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>{a.phone}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PROFILE TAB */}
          {activeTab === 'profile' && (
            <div style={{ maxWidth: 520, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h3>Account Details</h3>
              <div className="summary-row">
                <span>Full Name</span>
                <strong>{user.displayName}</strong>
              </div>
              <div className="summary-row">
                <span>Email</span>
                <strong className="mono">{user.email}</strong>
              </div>
              <div className="summary-row">
                <span>Account Role</span>
                <span className="status-pill status-confirmed">{user.role.toUpperCase()}</span>
              </div>
              <div className="summary-row">
                <span>Member Since</span>
                <strong>{formatDateShort(user.createdAt)}</strong>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Printable Invoice Modal */}
      {invoiceOrder && (
        <div className="modal-backdrop" onClick={() => setInvoiceOrder(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header no-print">
              <h3>VoltEdge Official Invoice</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
                  <Printer size={14} /> Print / Save PDF
                </button>
                <button type="button" className="icon-btn" onClick={() => setInvoiceOrder(null)}>
                  <X size={18} />
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
              <div>
                <h2 style={{ fontSize: 22 }}>VoltEdge Electronics</h2>
                <p style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>400 Westlake Ave N, Seattle, WA 98109</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="mono" style={{ fontWeight: 700, fontSize: 16 }}>
                  {invoiceOrder.id}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                  Date: {formatDateShort(invoiceOrder.createdAt)}
                </div>
              </div>
            </div>

            <div style={{ marginBottom: 18, fontSize: 13.5 }}>
              <strong>Billed & Shipped To:</strong>
              <div>{invoiceOrder.shippingAddress.fullName}</div>
              <div>
                {invoiceOrder.shippingAddress.street}
                {invoiceOrder.shippingAddress.apt ? `, ${invoiceOrder.shippingAddress.apt}` : ''}
              </div>
              <div>
                {invoiceOrder.shippingAddress.city}, {invoiceOrder.shippingAddress.state}{' '}
                {invoiceOrder.shippingAddress.zipCode}
              </div>
            </div>

            <table className="data-table" style={{ marginBottom: 18 }}>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>SKU</th>
                  <th>Qty</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoiceOrder.items.map((i, idx) => (
                  <tr key={idx}>
                    <td>
                      {i.name}
                      {i.variantLabel ? ` (${i.variantLabel})` : ''}
                    </td>
                    <td className="mono" style={{ fontSize: 12 }}>{i.sku}</td>
                    <td className="mono">{i.quantity}</td>
                    <td className="mono" style={{ textAlign: 'right' }}>
                      {formatUSD((i.unitPrice + (i.protectionPrice || 0)) * i.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ maxWidth: 300, marginLeft: 'auto' }}>
              <div className="summary-row">
                <span>Subtotal</span>
                <span className="mono">{formatUSD(invoiceOrder.subtotal + invoiceOrder.protectionTotal)}</span>
              </div>
              {invoiceOrder.discountTotal > 0 && (
                <div className="summary-row">
                  <span>Discount ({invoiceOrder.couponCode})</span>
                  <span className="mono">-{formatUSD(invoiceOrder.discountTotal)}</span>
                </div>
              )}
              <div className="summary-row">
                <span>Shipping</span>
                <span className="mono">{formatUSD(invoiceOrder.shippingCost)}</span>
              </div>
              <div className="summary-row">
                <span>Tax</span>
                <span className="mono">{formatUSD(invoiceOrder.taxTotal)}</span>
              </div>
              <div className="summary-total">
                <span>Total Paid</span>
                <span className="mono">{formatUSD(invoiceOrder.total)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Return Request Modal */}
      {returnModalOrder && (
        <div className="modal-backdrop" onClick={() => setReturnModalOrder(null)}>
          <div className="modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Request Return — {returnModalOrder.id}</h3>
              <button type="button" className="icon-btn" onClick={() => setReturnModalOrder(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmitReturn} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="field">
                <label>Reason for Return</label>
                <textarea
                  className="textarea"
                  required
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setReturnModalOrder(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-amber">
                  Submit Return Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Address Modal */}
      {addrModalOpen && (
        <div className="modal-backdrop" onClick={() => setAddrModalOpen(false)}>
          <div className="modal-card" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add Shipping Address</h3>
              <button type="button" className="icon-btn" onClick={() => setAddrModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveNewAddress} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-grid-2">
                <div className="field">
                  <label>Label (Home / Office)</label>
                  <input
                    className="input"
                    required
                    value={newAddr.label}
                    onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Full Name</label>
                  <input
                    className="input"
                    required
                    value={newAddr.fullName}
                    onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-grid-2">
                <div className="field">
                  <label>Street Address</label>
                  <input
                    className="input"
                    required
                    value={newAddr.street}
                    onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Phone</label>
                  <input
                    className="input"
                    required
                    value={newAddr.phone}
                    onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-grid-3">
                <div className="field">
                  <label>City</label>
                  <input
                    className="input"
                    required
                    value={newAddr.city}
                    onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>State</label>
                  <input
                    className="input"
                    required
                    value={newAddr.state}
                    onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>ZIP Code</label>
                  <input
                    className="input"
                    required
                    value={newAddr.zipCode}
                    onChange={(e) => setNewAddr({ ...newAddr, zipCode: e.target.value })}
                  />
                </div>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={Boolean(newAddr.isDefault)}
                  onChange={(e) => setNewAddr({ ...newAddr, isDefault: e.target.checked })}
                />
                Set as default shipping address
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setAddrModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-amber">
                  Save Address
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
