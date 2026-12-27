import type { ProductDelivery, Section } from '@shared/core';
import type { DeliveryStatus, NotificationType, OrderStatus, OrderTotals, PaymentMethod, RiderStatus, Role, SlotAvailability } from '@shared/core';

export interface Variant {
  id: string;
  label: string;
  price: number;
  mrp: number | null;
  inStock: boolean;
  maxQty: number;
  lowStock: number | null;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  nameHi: string | null;
  description: string | null;
  highlight: string | null;
  imageUrl: string | null;
  category: { id: string; slug: string; name: string };
  /** The local shop selling it; null for Brio Cart's own products. `isOpen` false = can't be ordered now. */
  shop: { id: string; slug: string; name: string; isOpen: boolean; /** Holiday mode: when it opens again. */ reopensAt?: string | null } | null;
  collections: string[];
  inStock: boolean;
  fromPrice: number | null;
  variants: Variant[];
  /** Customers' quality ratings after delivery; null until rated. */
  rating?: { average: number; count: number } | null;
  /** How many different customers have received it. */
  boughtBy?: number;
  /** Product page only: main category first, e.g. Fresh › Vegetables › Exotic. */
  categoryPath?: Array<{ slug: string; name: string }>;
  /** Fresh / Grocery / Handmade, from the main category. */
  section?: Section;
  /** Main photo first, then the gallery. */
  images?: string[];
  origin?: string | null;
  storageTips?: string | null;
  benefits?: string | null;
  /** Where it can be delivered: Brio Cart areas, and courier reach outside them. */
  delivery?: ProductDelivery;
  tags?: { ageGroups: string[]; tastes: string[]; health: string[] };
  /** Product page only: written reviews from customers who received it. */
  reviews?: ProductReview[];
}

export interface ProductReview {
  id: string;
  stars: number;
  text: string;
  at: string | null;
  /** First name and initial. */
  name: string;
  packLabel: string;
}

/** GET /location/:pincode — any Indian PIN code. */
export interface PincodeInfo {
  pincode: string;
  city: string | null;
  state: string | null;
  stateName: string | null;
  /** In Lucknow (outside the delivery areas it goes by courier in 1–3 days). */
  inCity: boolean;
  /** Brio Cart delivery areas with this PIN code; empty = courier only. */
  areas: Array<{ id: string; name: string; pincode: string | null }>;
  etaLocal: string;
  courierEta: string;
  courier: { courierName: string; fee: number; etd: string | null; days: number | null } | null;
}

/** A confirmed order no rider has taken yet (rider open pool). */
export interface AvailableOrder {
  id: string;
  orderNumber: string;
  areaName: string;
  deliveryDate: string | null;
  deliverySlot: string | null;
  paymentMethod: string;
  total: number;
  itemCount: number;
  createdAt: string;
  /** Where to collect a shop order; null for Brio Cart's own. */
  pickup: { shopName: string; address: string; areaName: string | null; ready: boolean } | null;
  /** Straight-line km from the rider's last location to the pickup point; null when unknown. */
  distanceKm: number | null;
  /** Offered to this rider alone (nearest-rider dispatch) until `expiresAt`. */
  offer: { expiresAt: string } | null;
  /** The rider already holds orders and this one fits with them: same slot, dropping nearby. */
  fitsRoute?: boolean;
  /** How many orders the rider already holds. */
  carrying?: number;
}

