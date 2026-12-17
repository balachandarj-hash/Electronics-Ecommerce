import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronDown,
  Flame,
  Heart,
  LogOut,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  ShoppingCart,
  User,
  X,
  Zap,
} from 'lucide-react'
import { CATEGORIES } from '../data/seedData'
import { useStore } from '../context/StoreContext'
import { formatUSD } from '../utils/format'

export const Header: React.FC = () => {
  const {
    user,
    isAdmin,
    products,
    cartCount,
    wishlist,
    deliveryLocation,
    setDeliveryLocation,
    isFirebaseConnected,
    logout,
  } = useStore()

  const navigate = useNavigate()
  const location = useLocation()

  const [searchQuery, setSearchQuery] = useState('')
  const [searchCategory, setSearchCategory] = useState('all')
  const [searchOpen, setSearchOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [locModalOpen, setLocModalOpen] = useState(false)
  const [locInput, setLocInput] = useState(deliveryLocation)

  const searchRef = useRef<HTMLDivElement>(null)
  const accountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false)
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return []
    return products
      .filter((p) => {
        if (searchCategory !== 'all' && p.category !== searchCategory) return false
        return (
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        )
      })
      .slice(0, 6)
  }, [products, searchQuery, searchCategory])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setSearchOpen(false)
    const params = new URLSearchParams()
    if (searchQuery.trim()) params.set('q', searchQuery.trim())
    if (searchCategory !== 'all') params.set('category', searchCategory)
    navigate(`/catalog?${params.toString()}`)
  }

  const handleSaveLocation = (e: React.FormEvent) => {
    e.preventDefault()
    if (locInput.trim()) {
      setDeliveryLocation(locInput.trim())
    }
    setLocModalOpen(false)
  }

  return (
    <>
      <header className="site-header">
        <div className="header-top">
          <div className="container header-top-inner">
            {/* Brand Logo */}
            <Link to="/" className="brand-logo" id="nav-brand-logo" aria-label="VoltEdge Electronics Home">
              <div className="brand-mark">
                <Zap size={20} fill="currentColor" strokeWidth={2.2} />
              </div>
              <div className="brand-wordmark">
                <span className="brand-name">
                  Volt<span>Edge</span>
                </span>
                <span className="brand-sub">Electronics</span>
              </div>
            </Link>

            {/* Deliver-To Selector */}
            <button
              type="button"
              className="deliver-btn"
              id="nav-deliver-btn"
              onClick={() => {
                setLocInput(deliveryLocation)
                setLocModalOpen(true)
              }}
            >
              <MapPin size={17} color="#FF9900" />
              <div>
                <span className="deliver-label">Deliver to</span>
                <span className="deliver-value">{deliveryLocation}</span>
              </div>
            </button>

            {/* Category-Scoped Search with Autocomplete */}
            <div className="header-search-wrap" ref={searchRef}>
              <form className="header-search-form" onSubmit={handleSearchSubmit}>
                <select
                  aria-label="Search department"
                  className="search-cat-select"
                  id="nav-search-category"
                  value={searchCategory}
                  onChange={(e) => setSearchCategory(e.target.value)}
                >
                  <option value="all">All Electronics</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.shortName}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  id="nav-search-input"
                  className="search-input"
                  placeholder="Search laptops, 4K OLED monitors, headphones, GPUs, SKUs..."
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setSearchOpen(true)
                  }}
                />
                <button type="submit" className="search-submit" id="nav-search-submit" aria-label="Search">
                  <Search size={19} strokeWidth={2.4} />
                </button>
              </form>

              {searchOpen && suggestions.length > 0 && (
                <div className="search-dropdown" role="listbox">
                  {suggestions.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="search-dropdown-item"
                      onClick={() => {
                        setSearchOpen(false)
                        navigate(`/product/${item.id}`)
                      }}
                    >
                      <img src={item.image} alt={item.name} className="search-dropdown-thumb" />
                      <div className="search-dropdown-meta">
                        <div className="search-dropdown-title">{item.name}</div>
                        <div className="search-dropdown-sub">
                          {item.brand} · {item.rating.toFixed(1)}★ ({item.reviewCount})
                        </div>
                      </div>
                      <span className="search-dropdown-price">{formatUSD(item.price)}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    className="search-dropdown-item"
                    style={{ justifyContent: 'center', color: 'var(--electric-600)', fontWeight: 600 }}
                    onClick={handleSearchSubmit}
                  >
                    See all results for "{searchQuery}"
                  </button>
                </div>
              )}
            </div>

            {/* Right Header Actions */}
            <div className="header-actions">
              {/* Account & Lists Dropdown */}
              <div className="dropdown-anchor" ref={accountRef}>
                <button
                  type="button"
                  id="nav-account-btn"
                  className="header-nav-btn"
                  onClick={() => setAccountOpen((o) => !o)}
                >
                  <span className="small-line">
                    {user ? `Hello, ${user.displayName.split(' ')[0]}` : 'Hello, Sign in'}
                  </span>
                  <span className="bold-line">
                    Account & Lists <ChevronDown size={14} />
                  </span>
                </button>

                {accountOpen && (
                  <div className="dropdown-menu">
                    {user ? (
                      <>
                        <div className="dropdown-header">
                          <strong>{user.displayName}</strong>
                          <span>
                            {user.email} · {user.role === 'admin' ? 'Admin' : 'Member'}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="dropdown-item"
                          onClick={() => {
                            setAccountOpen(false)
                            navigate('/account')
                          }}
                        >
                          <User size={16} /> My Profile & Addresses
                        </button>
                        <button
                          type="button"
                          className="dropdown-item"
                          onClick={() => {
                            setAccountOpen(false)
                            navigate('/account?tab=orders')
                          }}
                        >
                          <Package size={16} /> Orders & Tracking
                        </button>
                        <button
                          type="button"
                          className="dropdown-item"
                          onClick={() => {
                            setAccountOpen(false)
                            navigate('/account?tab=wishlist')
                          }}
                        >
                          <Heart size={16} /> Wishlist ({wishlist.length})
                        </button>
                        {isAdmin && (
                          <>
                            <div className="dropdown-divider" />
                            <button
                              type="button"
                              className="dropdown-item"
                              style={{ color: 'var(--electric-600)', fontWeight: 700 }}
                              onClick={() => {
                                setAccountOpen(false)
                                navigate('/admin')
                              }}
                            >
                              <ShieldCheck size={16} /> Admin Order Dashboard
                            </button>
                          </>
                        )}
                        <div className="dropdown-divider" />
                        <button
                          type="button"
                          className="dropdown-item"
                          style={{ color: 'var(--danger-600)' }}
                          onClick={() => {
                            setAccountOpen(false)
                            logout()
                          }}
                        >
                          <LogOut size={16} /> Sign Out
                        </button>
                      </>
                    ) : (
                      <>
                        <div style={{ padding: '8px 10px 10px' }}>
                          <button
                            type="button"
                            className="btn btn-amber btn-full btn-sm"
                            onClick={() => {
                              setAccountOpen(false)
                              navigate('/auth')
                            }}
                          >
                            Sign In / Create Account
                          </button>
                        </div>
                        <div className="dropdown-divider" />
                        <button
                          type="button"
                          className="dropdown-item"
                          onClick={() => {
                            setAccountOpen(false)
                            navigate('/admin')
                          }}
                        >
                          <ShieldCheck size={16} /> Admin Portal Login
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Orders Shortcut */}
              <Link to="/account?tab=orders" className="header-nav-btn" id="nav-orders-link">
                <span className="small-line">Returns</span>
                <span className="bold-line">& Orders</span>
              </Link>

              {/* Cart */}
              <Link to="/cart" className="header-cart-btn" id="nav-cart-link" aria-label="Shopping Cart">
                <span className="cart-icon-wrap">
                  <ShoppingCart size={21} />
                  <span className="cart-badge" id="nav-cart-count">
                    {cartCount}
                  </span>
                </span>
                <span>Cart</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Sub-Navigation Bar */}
        <div className="header-subnav">
          <div className="container subnav-inner">
            <nav className="subnav-links" aria-label="Electronics Departments">
              <Link
                to="/catalog"
                className={`subnav-link ${location.pathname === '/catalog' && !location.search ? 'active' : ''}`}
              >
                All Products
              </Link>
              <Link to="/catalog?deals=true" className="subnav-link deal-link">
                <Flame size={14} /> Today's Deals
              </Link>
              {CATEGORIES.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/catalog?category=${cat.id}`}
                  className={`subnav-link ${location.search.includes(`category=${cat.id}`) ? 'active' : ''}`}
                >
                  {cat.shortName}
                </Link>
              ))}
            </nav>

            <div className="subnav-right">
              <Link
                to="/admin?tab=cloud"
                className={`cloud-pill ${isFirebaseConnected ? 'live' : ''}`}
                title={
                  isFirebaseConnected
                    ? 'Connected to live Firebase Auth & Firestore'
                    : 'Running in local browser storage demo mode — click to configure free Firebase Spark'
                }
              >
                <span className="dot" />
                {isFirebaseConnected ? 'Firebase Live' : 'Demo Mode'}
              </Link>
              <Link to="/admin" className="admin-nav-chip" id="nav-admin-portal">
                <ShieldCheck size={14} />
                Admin Dashboard
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Deliver-To Modal */}
      {locModalOpen && (
        <div className="modal-backdrop" onClick={() => setLocModalOpen(false)}>
          <div className="modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Choose Your Delivery Location</h3>
              <button type="button" className="icon-btn" onClick={() => setLocModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <p style={{ color: 'var(--ink-muted)', marginBottom: 16 }}>
              Enter your US city and ZIP code to see accurate VoltFast 2-day and Next-Day Air delivery dates.
            </p>
            <form onSubmit={handleSaveLocation} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="field">
                <label htmlFor="deliver-location-input">City & ZIP Code</label>
                <input
                  id="deliver-location-input"
                  className="input"
                  value={locInput}
                  onChange={(e) => setLocInput(e.target.value)}
                  placeholder="e.g., Seattle 98109"
                />
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setLocModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-amber">
                  Apply Location
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
