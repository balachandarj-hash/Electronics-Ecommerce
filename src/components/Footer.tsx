import React from 'react'
import { Link } from 'react-router-dom'
import { Zap } from 'lucide-react'
import { CATEGORIES } from '../data/seedData'

const COPYRIGHT_YEAR = new Date().getFullYear()

export const Footer: React.FC = () => {
  return (
    <footer className="site-footer">
      <button
        type="button"
        className="footer-top-back"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        Back to top ↑
      </button>

      <div className="container">
        <div className="footer-grid">
          <div className="footer-col">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <div className="brand-mark">
                <Zap size={18} fill="currentColor" />
              </div>
              <span className="brand-name">
                Volt<span>Edge</span>
              </span>
            </div>
            <p style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.6, maxWidth: 320 }}>
              Precision consumer electronics, creator workstations, studio audio, and PC hardware backed by
              VoltFast 2-day shipping and verified 2-year hardware warranty.
            </p>
          </div>

          <div className="footer-col">
            <h4>Shop Electronics</h4>
            <ul className="footer-links">
              {CATEGORIES.slice(0, 6).map((c) => (
                <li key={c.id}>
                  <Link to={`/catalog?category=${c.id}`}>{c.name}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h4>Your Account</h4>
            <ul className="footer-links">
              <li>
                <Link to="/account?tab=orders">Orders & Shipment Tracking</Link>
              </li>
              <li>
                <Link to="/account?tab=wishlist">Saved Wishlist</Link>
              </li>
              <li>
                <Link to="/account?tab=addresses">Shipping Addresses</Link>
              </li>
              <li>
                <Link to="/cart">Shopping Cart</Link>
              </li>
              <li>
                <Link to="/auth">Sign In / Register</Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Deals & Highlights</h4>
            <ul className="footer-links">
              <li>
                <Link to="/catalog?deals=true">Today's Lightning Deals</Link>
              </li>
              <li>
                <Link to="/catalog?sort=rating">Top-Rated Electronics</Link>
              </li>
              <li>
                <Link to="/catalog?category=wearables">Smartwatches & Wearables</Link>
              </li>
              <li>
                <Link to="/catalog?category=smart-home">Smart Home & Wi-Fi Audio</Link>
              </li>
              <li>
                <Link to="/catalog?category=tablets-cameras">Tablets & Cameras</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {COPYRIGHT_YEAR} VoltEdge Electronics Inc. All prices in USD ($).</span>
          <span>Hosted on GitHub Pages · Powered by React, TypeScript & Firebase</span>
        </div>
      </div>
    </footer>
  )
}