export interface ProductPage {
  items: Product[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasPopularityData: boolean;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  nameHi: string | null;
  description: string | null;
  imageUrl: string | null;
  /** The category's picture, else its best-selling product's. */
  coverUrl?: string | null;
  /** Sub-category of this one; null for a main category. */
  parentId?: string | null;
  hasChildren?: boolean;
  /** A main category shown as a home-page tile right now (festival-wise dates). */
  onHome?: boolean;
  /** Includes its sub-categories' products. */
  productCount: number;
  /** "How it's made" video for this section / category. */
  video?: { url: string; poster: string | null; title: string | null } | null;
}

/** A customer question about a product, with the store's answer once given. */
export interface ProductQuestion {
  id: string;
  name: string;
  question: string;
  answer: string | null;
  askedAt: string;
  answeredAt: string | null;
  /** The signed-in customer's own question (shown while it waits for an answer). */
  mine?: boolean;
}

export interface DeliveryArea {
  id: string;
  slug: string;
  name: string;
  pincode: string | null;
  lat: number | null;
  lng: number | null;
  /** Area fee rules in paise; null = store-wide setting. */
  minOrderAmount?: number | null;
  deliveryFee?: number | null;
  freeDeliveryThreshold?: number | null;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  announcement: string;
  whatsappNumber: string;
  supportPhone: string;
  supportEmail: string | null;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  minOrderAmount: number;
  deliverySlots: string[];
  deliveryNote: string | null;
  paymentMethods: Record<PaymentMethod, boolean>;
  acceptingOrders: boolean;
  /** Presentation mode: demo online checkout + delivery simulation, always labelled. */
  demoMode: boolean;
  returnWindowHours?: number;
  storeLocation: LatLng;
  /** Which online checkout to open: Razorpay when its keys are on the server, the demo screen in demo mode. */
  onlinePayment?: { provider: 'RAZORPAY'; keyId: string; testMode: boolean } | { provider: 'DEMO' } | null;
  /** Delivery times: Brio Cart's areas, the rest of the city by courier, the rest of India. */
  eta?: { local: string; city: string; india: string };
  hero?: { title: string | null; subtitle: string | null; imageUrl: string | null };
  homeVideo?: { url: string; poster: string | null; title: string | null; text: string | null } | null;
  about?: { story: string | null; storyImage: string | null; storyGallery?: string[]; chemicalFree: string | null; chemicalImage: string | null };
  /** Mobile number + OTP sign-in. demo = the code is shown on screen (no SMS account yet). */
  otpLogin?: { enabled: boolean; demo: boolean };
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Campaign {
  slug: string;
  title: string;
  headline: string;
  subcopy: string | null;
  signature: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  theme: string;
  endsAt: string;
}

export interface StoreInfo {
  settings: StoreSettings;
  campaign: Campaign | null;
  areas: DeliveryArea[];
}

export interface CartValidation {
  lines: Array<{
    variantId: string;
    productId: string;
    productSlug: string;
    productName: string;
    variantLabel: string;
    imageUrl: string | null;
    unitPrice: number;
    mrp: number | null;
    quantity: number;
    lineTotal: number;
    maxQty: number;
    shop: { id: string; name: string } | null;
  }>;
  issues: Array<{ variantId: string; code: 'NOT_FOUND' | 'UNAVAILABLE' | 'QUANTITY_LIMIT'; message: string; maxQty?: number }>;
  totals: OrderTotals;
  /** One entry per order the checkout will create (Brio Cart's items, then each shop's). */
  /** `deliverySlots`: the shop's own timings, which the customer can pick instead of a standard slot. */
  groups?: Array<{ shop: { id: string; name: string; deliverySlots?: string[] } | null; variantIds: string[]; totals: OrderTotals }>;
  coupon: { code: string; discount: number } | null;
  couponError: string | null;
  minOrderAmount: number;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: Role;
  /** Riders only. */
  riderStatus: RiderStatus | null;
  createdAt: string;
}

export interface Address {
  id: string;
  label: string | null;
  name: string;
  phone: string;
  areaId: string;
  house: string;
  street: string;
  landmark: string | null;
  /** Pinned door location, if the customer pinned one. */
  lat?: number | null;
  lng?: number | null;
  isDefault: boolean;
  area: { name: string; isActive: boolean; isCourier?: boolean };
  /** Courier addresses outside the delivery areas. */
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
}

export interface Order {
  id: string;
  orderNumber: string;
  accessKey?: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  customer: {
    name: string;
    phone: string;
    areaId: string;
    areaName: string;
    house: string;
    street: string;
    landmark: string | null;
    instructions: string | null;
    /** The customer pinned their door; the rider is marked arrived automatically within 80 m. */
    pinned?: boolean;
  };
  deliverySlot: string | null;
  /** YYYY-MM-DD for a booked standard slot; null otherwise. */
  deliveryDate?: string | null;
  paymentMethod: PaymentMethod;
  paymentMethodLabel: string;
  paymentStatus: string;
  /** Money going back to the UPI / card the customer paid with. */
  refund?: { amount: number; status: 'PROCESSING' | 'DONE' | 'FAILED'; startedAt: string } | null;
  couponCode: string | null;
  /** The shop selling and preparing this order; null for Brio Cart's own. */
  shop: { id: string; slug: string; name: string; phone: string; address: string; areaName: string | null; readyAt: string | null } | null;
  /** Orders split from one checkout share this. */
  checkoutGroup?: string | null;
  /** Courier delivery outside the city; null for local orders. */
  shipping?: {
    state: string | null;
    stateName: string | null;
    city: string | null;
    pincode: string | null;
    /** AWAITING_QUOTE | QUOTED | SHIPPED | DELIVERED */
    status: string | null;
    eta: string | null;
    courierName: string | null;
    trackingNumber: string | null;
    note: string | null;
  } | null;
  rider: { id: string; name: string; phone: string; vehicleNumber: string | null } | null;
  /** Only present for the customer, while the order is out for delivery. */
  deliveryOtp?: string;
  delivery: {
    status: DeliveryStatus | null;
    failReason: string | null;
    otpExpiresAt: string | null;
    otpLocked: boolean;
    deliveredAt: string | null;
    /** When the rider reached the door, while the order is out for delivery. */
    arrivedAt?: string | null;
    /** Rider views only (paise). */
    payout?: number | null;
  };
  /** Rider views only: where this order sits in the rider's trip, and the Google Maps destination. */
  route?: { stop: number; of: number; kind: 'PICKUP' | 'DROP'; navTo: string } | null;
  /** Customer may cancel (before pickup). */
  canCancel: boolean;
  rating: { stars: number; comment: string | null; at: string | null } | null;
  tracking?: Tracking;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  /** Amount still to pay after store credit. */
  total: number;
  walletApplied?: number;
  invoiceNumber?: string | null;
  cancelReason?: string | null;
  items: Array<{
    id: string;
    productId: string | null;
    variantId: string | null;
    productName: string;
    variantLabel: string;
    imageUrl: string | null;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
    /** The customer's quality rating for this item (1–5), after delivery. */
    rating?: number | null;
  }>;
  /** Store statuses plus rider steps (ASSIGNED, PICKED_UP, RIDER_REJECTED, DELIVERY_FAILED, …). */
  events: Array<{ status: string; note: string | null; at: string }>;
}

export interface Tracking {
  store: LatLng;
  destination: LatLng | null;
  rider: { name: string; phone: string; vehicleNumber: string | null } | null;
  /** LIVE = rider phone GPS, DEMO = presentation simulation, null = no position shared. */
  source: 'LIVE' | 'DEMO' | null;
  location: (LatLng & { at: string }) | null;
  route: LatLng[] | null;
  progress: number | null;
  etaMinutes: number | null;
  arrived: boolean;
}

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  orderId: string | null;
  orderNumber: string | null;
  /** Page to open, for alerts that aren't about an order. */
  link?: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationPage {
  items: AppNotification[];
  total: number;
  unread: number;
  page: number;
  totalPages: number;
}

export interface RiderProfile {
  id: string;
  name: string;
  phone: string;
  vehicleNumber: string | null;
  riderStatus: RiderStatus | null;
  isOnline: boolean;
}

export interface RiderEarnings {
  payoutPerDelivery: number;
  today: { date: string; deliveries: number; amount: number };
  thisWeek: { weekStart: string; deliveries: number; amount: number };
  daily: Array<{ date: string; deliveries: number; amount: number }>;
  weekly: Array<{ weekStart: string; deliveries: number; amount: number }>;
  deliveries: Array<{ orderId: string; orderNumber: string; areaName: string; deliveredAt: string | null; payout: number }>;
}

export interface CashSummary {
  collected: number;
  handedIn: number;
  pending: number;
  balance: number;
  cashOrders: number;
}

export interface CashSettlementRow {
  id: string;
  amount: number;
  status: 'PENDING' | 'RECEIVED';
  note: string | null;
  createdAt: string;
  receivedAt: string | null;
}

export interface RiderCash {
  summary: CashSummary;
  orders: Array<{ id: string; orderNumber: string; total: number; cashCollected: number; cashDifferenceReason: string | null; deliveredAt: string | null }>;
  settlements: CashSettlementRow[];
}

export interface SlotDay {
  date: string;
  slots: SlotAvailability[];
}

export interface WalletView {
  balance: number;
  entries: Array<{ id: string; delta: number; reason: string; note: string | null; balanceAfter: number; orderNumber: string | null; createdAt: string }>;
}

export interface ReturnRequestRow {
  id: string;
  orderId: string;
  orderNumber: string | null;
  orderTotal: number | null;
  reason: string;
  /** Paid online: the refund can go back to the customer's UPI / card. */
  paidOnline?: boolean;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminNote: string | null;
  refundMethod: 'ORIGINAL' | 'STORE_CREDIT' | 'CASH' | null;
  refundAmount: number | null;
  decidedAt: string | null;
  createdAt: string;
  customer?: { name: string; phone: string };
}

export interface TicketView {
  id: string;
  subject: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'CLOSED';
  orderNumber: string | null;
  customer: { id: string; name: string; phone: string };
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  messages?: Array<{ id: string; body: string; author: { id: string; name: string } | null; fromStaff: boolean; createdAt: string }>;
}

export interface Analytics {
  from: string;
  to: string;
  orderCount: number;
  cancelledCount: number;
  totalSales: number;
  averageOrderValue: number;
  byDay: Array<{ period: string; orders: number; sales: number }>;
  byWeek: Array<{ period: string; orders: number; sales: number }>;
  peakHours: Array<{ hour: number; orders: number }>;
  topProducts: Array<{ productId: string | null; name: string; quantity: number; sales: number }>;
  cancellationReasons: Array<{ reason: string; count: number }>;
  riders: Array<{ riderId: string; name: string; attempted: number; delivered: number; payout: number; avgRating: number | null }>;
}

/** A local shop selling on Brio Cart, as customers see it. */
export interface PublicShop {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  address: string;
  area: { id: string; name: string } | null;
  isOpen: boolean;
  /** Holiday mode: when it opens again, and the owner's note. */
  closedUntil?: string | null;
  closedNote?: string | null;
  prepMinutes: number;
  productCount?: number;
}

/** A product banner ("ad") on the home page or a category page. */
export interface Banner {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
  ctaLabel: string;
  href: string;
  theme: 'forest' | 'lime' | 'tomato' | 'turmeric' | string;
}
