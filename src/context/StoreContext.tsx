import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { INITIAL_USERS } from '../data/seedData'
import { getFirebaseBundle } from '../lib/firebase'
import { dataService } from '../services/dataService'
import type {
  Address,
  CartItem,
  Coupon,
  DeliverySpeed,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductQuestion,
  Review,
  ToastMessage,
  UserProfile,
  UserRole,
} from '../types/store'
import { hashLocalPassword } from '../utils/crypto'
import { getEstimatedDeliveryDate } from '../utils/format'

const CART_KEY = 'voltedge_cart_v1'
const SAVED_KEY = 'voltedge_saved_v1'
const RECENT_KEY = 'voltedge_recent_v1'
const LOCATION_KEY = 'voltedge_location_v1'

function parseAdminEmails(): string[] {
  const raw = import.meta.env.VITE_ADMIN_EMAILS || 'balachandar.j@gmail.com'
  return raw
    .split(',')
    .map((e: string) => e.trim().toLowerCase())
    .filter(Boolean)
}

export interface PlaceOrderInput {
  shippingAddress: Address
  deliverySpeed: DeliverySpeed
  paymentMethod: PaymentMethod
  paymentLast4?: string
  couponCode?: string
}

interface StoreContextValue {
  // Backend mode
  isFirebaseConnected: boolean
  firebaseProjectId: string | null
  firebaseConfigSource: 'env' | 'runtime' | 'none'

  // Auth & profile
  user: UserProfile | null
  authLoading: boolean
  isAdmin: boolean
  loginWithEmail: (email: string, password: string) => Promise<void>
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>
  loginWithGoogle: () => Promise<void>
  loginAsDemo: (role: UserRole) => void
  logout: () => Promise<void>

  // Catalog
  products: Product[]
  reviews: Review[]
  questions: ProductQuestion[]
  coupons: Coupon[]
  orders: Order[]
  users: UserProfile[]

  // Cart & Shopping
  cart: CartItem[]
  savedForLater: CartItem[]
  cartCount: number
  wishlist: string[]
  compareIds: string[]
  recentlyViewed: string[]
  deliveryLocation: string
  setDeliveryLocation: (loc: string) => void

  addToCart: (productId: string, options?: { variantId?: string; quantity?: number; protectionPlan?: boolean }) => void
  updateCartItem: (productId: string, variantId: string | undefined, updates: Partial<CartItem>) => void
  removeFromCart: (productId: string, variantId?: string) => void
  saveItemForLater: (productId: string, variantId?: string) => void
  moveSavedToCart: (productId: string, variantId?: string) => void
  removeSavedItem: (productId: string, variantId?: string) => void
  clearCart: () => void

  toggleWishlist: (productId: string) => Promise<void>
  toggleCompare: (productId: string) => void
  clearCompare: () => void
  recordProductView: (productId: string) => void

  // User account actions
  saveAddress: (address: Address) => Promise<void>
  deleteAddress: (addressId: string) => Promise<void>

  // Product engagement
  submitReview: (input: { productId: string; rating: number; title: string; body: string }) => Promise<void>
  submitQuestion: (productId: string, question: string) => Promise<void>
  answerQuestion: (questionId: string, answer: string) => Promise<void>

  // Orders
  placeOrder: (input: PlaceOrderInput) => Promise<Order>
  cancelCustomerOrder: (orderId: string, reason?: string) => Promise<void>
  requestOrderReturn: (orderId: string, reason: string) => Promise<void>

  // Admin actions
  processOrderUpdate: (
    orderId: string,
    updates: {
      status: OrderStatus
      carrier?: string
      trackingNumber?: string
      adminNotes?: string
      timelineNote?: string
    },
  ) => Promise<void>
  saveProduct: (product: Product) => Promise<void>
  deleteProduct: (productId: string) => Promise<void>
  saveCoupon: (coupon: Coupon) => Promise<void>
  deleteCoupon: (couponId: string) => Promise<void>
  updateUserRole: (uid: string, role: UserRole) => Promise<void>
  seedFirestoreCatalog: () => Promise<void>
  resetDemoData: () => void

