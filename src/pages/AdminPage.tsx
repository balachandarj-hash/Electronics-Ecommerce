import React, { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Box,
  CheckCircle2,
  Cloud,
  DollarSign,
  Edit3,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Tag,
  Trash2,
  Truck,
  Users,
  X,
} from 'lucide-react'
import { CATEGORIES } from '../data/seedData'
import { useStore } from '../context/StoreContext'
import {
  clearRuntimeFirebaseConfig,
  getActiveFirebaseConfig,
  saveRuntimeFirebaseConfig,
} from '../lib/firebase'
import type { CategoryId, Coupon, FirebaseWebConfig, Order, OrderStatus, Product } from '../types/store'
import {
  ALL_ORDER_STATUSES,
  formatDateShort,
  formatDateTime,
  formatUSD,
  getNextOrderStatus,
  getStatusBadgeClass,
} from '../utils/format'

type AdminTab = 'overview' | 'orders' | 'inventory' | 'coupons' | 'customers' | 'cloud'

const STUDIO_IMAGES = [
  { label: 'Pro Ultrabook', value: './images/prod-laptop-pro.jpg' },
  { label: 'Gaming Laptop', value: './images/prod-laptop-gaming.jpg' },
  { label: 'Flagship Smartphone', value: './images/prod-smartphone-ultra.jpg' },
  { label: 'ANC Headphones', value: './images/prod-headphones-anc.jpg' },
  { label: 'Wireless Earbuds', value: './images/prod-earbuds-pro.jpg' },
  { label: '4K OLED Monitor', value: './images/prod-monitor-oled.jpg' },
  { label: 'Flagship GPU', value: './images/prod-gpu-rtx.jpg' },
  { label: 'Mechanical Keyboard', value: './images/prod-keyboard-mech.jpg' },
  { label: 'Titanium Smartwatch', value: './images/prod-smartwatch.jpg' },
  { label: 'Smart Home Speaker', value: './images/prod-speaker-smart.jpg' },
  { label: 'Pro OLED Tablet', value: './images/prod-tablet-pro.jpg' },
  { label: 'Mirrorless Camera', value: './images/prod-camera-mirrorless.jpg' },
]

