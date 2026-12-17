import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
} from 'firebase/firestore'
import {
  INITIAL_COUPONS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_QUESTIONS,
  INITIAL_REVIEWS,
  INITIAL_USERS,
} from '../data/seedData'
import { getFirebaseBundle } from '../lib/firebase'
import type {
  Coupon,
  Order,
  Product,
  ProductQuestion,
  Review,
  UserProfile,
} from '../types/store'
import { stripUndefined } from '../utils/format'

const STORAGE_KEYS = {
  products: 'voltedge_products_v1',
  reviews: 'voltedge_reviews_v1',
  questions: 'voltedge_questions_v1',
  coupons: 'voltedge_coupons_v1',
  orders: 'voltedge_orders_v1',
  users: 'voltedge_users_v2',
  demoSession: 'voltedge_demo_session_uid_v2',
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback))
      return fallback
    }
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (err) {
    console.error('[VoltEdge] Failed to persist localStorage key:', key, err)
  }
}

export const dataService = {
  // ---------- Local Fallback Read/Write ----------
  getLocalProducts: () => readLocal<Product[]>(STORAGE_KEYS.products, INITIAL_PRODUCTS),
  setLocalProducts: (items: Product[]) => writeLocal(STORAGE_KEYS.products, items),

  getLocalReviews: () => readLocal<Review[]>(STORAGE_KEYS.reviews, INITIAL_REVIEWS),
  setLocalReviews: (items: Review[]) => writeLocal(STORAGE_KEYS.reviews, items),

  getLocalQuestions: () => readLocal<ProductQuestion[]>(STORAGE_KEYS.questions, INITIAL_QUESTIONS),
  setLocalQuestions: (items: ProductQuestion[]) => writeLocal(STORAGE_KEYS.questions, items),

  getLocalCoupons: () => readLocal<Coupon[]>(STORAGE_KEYS.coupons, INITIAL_COUPONS),
  setLocalCoupons: (items: Coupon[]) => writeLocal(STORAGE_KEYS.coupons, items),

  getLocalOrders: () => readLocal<Order[]>(STORAGE_KEYS.orders, INITIAL_ORDERS),
  setLocalOrders: (items: Order[]) => writeLocal(STORAGE_KEYS.orders, items),

  getLocalUsers: () => readLocal<UserProfile[]>(STORAGE_KEYS.users, INITIAL_USERS),
  setLocalUsers: (items: UserProfile[]) => writeLocal(STORAGE_KEYS.users, items),

  getDemoSessionUid: () => localStorage.getItem(STORAGE_KEYS.demoSession),
  setDemoSessionUid: (uid: string | null) => {
    if (uid) localStorage.setItem(STORAGE_KEYS.demoSession, uid)
    else localStorage.removeItem(STORAGE_KEYS.demoSession)
  },

  resetDemoStore(): void {
    writeLocal(STORAGE_KEYS.products, INITIAL_PRODUCTS)
    writeLocal(STORAGE_KEYS.reviews, INITIAL_REVIEWS)
    writeLocal(STORAGE_KEYS.questions, INITIAL_QUESTIONS)
    writeLocal(STORAGE_KEYS.coupons, INITIAL_COUPONS)
    writeLocal(STORAGE_KEYS.orders, INITIAL_ORDERS)
    writeLocal(STORAGE_KEYS.users, INITIAL_USERS)
  },

  // ---------- Firestore Subscriptions ----------
  subscribeProducts(onUpdate: (products: Product[]) => void, onError?: (err: Error) => void) {
    const fb = getFirebaseBundle()
    if (!fb) {
      onUpdate(this.getLocalProducts())
      return () => {}
    }
    return onSnapshot(
      collection(fb.db, 'products'),
      (snap) => {
        if (snap.empty) {
          // Display starter catalog until admin seeds Firestore
          onUpdate(INITIAL_PRODUCTS)
          return
        }
        const items = snap.docs.map((d) => ({ ...(d.data() as Product), id: d.id }))
        items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        onUpdate(items)
      },
      (err) => {
        console.warn('[VoltEdge] Firestore products listener fallback:', err.message)
        onUpdate(this.getLocalProducts())
        onError?.(err)
      },
    )
  },

  subscribeReviews(onUpdate: (reviews: Review[]) => void) {
    const fb = getFirebaseBundle()
    if (!fb) {
      onUpdate(this.getLocalReviews())
      return () => {}
    }
    return onSnapshot(
      collection(fb.db, 'reviews'),
      (snap) => {
        if (snap.empty) {
          onUpdate(INITIAL_REVIEWS)
          return
        }
        const items = snap.docs.map((d) => ({ ...(d.data() as Review), id: d.id }))
        items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        onUpdate(items)
      },
      () => onUpdate(this.getLocalReviews()),
    )
  },

  subscribeQuestions(onUpdate: (questions: ProductQuestion[]) => void) {
    const fb = getFirebaseBundle()
    if (!fb) {
      onUpdate(this.getLocalQuestions())
      return () => {}
    }
    return onSnapshot(
      collection(fb.db, 'questions'),
      (snap) => {
        if (snap.empty) {
          onUpdate(INITIAL_QUESTIONS)
          return
        }
        const items = snap.docs.map((d) => ({ ...(d.data() as ProductQuestion), id: d.id }))
        items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        onUpdate(items)
      },
      () => onUpdate(this.getLocalQuestions()),
    )
  },

  subscribeCoupons(onUpdate: (coupons: Coupon[]) => void) {
    const fb = getFirebaseBundle()
    if (!fb) {
      onUpdate(this.getLocalCoupons())
      return () => {}
    }
    return onSnapshot(
      collection(fb.db, 'coupons'),
      (snap) => {
        if (snap.empty) {
          onUpdate(INITIAL_COUPONS)
          return
        }
        const items = snap.docs.map((d) => ({ ...(d.data() as Coupon), id: d.id }))
        onUpdate(items)
      },
      () => onUpdate(this.getLocalCoupons()),
    )
  },

  subscribeOrders(
    user: UserProfile | null,
    onUpdate: (orders: Order[]) => void,
    onError?: (err: Error) => void,
  ) {
    const fb = getFirebaseBundle()
    if (!fb) {
      onUpdate(this.getLocalOrders())
      return () => {}
    }
    if (!user) {
      onUpdate([])
      return () => {}
    }
    return onSnapshot(
      collection(fb.db, 'orders'),
      (snap) => {
        const items = snap.docs.map((d) => ({ ...(d.data() as Order), id: d.id }))
        items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        onUpdate(user.role === 'admin' ? items : items.filter((o) => o.userId === user.uid))
      },
      (err) => {
        console.warn('[VoltEdge] Firestore orders listener fallback:', err.message)
        onError?.(err)
      },
    )
  },

  subscribeUsers(isAdmin: boolean, onUpdate: (users: UserProfile[]) => void) {
    const fb = getFirebaseBundle()
    if (!fb) {
      onUpdate(this.getLocalUsers())
      return () => {}
    }
    if (!isAdmin) {
      onUpdate([])
      return () => {}
    }
    return onSnapshot(
      collection(fb.db, 'users'),
      (snap) => {
        const items = snap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id }))
        onUpdate(items)
      },
      () => onUpdate([]),
    )
  },

  // ---------- Mutations ----------
  async saveProduct(product: Product): Promise<void> {
    const fb = getFirebaseBundle()
    const clean = stripUndefined(product)
    if (fb) {
      await setDoc(doc(fb.db, 'products', clean.id), clean, { merge: true })
    } else {
      const list = this.getLocalProducts()
      const idx = list.findIndex((p) => p.id === clean.id)
      if (idx >= 0) list[idx] = clean
      else list.unshift(clean)
      this.setLocalProducts(list)
    }
  },

  async deleteProduct(productId: string): Promise<void> {
    const fb = getFirebaseBundle()
    if (fb) {
      await deleteDoc(doc(fb.db, 'products', productId))
    } else {
      this.setLocalProducts(this.getLocalProducts().filter((p) => p.id !== productId))
    }
  },

  async saveReview(review: Review): Promise<void> {
    const fb = getFirebaseBundle()
    const clean = stripUndefined(review)
    if (fb) {
      await setDoc(doc(fb.db, 'reviews', clean.id), clean)
    } else {
      const list = this.getLocalReviews()
      this.setLocalReviews([clean, ...list])
    }
  },

  async saveQuestion(question: ProductQuestion): Promise<void> {
    const fb = getFirebaseBundle()
    const clean = stripUndefined(question)
    if (fb) {
      await setDoc(doc(fb.db, 'questions', clean.id), clean, { merge: true })
    } else {
      const list = this.getLocalQuestions()
      const idx = list.findIndex((q) => q.id === clean.id)
      if (idx >= 0) list[idx] = clean
      else list.unshift(clean)
      this.setLocalQuestions(list)
    }
  },

  async saveCoupon(coupon: Coupon): Promise<void> {
    const fb = getFirebaseBundle()
    const clean = stripUndefined(coupon)
    if (fb) {
      await setDoc(doc(fb.db, 'coupons', clean.id), clean, { merge: true })
    } else {
      const list = this.getLocalCoupons()
      const idx = list.findIndex((c) => c.id === clean.id)
      if (idx >= 0) list[idx] = clean
      else list.unshift(clean)
      this.setLocalCoupons(list)
    }
  },

  async deleteCoupon(couponId: string): Promise<void> {
    const fb = getFirebaseBundle()
    if (fb) {
      await deleteDoc(doc(fb.db, 'coupons', couponId))
    } else {
      this.setLocalCoupons(this.getLocalCoupons().filter((c) => c.id !== couponId))
    }
  },

  async saveOrder(order: Order): Promise<void> {
    const fb = getFirebaseBundle()
    const clean = stripUndefined(order)
    if (fb) {
      await setDoc(doc(fb.db, 'orders', clean.id), clean, { merge: true })
    } else {
      const list = this.getLocalOrders()
      const idx = list.findIndex((o) => o.id === clean.id)
      if (idx >= 0) list[idx] = clean
      else list.unshift(clean)
      this.setLocalOrders(list)
    }
  },

  async getUserProfile(uid: string): Promise<UserProfile | null> {
    const fb = getFirebaseBundle()
    if (fb) {
      const snap = await getDoc(doc(fb.db, 'users', uid))
      return snap.exists() ? ({ ...(snap.data() as UserProfile), uid: snap.id } as UserProfile) : null
    }
    return this.getLocalUsers().find((u) => u.uid === uid) || null
  },

  async saveUserProfile(profile: UserProfile): Promise<void> {
    const fb = getFirebaseBundle()
    const clean = stripUndefined(profile)
    if (fb) {
      await setDoc(doc(fb.db, 'users', clean.uid), clean, { merge: true })
    } else {
      const list = this.getLocalUsers()
      const idx = list.findIndex((u) => u.uid === clean.uid)
      if (idx >= 0) list[idx] = clean
      else list.push(clean)
      this.setLocalUsers(list)
    }
  },

  async seedStarterDataToFirestore(): Promise<{ products: number; coupons: number; reviews: number }> {
    const fb = getFirebaseBundle()
    if (!fb) throw new Error('Firebase is not configured yet.')

    const batch = writeBatch(fb.db)
    for (const p of INITIAL_PRODUCTS) {
      batch.set(doc(fb.db, 'products', p.id), stripUndefined(p), { merge: true })
    }
    for (const c of INITIAL_COUPONS) {
      batch.set(doc(fb.db, 'coupons', c.id), stripUndefined(c), { merge: true })
    }
    for (const r of INITIAL_REVIEWS) {
      batch.set(doc(fb.db, 'reviews', r.id), stripUndefined(r), { merge: true })
    }
    for (const q of INITIAL_QUESTIONS) {
      batch.set(doc(fb.db, 'questions', q.id), stripUndefined(q), { merge: true })
    }
    await batch.commit()
    return {
      products: INITIAL_PRODUCTS.length,
      coupons: INITIAL_COUPONS.length,
      reviews: INITIAL_REVIEWS.length,
    }
  },

  async checkFirestoreProductCount(): Promise<number> {
    const fb = getFirebaseBundle()
    if (!fb) return 0
    const snap = await getDocs(collection(fb.db, 'products'))
    return snap.size
  },
}