  // Toasts
  toasts: ToastMessage[]
  notify: (type: ToastMessage['type'], title: string, description?: string) => void
  dismissToast: (id: string) => void
}

const StoreContext = createContext<StoreContextValue | null>(null)

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const fb = getFirebaseBundle()
  const isFirebaseConnected = fb !== null

  const [user, setUser] = useState<UserProfile | null>(null)
  const [authLoading, setAuthLoading] = useState(true)

  const [products, setProducts] = useState<Product[]>(() => dataService.getLocalProducts())
  const [reviews, setReviews] = useState<Review[]>(() => dataService.getLocalReviews())
  const [questions, setQuestions] = useState<ProductQuestion[]>(() => dataService.getLocalQuestions())
  const [coupons, setCoupons] = useState<Coupon[]>(() => dataService.getLocalCoupons())
  const [orders, setOrders] = useState<Order[]>(() => dataService.getLocalOrders())
  const [users, setUsers] = useState<UserProfile[]>(() => dataService.getLocalUsers())

  const [cart, setCart] = useState<CartItem[]>(() => loadJson<CartItem[]>(CART_KEY, []))
  const [savedForLater, setSavedForLater] = useState<CartItem[]>(() => loadJson<CartItem[]>(SAVED_KEY, []))
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() => loadJson<string[]>(RECENT_KEY, []))
  const [deliveryLocation, setDeliveryLocationState] = useState<string>(
    () => localStorage.getItem(LOCATION_KEY) || 'San Francisco 94103',
  )
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const notify = useCallback((type: ToastMessage['type'], title: string, description?: string) => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev.slice(-3), { id, type, title, description }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4200)
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const setDeliveryLocation = useCallback((loc: string) => {
    setDeliveryLocationState(loc)
    localStorage.setItem(LOCATION_KEY, loc)
  }, [])

  // Persist cart, saved items, recently viewed
  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart))
  }, [cart])

  useEffect(() => {
    localStorage.setItem(SAVED_KEY, JSON.stringify(savedForLater))
  }, [savedForLater])

  useEffect(() => {
    localStorage.setItem(RECENT_KEY, JSON.stringify(recentlyViewed))
  }, [recentlyViewed])

  // Auth bootstrap (Firebase Auth OR Demo local session)
  useEffect(() => {
    if (fb) {
      const unsub = onAuthStateChanged(fb.auth, async (fbUser) => {
        if (!fbUser) {
          setUser(null)
          setAuthLoading(false)
          return
        }
        try {
          let profile = await dataService.getUserProfile(fbUser.uid)
          if (!profile) {
            const adminEmails = parseAdminEmails()
            const emailLower = (fbUser.email || '').toLowerCase()
            const role: UserRole = adminEmails.includes(emailLower) ? 'admin' : 'customer'
            profile = {
              uid: fbUser.uid,
              email: fbUser.email || '',
              displayName: fbUser.displayName || emailLower.split('@')[0] || 'VoltEdge Member',
              role,
              addresses: [],
              wishlist: [],
              createdAt: new Date().toISOString(),
            }
            await dataService.saveUserProfile(profile)
          }
          setUser(profile)
        } catch (err) {
          console.error('[VoltEdge] Error loading user profile:', err)
          setUser({
            uid: fbUser.uid,
            email: fbUser.email || '',
            displayName: fbUser.displayName || 'VoltEdge Member',
            role: parseAdminEmails().includes((fbUser.email || '').toLowerCase()) ? 'admin' : 'customer',
            addresses: [],
            wishlist: [],
            createdAt: new Date().toISOString(),
          })
        } finally {
          setAuthLoading(false)
        }
      })
      return () => unsub()
    } else {
      const savedUid = dataService.getDemoSessionUid()
      if (savedUid) {
        const allUsers = dataService.getLocalUsers()
        const match = allUsers.find((u) => u.uid === savedUid) || null
        setUser(match)
      }
      setAuthLoading(false)
    }
  }, [fb])

  // Subscribe to catalog, reviews, questions, coupons
  useEffect(() => {
    const u1 = dataService.subscribeProducts(setProducts)
    const u2 = dataService.subscribeReviews(setReviews)
    const u3 = dataService.subscribeQuestions(setQuestions)
    const u4 = dataService.subscribeCoupons(setCoupons)
    return () => {
      u1()
      u2()
      u3()
      u4()
    }
  }, [])

  // Subscribe to orders & users based on current user/role
  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    const uOrders = dataService.subscribeOrders(user, setOrders)
    const uUsers = dataService.subscribeUsers(isAdmin, setUsers)
    return () => {
      uOrders()
      uUsers()
    }
  }, [user, isAdmin])

  const refreshLocalState = useCallback(() => {
    if (!fb) {
      setProducts(dataService.getLocalProducts())
      setReviews(dataService.getLocalReviews())
      setQuestions(dataService.getLocalQuestions())
      setCoupons(dataService.getLocalCoupons())
      setOrders(dataService.getLocalOrders())
      setUsers(dataService.getLocalUsers())
    }
  }, [fb])

  // ---------- Auth Methods ----------
  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase()
      if (fb) {
        await signInWithEmailAndPassword(fb.auth, cleanEmail, password)
        notify('success', 'Signed in', 'Welcome back to VoltEdge.')
        return
      }
      // Local fallback auth with SHA-256 verification
      if (password.length < 4) {
        throw new Error('Password must be at least 4 characters.')
      }
      const list = dataService.getLocalUsers()
      const existing = list.find((u) => u.email.toLowerCase() === cleanEmail)
      if (!existing) {
        throw new Error('Invalid email or password.')
      }
      if (existing.passwordHash) {
        const enteredHash = await hashLocalPassword(password)
        if (enteredHash !== existing.passwordHash) {
          throw new Error('Invalid email or password.')
        }
      }
      dataService.setDemoSessionUid(existing.uid)
      setUser(existing)
      notify(
        'success',
        `Welcome back, ${existing.displayName}`,
        existing.role === 'admin' ? 'Admin Dashboard unlocked.' : undefined,
      )
    },
    [fb, notify],
  )

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase()
      const cleanName = name.trim() || cleanEmail.split('@')[0]
      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters.')
      }

      if (fb) {
        const cred = await createUserWithEmailAndPassword(fb.auth, cleanEmail, password)
        await updateProfile(cred.user, { displayName: cleanName })
        const adminEmails = parseAdminEmails()
        const role: UserRole = adminEmails.includes(cleanEmail) ? 'admin' : 'customer'
        const profile: UserProfile = {
          uid: cred.user.uid,
          email: cleanEmail,
          displayName: cleanName,
          role,
          addresses: [],
          wishlist: [],
          createdAt: new Date().toISOString(),
        }
        await dataService.saveUserProfile(profile)
        setUser(profile)
        notify('success', 'Account created', `Welcome to VoltEdge, ${cleanName}!`)
        return
      }

      const list = dataService.getLocalUsers()
      if (list.some((u) => u.email.toLowerCase() === cleanEmail)) {
        throw new Error('An account with this email already exists.')
      }
      const passwordHash = await hashLocalPassword(password)
      const adminEmails = parseAdminEmails()
      const role: UserRole = adminEmails.includes(cleanEmail) ? 'admin' : 'customer'
      const profile: UserProfile = {
        uid: `user-${Date.now()}`,
        email: cleanEmail,
        displayName: cleanName,
        role,
        passwordHash,
        addresses: [],
        wishlist: [],
        createdAt: new Date().toISOString(),
      }
      await dataService.saveUserProfile(profile)
      dataService.setDemoSessionUid(profile.uid)
      setUser(profile)
      refreshLocalState()
      notify('success', 'Account created', `Welcome to VoltEdge, ${cleanName}!`)
    },
    [fb, notify, refreshLocalState],
  )

  const loginWithGoogle = useCallback(async () => {
    if (!fb) {
      notify('info', 'Firebase Not Connected Yet', 'Connect your free Firebase Spark project in Admin → Cloud Setup to enable Google Sign-In.')
      return
    }
    await signInWithPopup(fb.auth, fb.googleProvider)
    notify('success', 'Signed in with Google', 'Welcome to VoltEdge.')
  }, [fb, notify])

  const loginAsDemo = useCallback(
    (_role: UserRole) => {
      const allUsers = dataService.getLocalUsers()
      const match =
        allUsers.find((u) => u.email.toLowerCase() === 'alex.rivera@example.com') ||
        INITIAL_USERS.find((u) => u.role === 'customer')!
      dataService.setDemoSessionUid(match.uid)
      setUser(match)
      notify('success', `Signed in as ${match.displayName}`, 'Demo customer profile active.')
    },
    [notify],
  )

  const logout = useCallback(async () => {
    if (fb) {
      await signOut(fb.auth)
    } else {
      dataService.setDemoSessionUid(null)
    }
    setUser(null)
    notify('info', 'Signed out', 'See you next time at VoltEdge.')
  }, [fb, notify])

  // ---------- Cart & Shopping ----------
  const addToCart = useCallback(
    (productId: string, options?: { variantId?: string; quantity?: number; protectionPlan?: boolean }) => {
      const prod = products.find((p) => p.id === productId)
      if (!prod) return
      const qty = Math.max(1, options?.quantity ?? 1)
      const variant = options?.variantId
        ? prod.variants.find((v) => v.id === options.variantId)
        : prod.variants[0]
      const variantId = variant?.id
      const variantLabel = variant?.label

      setCart((prev) => {
        const idx = prev.findIndex((i) => i.productId === productId && i.variantId === variantId)
        if (idx >= 0) {
          const next = [...prev]
          next[idx] = {
            ...next[idx],
            quantity: Math.min(prod.stock || 99, next[idx].quantity + qty),
            protectionPlan: options?.protectionPlan ?? next[idx].protectionPlan,
          }
          return next
        }
        return [
          ...prev,
          {
            productId,
            variantId,
            variantLabel,
            quantity: Math.min(prod.stock || 99, qty),
            protectionPlan: options?.protectionPlan ?? false,
          },
        ]
      })
      notify('success', 'Added to Cart', `${prod.name.slice(0, 52)}${prod.name.length > 52 ? '…' : ''}`)
    },
    [products, notify],
  )

  const updateCartItem = useCallback(
    (productId: string, variantId: string | undefined, updates: Partial<CartItem>) => {
      setCart((prev) =>
        prev
          .map((item) =>
            item.productId === productId && item.variantId === variantId ? { ...item, ...updates } : item,
          )
          .filter((item) => item.quantity > 0),
      )
    },
    [],
  )

  const removeFromCart = useCallback((productId: string, variantId?: string) => {
    setCart((prev) => prev.filter((item) => !(item.productId === productId && item.variantId === variantId)))
  }, [])

  const saveItemForLater = useCallback(
    (productId: string, variantId?: string) => {
      const item = cart.find((i) => i.productId === productId && i.variantId === variantId)
      if (!item) return
      setCart((prev) => prev.filter((i) => !(i.productId === productId && i.variantId === variantId)))
      setSavedForLater((prev) => {
        if (prev.some((i) => i.productId === productId && i.variantId === variantId)) return prev
        return [item, ...prev]
      })
      notify('info', 'Saved for later', 'Moved out of your active cart.')
    },
    [cart, notify],
  )

  const moveSavedToCart = useCallback(
    (productId: string, variantId?: string) => {
      const item = savedForLater.find((i) => i.productId === productId && i.variantId === variantId)
      if (!item) return
      setSavedForLater((prev) => prev.filter((i) => !(i.productId === productId && i.variantId === variantId)))
      addToCart(item.productId, {
        variantId: item.variantId,
        quantity: item.quantity,
        protectionPlan: item.protectionPlan,
      })
    },
    [savedForLater, addToCart],
  )

  const removeSavedItem = useCallback((productId: string, variantId?: string) => {
    setSavedForLater((prev) => prev.filter((i) => !(i.productId === productId && i.variantId === variantId)))
  }, [])

  const clearCart = useCallback(() => setCart([]), [])

  const wishlist = useMemo(() => user?.wishlist || [], [user])

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!user) {
        notify('info', 'Sign in to save items', 'Create a free account or use Demo Login to manage your Wishlist.')
        return
      }
      const exists = user.wishlist.includes(productId)
      const nextWishlist = exists
        ? user.wishlist.filter((id) => id !== productId)
        : [productId, ...user.wishlist]
      const updated: UserProfile = { ...user, wishlist: nextWishlist }
      setUser(updated)
      await dataService.saveUserProfile(updated)
      refreshLocalState()
      notify('info', exists ? 'Removed from Wishlist' : 'Saved to Wishlist')
    },
    [user, notify, refreshLocalState],
  )

  const toggleCompare = useCallback(
    (productId: string) => {
      setCompareIds((prev) => {
        if (prev.includes(productId)) {
          return prev.filter((id) => id !== productId)
        }
        if (prev.length >= 4) {
          notify('warning', 'Comparison limit reached', 'You can compare up to 4 electronics side by side.')
          return prev
        }
        return [...prev, productId]
      })
    },
    [notify],
  )

  const clearCompare = useCallback(() => setCompareIds([]), [])

  const recordProductView = useCallback((productId: string) => {
    setRecentlyViewed((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 8))
  }, [])

  // ---------- Addresses ----------
  const saveAddress = useCallback(
    async (address: Address) => {
      if (!user) return
      let nextAddresses = [...user.addresses]
      if (address.isDefault) {
        nextAddresses = nextAddresses.map((a) => ({ ...a, isDefault: false }))
      }
      const idx = nextAddresses.findIndex((a) => a.id === address.id)
      if (idx >= 0) nextAddresses[idx] = address
      else nextAddresses.push(address)

      const updated: UserProfile = { ...user, addresses: nextAddresses }
      setUser(updated)
      await dataService.saveUserProfile(updated)
      refreshLocalState()
      notify('success', 'Address saved')
    },
    [user, notify, refreshLocalState],
  )

  const deleteAddress = useCallback(
    async (addressId: string) => {
      if (!user) return
      const updated: UserProfile = {
        ...user,
        addresses: user.addresses.filter((a) => a.id !== addressId),
      }
      setUser(updated)
      await dataService.saveUserProfile(updated)
      refreshLocalState()
      notify('info', 'Address removed')
    },
    [user, notify, refreshLocalState],
  )

  // ---------- Reviews & Q&A ----------
  const submitReview = useCallback(
    async (input: { productId: string; rating: number; title: string; body: string }) => {
      if (!user) {
        notify('warning', 'Sign in required', 'Please sign in to write a verified customer review.')
        return
      }
      const hasOrdered = orders.some(
        (o) =>
          o.userId === user.uid &&
          o.status !== 'Cancelled' &&
          o.items.some((i) => i.productId === input.productId),
      )
      const review: Review = {
        id: `rev-${Date.now()}`,
        productId: input.productId,
        userId: user.uid,
        userName: user.displayName,
        rating: input.rating,
        title: input.title.trim(),
        body: input.body.trim(),
        verifiedPurchase: hasOrdered,
        helpfulCount: 0,
        createdAt: new Date().toISOString(),
      }
      await dataService.saveReview(review)

      // Update product rating aggregate
      const prod = products.find((p) => p.id === input.productId)
      if (prod) {
        const nextCount = prod.reviewCount + 1
        const nextRating = Number(((prod.rating * prod.reviewCount + input.rating) / nextCount).toFixed(1))
        await dataService.saveProduct({ ...prod, rating: nextRating, reviewCount: nextCount })
      }
      refreshLocalState()
      notify('success', 'Review published', 'Thanks for sharing your experience!')
    },
    [user, orders, products, notify, refreshLocalState],
  )

  const submitQuestion = useCallback(
    async (productId: string, questionText: string) => {
      const q: ProductQuestion = {
        id: `qa-${Date.now()}`,
        productId,
        userName: user?.displayName || 'Shopper',
        question: questionText.trim(),
        createdAt: new Date().toISOString(),
      }
      await dataService.saveQuestion(q)
      refreshLocalState()
      notify('success', 'Question posted', 'Our tech specialists or community will answer soon.')
    },
    [user, notify, refreshLocalState],
  )

  const answerQuestion = useCallback(
    async (questionId: string, answerText: string) => {
      const q = questions.find((item) => item.id === questionId)
      if (!q) return
      await dataService.saveQuestion({
        ...q,
        answer: answerText.trim(),
        answeredBy: user?.displayName || 'VoltEdge Tech Specialist',
      })
      refreshLocalState()
      notify('success', 'Answer saved')
    },
    [questions, user, notify, refreshLocalState],
  )

  // ---------- Place Order & Workflow ----------
  const placeOrder = useCallback(
    async (input: PlaceOrderInput): Promise<Order> => {
      if (!user) throw new Error('Please sign in to place an order.')
      if (cart.length === 0) throw new Error('Your cart is empty.')

      const orderItems: OrderItem[] = []
      let subtotal = 0
      let protectionTotal = 0

      for (const ci of cart) {
        const prod = products.find((p) => p.id === ci.productId)
        if (!prod) continue
        const variant = ci.variantId ? prod.variants.find((v) => v.id === ci.variantId) : prod.variants[0]
        const unitPrice = Math.max(1, prod.price + (variant?.priceDelta ?? 0))
        const protectionPrice = ci.protectionPlan ? Math.round(unitPrice * 0.08) : 0
        subtotal += unitPrice * ci.quantity
        protectionTotal += protectionPrice * ci.quantity
        orderItems.push({
          productId: prod.id,
          sku: variant ? `${prod.sku}-${variant.skuSuffix}` : prod.sku,
          name: prod.name,
          image: prod.image,
          variantLabel: variant?.label || ci.variantLabel,
          unitPrice,
          quantity: ci.quantity,
          protectionPlan: ci.protectionPlan,
          protectionPrice: protectionPrice || undefined,
        })
      }

      // Coupon discount
      let discountTotal = 0
      let appliedCoupon: Coupon | undefined
      if (input.couponCode) {
        const c = coupons.find(
          (cp) => cp.active && cp.code.toUpperCase() === input.couponCode!.trim().toUpperCase(),
        )
        if (c && subtotal >= c.minOrderAmount) {
          appliedCoupon = c
          if (c.discountType === 'percent') {
            discountTotal = Number(((subtotal * c.value) / 100).toFixed(2))
          } else if (c.discountType === 'fixed') {
            discountTotal = Math.min(subtotal, c.value)
          }
        }
      }

      // Shipping cost
      let shippingCost = 0
      if (input.deliverySpeed === 'nextday') {
        shippingCost = appliedCoupon?.discountType === 'shipping' ? 0 : 19.99
      } else if (input.deliverySpeed === 'voltfast') {
        shippingCost = subtotal >= 99 || appliedCoupon?.discountType === 'shipping' ? 0 : 9.99
      } else {
        shippingCost = 0
      }

      const taxable = Math.max(0, subtotal + protectionTotal - discountTotal)
      const taxTotal = Number((taxable * 0.0825).toFixed(2))
      const total = Number((taxable + shippingCost + taxTotal).toFixed(2))

      const now = new Date().toISOString()
      const orderId = `VE-2026-${Math.floor(1000 + Math.random() * 9000)}`
      const paymentDesc =
        input.paymentMethod === 'card'
          ? `Card ending in ${input.paymentLast4 || '4242'}`
          : input.paymentMethod === 'wallet'
            ? 'VoltPay Express Wallet'
            : 'Cash on Delivery'

      const newOrder: Order = {
        id: orderId,
        userId: user.uid,
        customerName: input.shippingAddress.fullName || user.displayName,
        customerEmail: user.email,
        items: orderItems,
        subtotal: Number(subtotal.toFixed(2)),
        protectionTotal: Number(protectionTotal.toFixed(2)),
        discountTotal,
        couponCode: appliedCoupon?.code,
        shippingCost,
        taxTotal,
        total,
        status: 'Pending',
        deliverySpeed: input.deliverySpeed,
        paymentMethod: input.paymentMethod,
        paymentLast4: input.paymentLast4,
        shippingAddress: input.shippingAddress,
        estimatedDelivery: getEstimatedDeliveryDate(input.deliverySpeed),
        timeline: [
          {
            status: 'Pending',
            timestamp: now,
            note: `Order placed via ${paymentDesc}. Awaiting warehouse confirmation.`,
            actor: 'System',
          },
        ],
        createdAt: now,
        updatedAt: now,
      }

      await dataService.saveOrder(newOrder)

      // Decrement product inventory
      for (const oi of orderItems) {
        const prod = products.find((p) => p.id === oi.productId)
        if (prod) {
          await dataService.saveProduct({
            ...prod,
            stock: Math.max(0, prod.stock - oi.quantity),
          })
        }
      }

      // Increment coupon usage
      if (appliedCoupon) {
        await dataService.saveCoupon({
          ...appliedCoupon,
          usageCount: appliedCoupon.usageCount + 1,
        })
      }

      clearCart()
      refreshLocalState()
      notify('success', `Order ${orderId} confirmed!`, `Estimated delivery: ${newOrder.estimatedDelivery}`)
      return newOrder
    },
    [user, cart, products, coupons, clearCart, refreshLocalState, notify],
  )

  const cancelCustomerOrder = useCallback(
    async (orderId: string, reason = 'Cancelled by customer prior to shipment') => {
      const order = orders.find((o) => o.id === orderId)
      if (!order) return
      if (!['Pending', 'Confirmed'].includes(order.status)) {
        notify('warning', 'Cannot cancel order', 'Orders already packed or shipped require a return request.')
        return
      }
      const now = new Date().toISOString()
      const updated: Order = {
        ...order,
        status: 'Cancelled',
        updatedAt: now,
        timeline: [
          ...order.timeline,
          {
            status: 'Cancelled',
            timestamp: now,
            note: reason,
            actor: user?.displayName || 'Customer',
          },
        ],
      }
      await dataService.saveOrder(updated)
      // Restock items
      for (const item of order.items) {
        const prod = products.find((p) => p.id === item.productId)
        if (prod) {
          await dataService.saveProduct({ ...prod, stock: prod.stock + item.quantity })
        }
      }
      refreshLocalState()
      notify('info', `Order ${orderId} cancelled`, 'Inventory has been released and any authorization voided.')
    },
    [orders, products, user, notify, refreshLocalState],
  )

  const requestOrderReturn = useCallback(
    async (orderId: string, reason: string) => {
      const order = orders.find((o) => o.id === orderId)
      if (!order) return
      const now = new Date().toISOString()
      const updated: Order = {
        ...order,
        returnRequested: true,
        returnReason: reason,
        updatedAt: now,
        timeline: [
          ...order.timeline,
          {
            status: order.status,
            timestamp: now,
            note: `Return requested by customer: "${reason}"`,
            actor: user?.displayName || 'Customer',
          },
        ],
      }
      await dataService.saveOrder(updated)
      refreshLocalState()
      notify('success', 'Return request submitted', 'Admin team will review and issue your prepaid return label.')
    },
    [orders, user, notify, refreshLocalState],
  )

  // ---------- Admin Methods ----------
  const processOrderUpdate = useCallback(
    async (
      orderId: string,
      updates: {
        status: OrderStatus
        carrier?: string
        trackingNumber?: string
        adminNotes?: string
        timelineNote?: string
      },
    ) => {
      const order = orders.find((o) => o.id === orderId)
      if (!order) return

      const now = new Date().toISOString()
      const statusChanged = order.status !== updates.status
      const wasActive = !['Cancelled', 'Refunded'].includes(order.status)
      const nowRestock = ['Cancelled', 'Refunded'].includes(updates.status)

      const note =
        updates.timelineNote?.trim() ||
        (statusChanged
          ? `Order status updated to ${updates.status}${updates.trackingNumber ? ` (Tracking: ${updates.trackingNumber})` : ''}.`
          : 'Fulfillment details updated by Admin.')

      const updated: Order = {
        ...order,
        status: updates.status,
        carrier: updates.carrier ?? order.carrier,
        trackingNumber: updates.trackingNumber ?? order.trackingNumber,
        adminNotes: updates.adminNotes ?? order.adminNotes,
        updatedAt: now,
        timeline: [
          ...order.timeline,
          {
            status: updates.status,
            timestamp: now,
            note,
            actor: user?.displayName || 'Admin',
          },
        ],
      }

      await dataService.saveOrder(updated)

      if (wasActive && nowRestock) {
        for (const item of order.items) {
          const prod = products.find((p) => p.id === item.productId)
          if (prod) {
            await dataService.saveProduct({ ...prod, stock: prod.stock + item.quantity })
          }
        }
      }

      refreshLocalState()
      notify('success', `Order ${orderId} updated`, `Status: ${updates.status}`)
    },
    [orders, products, user, notify, refreshLocalState],
  )

  const saveProduct = useCallback(
    async (product: Product) => {
      await dataService.saveProduct(product)
      refreshLocalState()
      notify('success', 'Product saved', product.name)
    },
    [notify, refreshLocalState],
  )

  const deleteProduct = useCallback(
    async (productId: string) => {
      await dataService.deleteProduct(productId)
      refreshLocalState()
      notify('info', 'Product deleted from catalog')
    },
    [notify, refreshLocalState],
  )

  const saveCoupon = useCallback(
    async (coupon: Coupon) => {
      await dataService.saveCoupon(coupon)
      refreshLocalState()
      notify('success', `Coupon ${coupon.code} saved`)
    },
    [notify, refreshLocalState],
  )

  const deleteCoupon = useCallback(
    async (couponId: string) => {
      await dataService.deleteCoupon(couponId)
      refreshLocalState()
      notify('info', 'Coupon removed')
    },
    [notify, refreshLocalState],
  )

  const updateUserRole = useCallback(
    async (uid: string, role: UserRole) => {
      const target = users.find((u) => u.uid === uid)
      if (!target) return
      const updated = { ...target, role }
      await dataService.saveUserProfile(updated)
      if (user?.uid === uid) setUser(updated)
      refreshLocalState()
      notify('success', 'User role updated', `${target.displayName} is now ${role}.`)
    },
    [users, user, notify, refreshLocalState],
  )

  const seedFirestoreCatalog = useCallback(async () => {
    const counts = await dataService.seedStarterDataToFirestore()
    notify(
      'success',
      'Firestore seeded!',
      `Uploaded ${counts.products} products, ${counts.coupons} coupons, and ${counts.reviews} reviews.`,
    )
  }, [notify])

  const resetDemoData = useCallback(() => {
    dataService.resetDemoStore()
    refreshLocalState()
    notify('info', 'Demo store reset', 'Restored initial catalog, coupons, and sample orders.')
  }, [refreshLocalState, notify])

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart])

  const value: StoreContextValue = {
    isFirebaseConnected,
    firebaseProjectId: fb?.projectId || null,
    firebaseConfigSource: fb?.source || 'none',
    user,
    authLoading,
    isAdmin,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    loginAsDemo,
    logout,
    products,
    reviews,
    questions,
    coupons,
    orders,
    users,
    cart,
    savedForLater,
    cartCount,
    wishlist,
    compareIds,
    recentlyViewed,
    deliveryLocation,
    setDeliveryLocation,
    addToCart,
    updateCartItem,
    removeFromCart,
    saveItemForLater,
    moveSavedToCart,
    removeSavedItem,
    clearCart,
    toggleWishlist,
    toggleCompare,
    clearCompare,
    recordProductView,
    saveAddress,
    deleteAddress,
    submitReview,
    submitQuestion,
    answerQuestion,
    placeOrder,
    cancelCustomerOrder,
    requestOrderReturn,
    processOrderUpdate,
    saveProduct,
    deleteProduct,
    saveCoupon,
    deleteCoupon,
    updateUserRole,
    seedFirestoreCatalog,
    resetDemoData,
    toasts,
    notify,
    dismissToast,
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>')
  return ctx
}