export const AdminPage: React.FC = () => {
  const {
    user,
    isAdmin,
    isFirebaseConnected,
    firebaseProjectId,
    firebaseConfigSource,
    loginAsDemo,
    products,
    orders,
    coupons,
    users,
    processOrderUpdate,
    saveProduct,
    deleteProduct,
    saveCoupon,
    deleteCoupon,
    updateUserRole,
    seedFirestoreCatalog,
    resetDemoData,
    notify,
  } = useStore()

  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = (searchParams.get('tab') as AdminTab) || 'overview'

  // Order Processing State
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All')
  const [orderSearch, setOrderSearch] = useState('')
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [editStatus, setEditStatus] = useState<OrderStatus>('Confirmed')
  const [editCarrier, setEditCarrier] = useState('')
  const [editTracking, setEditTracking] = useState('')
  const [editAdminNotes, setEditAdminNotes] = useState('')
  const [editTimelineNote, setEditTimelineNote] = useState('')

  // Inventory CRUD State
  const [invSearch, setInvSearch] = useState('')
  const [lowStockOnly, setLowStockOnly] = useState(false)
  const [productModalOpen, setProductModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)

  // Coupon Form State
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    description: '',
    discountType: 'percent' as Coupon['discountType'],
    value: 15,
    minOrderAmount: 100,
  })

  // Firebase Config Form State
  const currentCfg = getActiveFirebaseConfig().config
  const [fbForm, setFbForm] = useState<FirebaseWebConfig>({
    apiKey: currentCfg?.apiKey || '',
    authDomain: currentCfg?.authDomain || '',
    projectId: currentCfg?.projectId || '',
    storageBucket: currentCfg?.storageBucket || '',
    messagingSenderId: currentCfg?.messagingSenderId || '',
    appId: currentCfg?.appId || '',
  })
  const [seeding, setSeeding] = useState(false)

  const setTab = (tab: AdminTab) => setSearchParams({ tab })

  // Analytics Computations
  const analytics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'Cancelled' && o.status !== 'Refunded')
    const revenue = validOrders.reduce((sum, o) => sum + o.total, 0)
    const pendingCount = orders.filter((o) => ['Pending', 'Confirmed', 'Packed'].includes(o.status)).length
    const lowStockProducts = products.filter((p) => p.stock <= 8)
    const aov = validOrders.length > 0 ? revenue / validOrders.length : 0

    const revByCategory: Record<string, number> = {}
    for (const o of validOrders) {
      for (const item of o.items) {
        const prod = products.find((p) => p.id === item.productId)
        const cat = prod?.category || 'other'
        revByCategory[cat] = (revByCategory[cat] || 0) + item.unitPrice * item.quantity
      }
    }

    const statusCounts: Record<string, number> = {}
    for (const s of ALL_ORDER_STATUSES) statusCounts[s] = 0
    for (const o of orders) statusCounts[o.status] = (statusCounts[o.status] || 0) + 1

    return {
      revenue,
      totalOrders: orders.length,
      pendingCount,
      lowStockCount: lowStockProducts.length,
      aov,
      revByCategory,
      statusCounts,
    }
  }, [orders, products])

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase()
    return orders.filter((o) => {
      if (orderStatusFilter !== 'All' && o.status !== orderStatusFilter) return false
      if (!q) return true
      return (
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        (o.trackingNumber || '').toLowerCase().includes(q)
      )
    })
  }, [orders, orderStatusFilter, orderSearch])

  const filteredProducts = useMemo(() => {
    const q = invSearch.trim().toLowerCase()
    return products.filter((p) => {
      if (lowStockOnly && p.stock > 8) return false
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      )
    })
  }, [products, invSearch, lowStockOnly])

  const openOrderProcessor = (order: Order) => {
    setSelectedOrder(order)
    setEditStatus(order.status)
    setEditCarrier(order.carrier || 'VoltExpress Air')
    setEditTracking(order.trackingNumber || '')
    setEditAdminNotes(order.adminNotes || '')
    setEditTimelineNote('')
  }

  const handleSaveOrderProcess = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedOrder) return
    await processOrderUpdate(selectedOrder.id, {
      status: editStatus,
      carrier: editCarrier.trim() || undefined,
      trackingNumber: editTracking.trim() || undefined,
      adminNotes: editAdminNotes.trim() || undefined,
      timelineNote: editTimelineNote.trim() || undefined,
    })
    setSelectedOrder(null)
  }

  const handleQuickAdvance = async (order: Order) => {
    const next = getNextOrderStatus(order.status)
    if (!next) return
    const autoTracking =
      next === 'Shipped' && !order.trackingNumber
        ? `VEX${Math.floor(1000000000 + Math.random() * 9000000000)}US`
        : order.trackingNumber
    await processOrderUpdate(order.id, {
      status: next,
      carrier: order.carrier || 'VoltExpress Air',
      trackingNumber: autoTracking,
      timelineNote: `Quick-processed to ${next} by Admin.`,
    })
  }

  const openNewProductModal = () => {
    setEditingProduct({
      id: `prod-${Date.now()}`,
      sku: `VE-NEW-${Math.floor(1000 + Math.random() * 9000)}`,
      name: '',
      brand: 'ApexTech',
      category: 'laptops',
      price: 499,
      originalPrice: 599,
      rating: 4.8,
      reviewCount: 1,
      stock: 25,
      image: './images/prod-laptop-pro.jpg',
      gallery: ['./images/prod-laptop-pro.jpg'],
      badge: 'New Arrival',
      voltFast: true,
      warranty: '2-Year VoltCare Hardware Warranty',
      shortDescription: '',
      highlights: ['Precision-engineered aluminum build', '2-Year VoltCare Warranty included'],
      specs: { Warranty: '2 Years', Connectivity: 'USB-C / Bluetooth 5.4' },
      variants: [],
      isDeal: false,
      featured: true,
      createdAt: new Date().toISOString(),
    })
    setProductModalOpen(true)
  }

  const handleSaveProductModal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingProduct || !editingProduct.name.trim()) return
    await saveProduct({
      ...editingProduct,
      gallery: editingProduct.gallery.length > 0 ? editingProduct.gallery : [editingProduct.image],
    })
    setProductModalOpen(false)
    setEditingProduct(null)
  }

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault()
    const code = newCoupon.code.trim().toUpperCase()
    if (!code) return
    await saveCoupon({
      id: `cpn-${code.toLowerCase()}-${Date.now()}`,
      code,
      description: newCoupon.description.trim() || `${code} promotional offer`,
      discountType: newCoupon.discountType,
      value: Number(newCoupon.value) || 0,
      minOrderAmount: Number(newCoupon.minOrderAmount) || 0,
      active: true,
      usageCount: 0,
    })
    setNewCoupon({
      code: '',
      description: '',
      discountType: 'percent',
      value: 15,
      minOrderAmount: 100,
    })
  }

  const handleSaveFirebaseConfig = (e: React.FormEvent) => {
    e.preventDefault()
    if (!fbForm.apiKey || !fbForm.authDomain || !fbForm.projectId || !fbForm.appId) {
      notify('error', 'Missing fields', 'Please provide apiKey, authDomain, projectId, and appId.')
      return
    }
    saveRuntimeFirebaseConfig(fbForm)
    notify('success', 'Firebase config saved', 'Reloading to connect to live Firebase Auth & Firestore…')
    setTimeout(() => window.location.reload(), 650)
  }

  // Gate non-admin visitors cleanly (except allow Cloud Setup preview if needed)
  if (!isAdmin && activeTab !== 'cloud') {
    return (
      <div className="container" style={{ marginTop: 40 }}>
        <div className="panel-card" style={{ maxWidth: 540, margin: '0 auto', textAlign: 'center', padding: 40 }}>
          <ShieldCheck size={42} color="var(--electric-600)" style={{ margin: '0 auto 14px' }} />
          <h1 style={{ fontSize: 24, marginBottom: 8 }}>VoltEdge Admin Operations Portal</h1>
          <p style={{ color: 'var(--ink-muted)', marginBottom: 22, lineHeight: 1.55 }}>
            {user
              ? `You are currently signed in as ${user.displayName} (Customer). Admin privileges are required to process orders, manage inventory, and configure coupons.`
              : 'Sign in with an Administrator account to process incoming customer orders, assign tracking numbers, and manage store inventory.'}
          </p>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            {!isFirebaseConnected && (
              <button
                type="button"
                id="admin-gate-demo-btn"
                className="btn btn-amber btn-lg"
                onClick={() => loginAsDemo('admin')}
              >
                <ShieldCheck size={17} /> Sign In as Demo Admin
              </button>
            )}
            <Link to="/auth?redirect=/admin" className="btn btn-navy btn-lg">
              Sign In with Admin Email
            </Link>
            <button type="button" className="btn btn-secondary btn-lg" onClick={() => setTab('cloud')}>
              <Cloud size={17} /> Firebase Setup Guide
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          marginTop: 22,
        }}
      >
        <div>
          <h1 style={{ fontSize: 25 }}>VoltEdge Admin Operations Dashboard</h1>
          <p style={{ color: 'var(--ink-muted)', fontSize: 13.5 }}>
            Process customer orders, manage electronics inventory, coupons, and Firebase cloud sync
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to="/" className="btn btn-secondary btn-sm">
            View Storefront
          </Link>
          {isAdmin && (
            <button type="button" className="btn btn-amber btn-sm" onClick={openNewProductModal}>
              <Plus size={15} /> Add Product
            </button>
          )}
        </div>
      </div>

      <div className="admin-layout">
        {/* Sidebar */}
        <aside className="admin-sidebar" aria-label="Admin Sections">
          <div style={{ padding: '6px 10px 14px', borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: 10 }}>
            <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94a3b8' }}>
              Operations Console
            </div>
            <strong style={{ fontSize: 14, color: '#fff' }}>{user?.displayName || 'Setup Mode'}</strong>
          </div>

          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setTab('overview')}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
              <BarChart3 size={16} /> Overview & KPIs
            </span>
          </button>

          <button
            type="button"
            id="admin-tab-orders"
            className={`admin-nav-item ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setTab('orders')}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
              <Package size={16} /> Process Orders
            </span>
            <span className="admin-nav-count">{analytics.pendingCount}</span>
          </button>

          <button
            type="button"
            id="admin-tab-inventory"
            className={`admin-nav-item ${activeTab === 'inventory' ? 'active' : ''}`}
            onClick={() => setTab('inventory')}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
              <Box size={16} /> Products & Stock
            </span>
            <span className="admin-nav-count">{products.length}</span>
          </button>

          <button
            type="button"
            id="admin-tab-coupons"
            className={`admin-nav-item ${activeTab === 'coupons' ? 'active' : ''}`}
            onClick={() => setTab('coupons')}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
              <Tag size={16} /> Coupons & Deals
            </span>
            <span className="admin-nav-count">{coupons.length}</span>
          </button>

          <button
            type="button"
            id="admin-tab-customers"
            className={`admin-nav-item ${activeTab === 'customers' ? 'active' : ''}`}
            onClick={() => setTab('customers')}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
              <Users size={16} /> Customers & Roles
            </span>
            <span className="admin-nav-count">{users.length}</span>
          </button>

          <button
            type="button"
            id="admin-tab-cloud"
            className={`admin-nav-item ${activeTab === 'cloud' ? 'active' : ''}`}
            onClick={() => setTab('cloud')}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
              <Cloud size={16} /> Firebase Cloud
            </span>
            <span
              className="admin-nav-count"
              style={{ background: isFirebaseConnected ? '#059669' : '#d97706' }}
            >
              {isFirebaseConnected ? 'LIVE' : 'DEMO'}
            </span>
          </button>
        </aside>

        {/* Main Content Area */}
        <div style={{ minWidth: 0 }}>
          {/* ==================== OVERVIEW TAB ==================== */}
          {activeTab === 'overview' && (
            <>
              <div className="kpi-grid">
                <div className="kpi-card">
                  <div className="kpi-label">
                    Gross Revenue <DollarSign size={16} color="var(--electric-600)" />
                  </div>
                  <div className="kpi-value">{formatUSD(analytics.revenue)}</div>
                  <div className="kpi-sub">Avg. Order Value: {formatUSD(analytics.aov)}</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">
                    Total Orders <Package size={16} color="var(--electric-600)" />
                  </div>
                  <div className="kpi-value">{analytics.totalOrders}</div>
                  <div className="kpi-sub">
                    {analytics.statusCounts['Delivered'] || 0} delivered · {analytics.statusCounts['Shipped'] || 0} in transit
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">
                    Awaiting Fulfillment <Truck size={16} color="var(--amber-500)" />
                  </div>
                  <div className="kpi-value" style={{ color: 'var(--amber-600)' }}>
                    {analytics.pendingCount}
                  </div>
                  <div className="kpi-sub">Pending, Confirmed & Packed orders</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">
                    Low Stock Alerts <AlertTriangle size={16} color="var(--danger-600)" />
                  </div>
                  <div className="kpi-value" style={{ color: analytics.lowStockCount > 0 ? 'var(--danger-600)' : 'var(--success-600)' }}>
                    {analytics.lowStockCount}
                  </div>
                  <div className="kpi-sub">SKUs with 8 or fewer units left</div>
                </div>
              </div>

              <div className="form-grid-2" style={{ marginBottom: 22 }}>
                {/* Revenue by Department */}
                <div className="panel-card">
                  <h3 style={{ fontSize: 16, marginBottom: 14 }}>Revenue by Electronics Department</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                    {CATEGORIES.map((cat) => {
                      const val = analytics.revByCategory[cat.id] || 0
                      const maxVal = Math.max(1, ...Object.values(analytics.revByCategory))
                      const pct = Math.round((val / maxVal) * 100)
                      return (
                        <div key={cat.id}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                            <span style={{ fontWeight: 600 }}>{cat.shortName}</span>
                            <span className="mono">{formatUSD(val)}</span>
                          </div>
                          <div style={{ height: 8, background: 'var(--surface-page)', borderRadius: 4, overflow: 'hidden' }}>
                            <div
                              style={{
                                width: `${pct}%`,
                                height: '100%',
                                background: 'var(--electric-600)',
                                borderRadius: 4,
                              }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Order Pipeline Breakdown */}
                <div className="panel-card">
                  <h3 style={{ fontSize: 16, marginBottom: 14 }}>Fulfillment Pipeline Status</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    {ALL_ORDER_STATUSES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          setOrderStatusFilter(st)
                          setTab('orders')
                        }}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '10px 12px',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border-subtle)',
                          background: 'var(--surface-subtle)',
                        }}
                      >
                        <span className={getStatusBadgeClass(st)}>{st}</span>
                        <strong className="mono" style={{ fontSize: 16 }}>
                          {analytics.statusCounts[st] || 0}
                        </strong>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recent Orders Action Queue */}
              <div className="panel-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <h3 style={{ fontSize: 16 }}>Recent Orders Queue</h3>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setTab('orders')}>
                    Manage All Orders <ArrowRight size={14} />
                  </button>
                </div>

                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Items</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Quick Process</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.slice(0, 6).map((ord) => {
                        const nextStatus = getNextOrderStatus(ord.status)
                        return (
                          <tr key={ord.id}>
                            <td className="mono" style={{ fontWeight: 700 }}>{ord.id}</td>
                            <td>
                              <div style={{ fontWeight: 600 }}>{ord.customerName}</div>
                              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{ord.customerEmail}</div>
                            </td>
                            <td>{ord.items.reduce((s, i) => s + i.quantity, 0)} unit(s)</td>
                            <td className="mono" style={{ fontWeight: 700 }}>{formatUSD(ord.total)}</td>
                            <td>
                              <span className={getStatusBadgeClass(ord.status)}>{ord.status}</span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: 6 }}>
                                {nextStatus && (
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() => handleQuickAdvance(ord)}
                                  >
                                    → {nextStatus}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => openOrderProcessor(ord)}
                                >
                                  Process
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ==================== ORDERS PROCESSING TAB ==================== */}
          {activeTab === 'orders' && (
            <div className="panel-card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                  marginBottom: 16,
                }}
              >
                <div>
                  <h2 style={{ fontSize: 19 }}>Order Processing Center</h2>
                  <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                    Confirm payments, pack items, assign carrier tracking, and handle returns/refunds.
                  </p>
                </div>
                <div style={{ position: 'relative', minWidth: 260 }}>
                  <Search
                    size={15}
                    style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }}
                  />
                  <input
                    className="input"
                    style={{ paddingLeft: 34 }}
                    placeholder="Search Order #, customer, email..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                  />
                </div>
              </div>

              {/* Status Filter Pills */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
                {(['All', ...ALL_ORDER_STATUSES] as const).map((st) => {
                  const count = st === 'All' ? orders.length : analytics.statusCounts[st] || 0
                  return (
                    <button
                      key={st}
                      type="button"
                      className={`btn btn-sm ${orderStatusFilter === st ? 'btn-navy' : 'btn-secondary'}`}
                      onClick={() => setOrderStatusFilter(st)}
                    >
                      {st} ({count})
                    </button>
                  )
                })}
              </div>

              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Date</th>
                      <th>Customer</th>
                      <th>Shipping</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--ink-muted)' }}>
                          No orders match this filter.
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((ord) => {
                        const next = getNextOrderStatus(ord.status)
                        return (
                          <tr key={ord.id}>
                            <td>
                              <div className="mono" style={{ fontWeight: 700 }}>{ord.id}</div>
                              {ord.trackingNumber && (
                                <div className="mono" style={{ fontSize: 11, color: 'var(--electric-600)' }}>
                                  {ord.trackingNumber}
                                </div>
                              )}
                            </td>
                            <td style={{ fontSize: 12.5 }}>{formatDateShort(ord.createdAt)}</td>
                            <td>
                              <div style={{ fontWeight: 600 }}>{ord.customerName}</div>
                              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{ord.customerEmail}</div>
                            </td>
                            <td style={{ fontSize: 12.5 }}>
                              {ord.shippingAddress.city}, {ord.shippingAddress.state}
                              <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                                {ord.deliverySpeed.toUpperCase()}
                              </div>
                            </td>
                            <td className="mono" style={{ fontWeight: 700 }}>{formatUSD(ord.total)}</td>
                            <td>
                              <span className={getStatusBadgeClass(ord.status)}>{ord.status}</span>
                              {ord.returnRequested && (
                                <div style={{ fontSize: 11, color: '#dc2626', fontWeight: 700, marginTop: 3 }}>
                                  Return Requested
                                </div>
                              )}
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                {next && (
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() => handleQuickAdvance(ord)}
                                  >
                                    → {next}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => openOrderProcessor(ord)}
                                >
                                  Inspect / Edit
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== INVENTORY TAB ==================== */}
          {activeTab === 'inventory' && (
            <div className="panel-card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                  marginBottom: 16,
                }}
              >
                <div>
                  <h2 style={{ fontSize: 19 }}>Products & Inventory Management</h2>
                  <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                    Add electronics, edit pricing/deals, and restock low inventory SKUs in real time.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                  <input
                    className="input"
                    style={{ width: 220 }}
                    placeholder="Search SKU, name, brand..."
                    value={invSearch}
                    onChange={(e) => setInvSearch(e.target.value)}
                  />
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={lowStockOnly}
                      onChange={(e) => setLowStockOnly(e.target.checked)}
                    />
                    Low Stock Only
                  </label>
                  <button type="button" className="btn btn-amber btn-sm" onClick={openNewProductModal}>
                    <Plus size={15} /> New Product
                  </button>
                </div>
              </div>

              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>SKU / Dept</th>
                      <th>Price (USD)</th>
                      <th>Stock</th>
                      <th>Deal</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <img
                              src={p.image}
                              alt={p.name}
                              style={{ width: 44, height: 44, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }}
                            />
                            <div style={{ maxWidth: 280 }}>
                              <div style={{ fontWeight: 600, fontSize: 13 }}>{p.name}</div>
                              <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{p.brand}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="mono" style={{ fontSize: 12 }}>{p.sku}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{p.category}</div>
                        </td>
                        <td>
                          <div className="mono" style={{ fontWeight: 700 }}>{formatUSD(p.price)}</div>
                          {p.originalPrice && p.originalPrice > p.price && (
                            <div className="mono" style={{ fontSize: 11.5, color: 'var(--ink-muted)', textDecoration: 'line-through' }}>
                              {formatUSD(p.originalPrice)}
                            </div>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span
                              className={`mono ${
                                p.stock === 0 ? 'stock-out' : p.stock <= 8 ? 'stock-low' : 'stock-ok'
                              }`}
                            >
                              {p.stock}
                            </span>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '3px 7px', fontSize: 11.5 }}
                              onClick={() => saveProduct({ ...p, stock: p.stock + 10 })}
                              title="Quick restock +10"
                            >
                              +10
                            </button>
                          </div>
                        </td>
                        <td>
                          <button
                            type="button"
                            className={`btn btn-sm ${p.isDeal ? 'btn-amber' : 'btn-secondary'}`}
                            style={{ padding: '4px 9px', fontSize: 11.5 }}
                            onClick={() => saveProduct({ ...p, isDeal: !p.isDeal })}
                          >
                            {p.isDeal ? 'Active Deal' : 'Standard'}
                          </button>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Edit Product"
                              onClick={() => {
                                setEditingProduct({ ...p })
                                setProductModalOpen(true)
                              }}
                            >
                              <Edit3 size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              style={{ color: 'var(--danger-600)' }}
                              title="Delete Product"
                              onClick={() => deleteProduct(p.id)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== COUPONS TAB ==================== */}
          {activeTab === 'coupons' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div className="panel-card">
                <h2 style={{ fontSize: 18, marginBottom: 14 }}>Create New Promo Code</h2>
                <form onSubmit={handleCreateCoupon} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="form-grid-3">
                    <div className="field">
                      <label>Code *</label>
                      <input
                        className="input mono"
                        required
                        placeholder="WINTER15"
                        value={newCoupon.code}
                        onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                      />
                    </div>
                    <div className="field">
                      <label>Discount Type</label>
                      <select
                        className="select"
                        value={newCoupon.discountType}
                        onChange={(e) =>
                          setNewCoupon({
                            ...newCoupon,
                            discountType: e.target.value as Coupon['discountType'],
                          })
                        }
                      >
                        <option value="percent">Percentage (%)</option>
                        <option value="fixed">Fixed USD ($)</option>
                        <option value="shipping">Free Express Shipping</option>
                      </select>
                    </div>
                    <div className="field">
                      <label>Value ({newCoupon.discountType === 'percent' ? '%' : '$'})</label>
                      <input
                        type="number"
                        className="input mono"
                        min={0}
                        disabled={newCoupon.discountType === 'shipping'}
                        value={newCoupon.value}
                        onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div className="form-grid-2">
                    <div className="field">
                      <label>Description</label>
                      <input
                        className="input"
                        placeholder="15% off winter hardware upgrade"
                        value={newCoupon.description}
                        onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>Minimum Subtotal ($ USD)</label>
                      <input
                        type="number"
                        className="input mono"
                        min={0}
                        value={newCoupon.minOrderAmount}
                        onChange={(e) =>
                          setNewCoupon({ ...newCoupon, minOrderAmount: Number(e.target.value) })
                        }
                      />
                    </div>
                  </div>
                  <div>
                    <button type="submit" className="btn btn-amber">
                      <Plus size={15} /> Create Promo Code
                    </button>
                  </div>
                </form>
              </div>

              <div className="panel-card">
                <h3 style={{ fontSize: 17, marginBottom: 14 }}>Active & Scheduled Coupons</h3>
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Offer</th>
                        <th>Min Order</th>
                        <th>Uses</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {coupons.map((c) => (
                        <tr key={c.id}>
                          <td className="mono" style={{ fontWeight: 700, color: 'var(--electric-600)' }}>
                            {c.code}
                          </td>
                          <td>{c.description}</td>
                          <td className="mono">{formatUSD(c.minOrderAmount)}</td>
                          <td className="mono">{c.usageCount}</td>
                          <td>
                            <button
                              type="button"
                              className={`status-pill ${c.active ? 'status-delivered' : 'status-refunded'}`}
                              style={{ border: 'none' }}
                              onClick={() => saveCoupon({ ...c, active: !c.active })}
                            >
                              {c.active ? 'Active' : 'Paused'}
                            </button>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="icon-btn"
                              style={{ color: 'var(--danger-600)' }}
                              onClick={() => deleteCoupon(c.id)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================== CUSTOMERS TAB ==================== */}
          {activeTab === 'customers' && (
            <div className="panel-card">
              <h2 style={{ fontSize: 19, marginBottom: 4 }}>Customers & Role Management</h2>
              <p style={{ fontSize: 13, color: 'var(--ink-muted)', marginBottom: 16 }}>
                Inspect registered accounts, lifetime spend, and grant or revoke Admin access.
              </p>

              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Email</th>
                      <th>Orders</th>
                      <th>Lifetime Spend</th>
                      <th>Role</th>
                      <th>Access</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => {
                      const userOrders = orders.filter((o) => o.userId === u.uid && o.status !== 'Cancelled')
                      const spend = userOrders.reduce((s, o) => s + o.total, 0)
                      return (
                        <tr key={u.uid}>
                          <td style={{ fontWeight: 600 }}>{u.displayName}</td>
                          <td className="mono" style={{ fontSize: 12.5 }}>{u.email}</td>
                          <td className="mono">{userOrders.length}</td>
                          <td className="mono" style={{ fontWeight: 700 }}>{formatUSD(spend)}</td>
                          <td>
                            <span
                              className={`status-pill ${
                                u.role === 'admin' ? 'status-confirmed' : 'status-refunded'
                              }`}
                            >
                              {u.role.toUpperCase()}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              disabled={u.uid === user?.uid}
                              onClick={() =>
                                updateUserRole(u.uid, u.role === 'admin' ? 'customer' : 'admin')
                              }
                            >
                              {u.role === 'admin' ? 'Demote to Customer' : 'Make Admin'}
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== FIREBASE CLOUD SETUP TAB ==================== */}
          {activeTab === 'cloud' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div className="panel-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
                  <div>
                    <h2 style={{ fontSize: 19, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Cloud size={20} color="var(--electric-600)" /> Firebase Spark Free-Tier Connection
                    </h2>
                    <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', marginTop: 3 }}>
                      Connect Firebase Auth & Firestore for free multi-device accounts and real-time shared order processing on GitHub Pages.
                    </p>
                  </div>
                  <span
                    className={`status-pill ${isFirebaseConnected ? 'status-delivered' : 'status-pending'}`}
                    style={{ fontSize: 13, padding: '6px 14px' }}
                  >
                    {isFirebaseConnected
                      ? `Connected: ${firebaseProjectId} (${firebaseConfigSource})`
                      : 'Currently in Local Demo Mode'}
                  </span>
                </div>

                {isFirebaseConnected && (
                  <div
                    style={{
                      padding: 16,
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--success-50)',
                      border: '1px solid #a7f3d0',
                      marginBottom: 18,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 12,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <CheckCircle2 size={20} color="#059669" />
                      <div>
                        <strong style={{ color: '#065f46' }}>Live Firebase Auth & Firestore Active</strong>
                        <div style={{ fontSize: 12.5, color: '#047857' }}>
                          Need to populate your new Firestore database with our 14 VoltEdge electronics & promo codes?
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={seeding}
                      onClick={async () => {
                        setSeeding(true)
                        try {
                          await seedFirestoreCatalog()
                        } catch (err) {
                          notify('error', 'Seed failed', err instanceof Error ? err.message : 'Check Firestore rules.')
                        } finally {
                          setSeeding(false)
                        }
                      }}
                    >
                      {seeding ? 'Seeding…' : 'Seed Starter Catalog to Firestore'}
                    </button>
                  </div>
                )}

                <div style={{ background: 'var(--surface-subtle)', padding: 16, borderRadius: 'var(--radius-md)', marginBottom: 18 }}>
                  <h4 style={{ fontSize: 14, marginBottom: 8 }}>3-Step Free Setup for GitHub Pages</h4>
                  <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: 'var(--ink-secondary)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <li>
                      Create a free project at <strong>console.firebase.google.com</strong> (Spark Plan — $0), enable{' '}
                      <strong>Authentication (Email/Password & Google)</strong> and <strong>Firestore Database</strong>, and add your GitHub Pages domain to Auth → Authorized Domains.
                    </li>
                    <li>
                      Copy the security rules from <code className="mono">firestore.rules</code> in this repo into Firebase Console → Firestore → Rules.
                    </li>
                    <li>
                      Add your Web App config values as GitHub Repository Variables (<code className="mono">VITE_FIREBASE_API_KEY</code>, <code className="mono">VITE_FIREBASE_AUTH_DOMAIN</code>, <code className="mono">VITE_FIREBASE_PROJECT_ID</code>, <code className="mono">VITE_FIREBASE_STORAGE_BUCKET</code>, <code className="mono">VITE_FIREBASE_MESSAGING_SENDER_ID</code>, <code className="mono">VITE_FIREBASE_APP_ID</code>, and <code className="mono">VITE_ADMIN_EMAILS</code>) under <strong>Settings → Secrets and variables → Actions → Variables</strong> — or test right below in this browser!
                    </li>
                  </ol>
                </div>

                {/* Browser Runtime Firebase Config Form */}
                <form onSubmit={handleSaveFirebaseConfig} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <h4 style={{ fontSize: 14 }}>Quick-Connect Firebase Config (This Browser)</h4>
                  <div className="form-grid-2">
                    <div className="field">
                      <label>API Key</label>
                      <input
                        className="input mono"
                        placeholder="AIzaSy..."
                        value={fbForm.apiKey}
                        onChange={(e) => setFbForm({ ...fbForm, apiKey: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>Auth Domain</label>
                      <input
                        className="input mono"
                        placeholder="your-app.firebaseapp.com"
                        value={fbForm.authDomain}
                        onChange={(e) => setFbForm({ ...fbForm, authDomain: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>Project ID</label>
                      <input
                        className="input mono"
                        placeholder="your-app-id"
                        value={fbForm.projectId}
                        onChange={(e) => setFbForm({ ...fbForm, projectId: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>App ID</label>
                      <input
                        className="input mono"
                        placeholder="1:123456:web:abcdef"
                        value={fbForm.appId}
                        onChange={(e) => setFbForm({ ...fbForm, appId: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>Storage Bucket (Optional)</label>
                      <input
                        className="input mono"
                        placeholder="your-app.firebasestorage.app"
                        value={fbForm.storageBucket}
                        onChange={(e) => setFbForm({ ...fbForm, storageBucket: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>Messaging Sender ID (Optional)</label>
                      <input
                        className="input mono"
                        placeholder="1234567890"
                        value={fbForm.messagingSenderId}
                        onChange={(e) => setFbForm({ ...fbForm, messagingSenderId: e.target.value })}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
                    <button type="submit" className="btn btn-primary">
                      Save & Connect Firebase
                    </button>
                    {firebaseConfigSource === 'runtime' && (
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => {
                          clearRuntimeFirebaseConfig()
                          window.location.reload()
                        }}
                      >
                        Disconnect Runtime Config
                      </button>
                    )}
                    {!isFirebaseConnected && (
                      <button type="button" className="btn btn-secondary" onClick={resetDemoData}>
                        <RefreshCw size={14} /> Reset Demo Catalog & Orders
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ==================== ORDER PROCESSING MODAL ==================== */}
      {selectedOrder && (
        <div className="modal-backdrop" onClick={() => setSelectedOrder(null)}>
          <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  Process Order <span className="mono">{selectedOrder.id}</span>
                  <span className={getStatusBadgeClass(selectedOrder.status)}>{selectedOrder.status}</span>
                </h3>
                <p style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                  Placed {formatDateTime(selectedOrder.createdAt)} · Customer: {selectedOrder.customerName} (
                  {selectedOrder.customerEmail})
                </p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setSelectedOrder(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="form-grid-2" style={{ marginBottom: 20 }}>
              {/* Left: Items & Address */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ background: 'var(--surface-subtle)', padding: 14, borderRadius: 'var(--radius-sm)' }}>
                  <h4 style={{ fontSize: 13.5, marginBottom: 6 }}>Ship-To Destination</h4>
                  <div style={{ fontSize: 13 }}>
                    <strong>{selectedOrder.shippingAddress.fullName}</strong>
                    <div>
                      {selectedOrder.shippingAddress.street}
                      {selectedOrder.shippingAddress.apt ? `, ${selectedOrder.shippingAddress.apt}` : ''}
                    </div>
                    <div>
                      {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state}{' '}
                      {selectedOrder.shippingAddress.zipCode}
                    </div>
                    <div style={{ color: 'var(--ink-muted)' }}>{selectedOrder.shippingAddress.phone}</div>
                  </div>
                </div>

                <div>
                  <h4 style={{ fontSize: 13.5, marginBottom: 8 }}>Ordered Hardware ({selectedOrder.items.length})</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {selectedOrder.items.map((item, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: 10,
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 'var(--radius-sm)',
                        }}
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          style={{ width: 46, height: 46, borderRadius: 6, objectFit: 'cover' }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 13, fontWeight: 600 }}>{item.name}</div>
                          <div className="mono" style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                            SKU: {item.sku} · Qty {item.quantity} × {formatUSD(item.unitPrice)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ background: 'var(--surface-subtle)', padding: 12, borderRadius: 'var(--radius-sm)', fontSize: 13 }}>
                  <div className="summary-row">
                    <span>Subtotal + Protection</span>
                    <span className="mono">{formatUSD(selectedOrder.subtotal + selectedOrder.protectionTotal)}</span>
                  </div>
                  {selectedOrder.discountTotal > 0 && (
                    <div className="summary-row">
                      <span>Discount ({selectedOrder.couponCode})</span>
                      <span className="mono">-{formatUSD(selectedOrder.discountTotal)}</span>
                    </div>
                  )}
                  <div className="summary-row">
                    <span>Shipping + Tax</span>
                    <span className="mono">{formatUSD(selectedOrder.shippingCost + selectedOrder.taxTotal)}</span>
                  </div>
                  <div className="summary-total" style={{ fontSize: 16 }}>
                    <span>Order Total</span>
                    <span className="mono">{formatUSD(selectedOrder.total)}</span>
                  </div>
                </div>
              </div>

              {/* Right: Fulfillment Workflow Form */}
              <form onSubmit={handleSaveOrderProcess} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="field">
                  <label>Fulfillment Status</label>
                  <select
                    id="admin-order-status-select"
                    className="select"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                  >
                    {ALL_ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label>Shipping Carrier</label>
                  <select
                    className="select"
                    value={editCarrier}
                    onChange={(e) => setEditCarrier(e.target.value)}
                  >
                    <option value="VoltExpress Air">VoltExpress Air</option>
                    <option value="UPS Next Day Air">UPS Next Day Air</option>
                    <option value="FedEx Express">FedEx Express</option>
                    <option value="USPS Priority">USPS Priority</option>
                  </select>
                </div>

                <div className="field">
                  <label>Tracking Number</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="input mono"
                      placeholder="e.g. VEX9948271630US"
                      value={editTracking}
                      onChange={(e) => setEditTracking(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        setEditTracking(`VEX${Math.floor(1000000000 + Math.random() * 9000000000)}US`)
                      }
                    >
                      Generate
                    </button>
                  </div>
                </div>

                <div className="field">
                  <label>Customer Timeline Update Note</label>
                  <input
                    className="input"
                    placeholder="e.g. Dispatched from Reno Hub, signature required"
                    value={editTimelineNote}
                    onChange={(e) => setEditTimelineNote(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label>Internal Warehouse / Admin Notes</label>
                  <textarea
                    className="textarea"
                    style={{ minHeight: 68 }}
                    placeholder="Internal handling notes..."
                    value={editAdminNotes}
                    onChange={(e) => setEditAdminNotes(e.target.value)}
                  />
                </div>

                {selectedOrder.returnRequested && (
                  <div
                    style={{
                      padding: 10,
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--warning-50)',
                      border: '1px solid #fde68a',
                      fontSize: 12.5,
                    }}
                  >
                    <strong>Customer Return Request:</strong> "{selectedOrder.returnReason}". Set status to{' '}
                    <strong>Refunded</strong> to approve and automatically restock inventory.
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 6 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setSelectedOrder(null)}>
                    Cancel
                  </button>
                  <button type="submit" id="admin-save-order-btn" className="btn btn-amber">
                    Save Order Update
                  </button>
                </div>
              </form>
            </div>

            {/* Order Audit Timeline */}
            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 14 }}>
              <h4 style={{ fontSize: 13.5, marginBottom: 8 }}>Fulfillment Audit Timeline</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5 }}>
                {[...selectedOrder.timeline].reverse().map((ev, i) => (
                  <div key={i} style={{ display: 'flex', gap: 10 }}>
                    <span className="mono" style={{ color: 'var(--ink-muted)', minWidth: 145 }}>
                      {formatDateTime(ev.timestamp)}
                    </span>
                    <span className={getStatusBadgeClass(ev.status)}>{ev.status}</span>
                    <span>
                      {ev.note} {ev.actor ? `— ${ev.actor}` : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== ADD / EDIT PRODUCT MODAL ==================== */}
      {productModalOpen && editingProduct && (
        <div className="modal-backdrop" onClick={() => setProductModalOpen(false)}>
          <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{products.some((p) => p.id === editingProduct.id) ? 'Edit Product' : 'Add New Electronics Product'}</h3>
              <button type="button" className="icon-btn" onClick={() => setProductModalOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProductModal} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-grid-2">
                <div className="field">
                  <label>Product Name *</label>
                  <input
                    className="input"
                    required
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Brand *</label>
                  <input
                    className="input"
                    required
                    value={editingProduct.brand}
                    onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid-3">
                <div className="field">
                  <label>SKU *</label>
                  <input
                    className="input mono"
                    required
                    value={editingProduct.sku}
                    onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Department</label>
                  <select
                    className="select"
                    value={editingProduct.category}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, category: e.target.value as CategoryId })
                    }
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Studio Image Preset</label>
                  <select
                    className="select"
                    value={editingProduct.image}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        image: e.target.value,
                        gallery: [e.target.value],
                      })
                    }
                  >
                    {STUDIO_IMAGES.map((img) => (
                      <option key={img.value} value={img.value}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-grid-3">
                <div className="field">
                  <label>Sale Price ($ USD) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    className="input mono"
                    required
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, price: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="field">
                  <label>Original List Price ($ USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="input mono"
                    value={editingProduct.originalPrice || ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        originalPrice: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                  />
                </div>
                <div className="field">
                  <label>Inventory Stock *</label>
                  <input
                    type="number"
                    min="0"
                    className="input mono"
                    required
                    value={editingProduct.stock}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })
                    }
                  />
                </div>
              </div>

              <div className="field">
                <label>Short Description</label>
                <textarea
                  className="textarea"
                  value={editingProduct.shortDescription}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, shortDescription: e.target.value })
                  }
                />
              </div>

              <div style={{ display: 'flex', gap: 20 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13.5, fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(editingProduct.isDeal)}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        isDeal: e.target.checked,
                        dealClaimedPercent: e.target.checked ? editingProduct.dealClaimedPercent ?? 45 : undefined,
                      })
                    }
                  />
                  Feature in Today's Lightning Deals
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13.5, fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(editingProduct.featured)}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, featured: e.target.checked })
                    }
                  />
                  Feature on Homepage Best Sellers
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setProductModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-amber">
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
