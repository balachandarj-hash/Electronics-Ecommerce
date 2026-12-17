import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeftRight, ShoppingCart, Star, X } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { formatUSD } from '../utils/format'

export const CompareTray: React.FC = () => {
  const { compareIds, products, toggleCompare, clearCompare, addToCart } = useStore()
  const [modalOpen, setModalOpen] = useState(false)

  const items = compareIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))

  if (items.length === 0) return null

  const allSpecKeys = Array.from(
    new Set(items.flatMap((item) => Object.keys(item.specs || {}))),
  )

  return (
    <>
      <div className="compare-tray no-print" role="region" aria-label="Product Comparison">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ArrowLeftRight size={17} color="#FF9900" />
          <strong style={{ fontSize: 13.5 }}>Compare ({items.length}/4)</strong>
        </div>

        <div className="compare-thumbs">
          {items.map((item) => (
            <div key={item.id} className="compare-thumb-pill" title={item.name}>
              <img src={item.image} alt={item.name} />
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn btn-amber btn-sm"
            disabled={items.length < 2}
            onClick={() => setModalOpen(true)}
          >
            Compare Specs
          </button>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: 'rgba(255,255,255,0.12)', color: '#fff' }}
            onClick={clearCompare}
          >
            Clear
          </button>
        </div>
      </div>

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>Side-by-Side Technical Comparison</h3>
                <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                  Comparing {items.length} VoltEdge electronics products
                </p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 160 }}>Specification</th>
                    {items.map((item) => (
                      <th key={item.id} style={{ minWidth: 190, textTransform: 'none' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <img
                              src={item.image}
                              alt={item.name}
                              style={{ width: 72, height: 72, borderRadius: 8, objectFit: 'cover' }}
                            />
                            <button
                              type="button"
                              className="icon-btn"
                              style={{ width: 28, height: 28 }}
                              onClick={() => toggleCompare(item.id)}
                              title="Remove"
                            >
                              <X size={14} />
                            </button>
                          </div>
                          <Link
                            to={`/product/${item.id}`}
                            onClick={() => setModalOpen(false)}
                            style={{ fontWeight: 700, fontSize: 13, color: 'var(--ink-primary)', lineHeight: 1.3 }}
                          >
                            {item.name}
                          </Link>
                          <div className="mono" style={{ fontSize: 16, fontWeight: 700, color: 'var(--navy-900)' }}>
                            {formatUSD(item.price)}
                          </div>
                          <button
                            type="button"
                            className="btn btn-amber btn-sm"
                            onClick={() => addToCart(item.id)}
                          >
                            <ShoppingCart size={14} /> Add to Cart
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ fontWeight: 600 }}>Brand</td>
                    {items.map((item) => (
                      <td key={item.id}>{item.brand}</td>
                    ))}
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 600 }}>Customer Rating</td>
                    {items.map((item) => (
                      <td key={item.id}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                          <Star size={14} fill="#FF9900" color="#FF9900" /> {item.rating.toFixed(1)} ({item.reviewCount})
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 600 }}>Warranty</td>
                    {items.map((item) => (
                      <td key={item.id}>{item.warranty}</td>
                    ))}
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 600 }}>Availability</td>
                    {items.map((item) => (
                      <td key={item.id}>
                        {item.stock > 0 ? `${item.stock} in stock` : 'Out of stock'}
                      </td>
                    ))}
                  </tr>
                  {allSpecKeys.map((key) => (
                    <tr key={key}>
                      <td style={{ fontWeight: 600 }}>{key}</td>
                      {items.map((item) => (
                        <td key={item.id}>{item.specs[key] || '—'}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
