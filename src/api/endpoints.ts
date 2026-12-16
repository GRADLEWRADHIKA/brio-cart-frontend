import type { CheckoutInput, OrderAddressInput, RiderRegisterInput, ShopperPreferences, ShopRegisterInput } from '@shared';
import { api, request } from './client';
import { API_BASE } from '@/config/env';
import type { Address, AppNotification, PincodeInfo, ProductQuestion, Banner, AvailableOrder, CartValidation, Category, NotificationPage, Order, Product, ProductPage, PublicShop, ReturnRequestRow, RiderCash, RiderEarnings, SlotDay, TicketView, WalletView, RiderProfile, StoreInfo, User } from '@/types';

export interface ProductFilters {
  category?: string;
  collection?: string;
  /** Shop slug: only that shop's products. */
  shop?: string;
  q?: string;
  sort?: 'relevance' | 'price_asc' | 'price_desc' | 'popular' | 'name';
  inStock?: boolean;
  page?: number;
  pageSize?: number;
  section?: 'FRESH' | 'GROCERY' | 'HANDMADE';
  /** Shopper's location: a Brio Cart area id, or a state code for courier delivery. */
  area?: string;
  ship?: string;
  /** First-visit answers (comma-separated lists). */
  age?: string;
  taste?: string;
  health?: string;
  interest?: string;
}

export const catalogApi = {
  /** Product banners for the home page, or a category's page. */
  banners: (category?: string) => api.get<{ items: Banner[] }>('/banners', { category }).then((r) => r.items),
  store: () => api.get<StoreInfo>('/store'),
  categories: () => api.get<{ items: Category[] }>('/categories').then((r) => r.items),
  products: (f: ProductFilters, signal?: AbortSignal) =>
    api.get<ProductPage>('/products', { ...f, inStock: f.inStock ? 'true' : undefined }, signal),
  product: (slug: string) => api.get<{ product: Product; related: Product[] }>(`/products/${encodeURIComponent(slug)}`),
  /** "Recommended for you": same location and preference parameters as `products`. */
  recommended: (f: Pick<ProductFilters, 'area' | 'ship' | 'age' | 'taste' | 'health' | 'interest'>) =>
    api.get<{ items: Product[] }>('/products/recommended', f).then((r) => r.items),
  /** Answered questions about a product (and the signed-in customer's own waiting ones). */
  questions: (slug: string) => api.get<{ items: ProductQuestion[] }>(`/products/${encodeURIComponent(slug)}/questions`).then((r) => r.items),
  askQuestion: (slug: string, question: string) =>
    api.post<{ question: ProductQuestion }>(`/products/${encodeURIComponent(slug)}/questions`, { question }).then((r) => r.question),
  /** Any Indian PIN code → Brio Cart delivery area, or courier destination with delivery time. */
  pincode: (pin: string) => api.get<PincodeInfo>(`/location/${encodeURIComponent(pin)}`),
  /** GPS position → address to prefill and the PIN code's delivery details. */
  reverseLocation: (lat: number, lng: number) =>
    api.get<{ address: { pincode: string | null; line: string | null; locality: string | null; city: string | null; stateName: string | null }; location: PincodeInfo }>('/location/reverse', { lat, lng }),
  shops: () => api.get<{ items: PublicShop[] }>('/shops').then((r) => r.items),
  shop: (slug: string) => api.get<{ shop: PublicShop }>(`/shops/${encodeURIComponent(slug)}`).then((r) => r.shop),
  deliverySlots: (days = 3) => api.get<{ days: SlotDay[] }>('/delivery-slots', { days }).then((r) => r.days),
  /** `shipState`: price for a courier delivery to that state; `areaId`: for one of Brio Cart's areas. */
  validateCart: (items: Array<{ variantId: string; quantity: number }>, couponCode?: string, shipState?: string, areaId?: string) =>
    api.post<CartValidation>('/cart/validate', { items, couponCode: couponCode || undefined, shipState: shipState || undefined, areaId: (!shipState && areaId) || undefined }),
};

export interface ActiveDeliveryCode {
  orderNumber: string;
  accessKey: string | null;
  code: string;
  expiresAt: string | null;
  sellerName: string | null;
  riderName: string | null;
}

export const orderApi = {
  /** Delivery codes for orders on the road: the signed-in customer's, plus guest orders this device placed. */
  activeCodes: (orders: Array<{ orderNumber: string; key: string }>) =>
    api.post<{ items: ActiveDeliveryCode[] }>('/orders/active-codes', { orders }).then((r) => r.items),
  /** One Idempotency-Key per checkout attempt: a retried submit returns the original order. */
  create: (input: CheckoutInput) =>
    request<{ order: Order; orders?: Order[]; replayed: boolean }>('/orders', { method: 'POST', body: input, headers: { 'Idempotency-Key': input.idempotencyKey } }),
  get: (orderNumber: string, key?: string) =>
    api.get<{ order: Order }>(`/orders/${encodeURIComponent(orderNumber)}`, { key }).then((r) => r.order),
  /** Razorpay: the Razorpay order for this order's total (reused when Checkout is opened again). */
  razorpayOrder: (orderNumber: string, key?: string) =>
    api.post<{ keyId: string; amount: number; currency: string; testMode: boolean; razorpayOrderId: string | null; alreadyPaid: boolean }>(`/orders/${encodeURIComponent(orderNumber)}/razorpay/order`, { key }),
  /** Razorpay: the server checks the signature and the payment with Razorpay, then marks the order paid. */
  razorpayVerify: (orderNumber: string, d: { razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string }, key?: string) =>
    api.post<{ order: Order }>(`/orders/${encodeURIComponent(orderNumber)}/razorpay/verify`, { ...d, key }).then((r) => r.order),
  /** Unpaid online order → pay on delivery instead (UPI or cash). */
  switchToPayOnDelivery: (orderNumber: string, method: 'UPI_ON_DELIVERY' | 'COD', key?: string) =>
    api.post<{ order: Order }>(`/orders/${encodeURIComponent(orderNumber)}/payment-method`, { method, key }).then((r) => r.order),
  /** Courier tracking (Shiprocket) for an order sent outside the delivery areas; null when not available. */
  courierTracking: (orderNumber: string, key?: string) =>
    api
      .get<{ tracking: { status: string | null; etd: string | null; url: string | null; steps: Array<{ at: string; status: string; location: string | null }> } | null }>(
        `/orders/${encodeURIComponent(orderNumber)}/courier-tracking`,
        { key },
      )
      .then((r) => r.tracking),
  demoPay: (orderNumber: string, method: 'UPI' | 'CARD' | 'NETBANKING' | 'WALLET', key?: string) =>
    api.post<{ order: Order; reference: string }>(`/orders/${encodeURIComponent(orderNumber)}/demo-pay`, { key, method }),
  rate: (orderNumber: string, stars: number, comment?: string, key?: string, items?: Array<{ itemId: string; stars: number; review?: string }>) =>
    api.post<{ order: Order }>(`/orders/${encodeURIComponent(orderNumber)}/rate`, { key, stars, comment, items }).then((r) => r.order),
  /** Quality stars for items only (an order rated before item ratings existed). */
  rateItems: (orderNumber: string, items: Array<{ itemId: string; stars: number; review?: string }>, key?: string) =>
    api.post<{ order: Order }>(`/orders/${encodeURIComponent(orderNumber)}/rate-items`, { key, items }).then((r) => r.order),
  cancel: (orderNumber: string, key?: string) =>
    api.post<{ order: Order }>(`/orders/${encodeURIComponent(orderNumber)}/cancel`, { key }).then((r) => r.order),
  updateAddress: (orderNumber: string, data: OrderAddressInput, key?: string) =>
    api.patch<{ order: Order }>(`/orders/${encodeURIComponent(orderNumber)}/address`, { ...data, key }).then((r) => r.order),
};

export const authApi = {
  me: () => api.get<{ user: User }>('/auth/me').then((r) => r.user),
  login: (identifier: string, password: string) => api.post<{ user: User; token: string }>('/auth/login', { identifier, password }),
  register: (data: { name: string; phone: string; email?: string; password: string }) =>
    api.post<{ user: User; token: string }>('/auth/register', data),
  registerRider: (data: RiderRegisterInput) => api.post<{ user: User; token: string }>('/auth/register-rider', data),
  /** Shop owners sign up with their shop and can sell straight away. */
  registerShop: (data: ShopRegisterInput) => api.post<{ user: User; token: string }>('/auth/register-shop', data),
  /** First-run setup: is a super admin still needed, and is the page switched on (SETUP_CODE set)? */
  setupStatus: () => api.get<{ needed: boolean; enabled: boolean; codeSet: boolean; openReset?: boolean }>('/auth/setup'),
  /** Forgotten super admin login: new password (and optionally email), with the server's SETUP_CODE. */
  resetSuperAdmin: (data: { code?: string; identifier: string; password: string; newEmail?: string }) => api.post<{ user: User; token: string }>('/auth/setup/reset', data),
  setup: (data: { name: string; phone: string; email?: string; password: string; code: string }) => api.post<{ user: User; token: string }>('/auth/setup', data),
  logout: () => api.post<{ ok: true }>('/auth/logout'),
  /** Mobile number sign-in: sends a 6-digit code (shown on screen in demo mode). */
  requestOtp: (phone: string) =>
    api.post<{ sent: true; isNewUser: boolean; resendAfter: number; expiresInMinutes: number; demoCode?: string }>('/auth/otp/request', { phone }),
  verifyOtp: (data: { phone: string; code: string; name?: string }) => api.post<{ user: User; token: string; isNewUser: boolean }>('/auth/otp/verify', data),
};

export const accountApi = {
  /** "Tell me when it's back": pack sizes this person is waiting for. */
  stockAlerts: () => api.get<{ variantIds: string[] }>('/account/stock-alerts').then((r) => r.variantIds),
  addStockAlert: (variantId: string) => api.post<{ waiting: boolean; inStock: boolean }>('/account/stock-alerts', { variantId }),
  removeStockAlert: (variantId: string) => api.delete<void>(`/account/stock-alerts/${encodeURIComponent(variantId)}`),
  sessions: () => api.get<{ items: Array<{ id: string; userAgent: string | null; ip: string | null; createdAt: string; lastSeenAt: string; current: boolean }> }>('/account/sessions').then((r) => r.items),
  logoutOthers: () => api.post<{ ok: true; token: string }>('/account/sessions/logout-others'),
  exportData: () => api.get<Record<string, unknown>>('/account/export'),
  deleteAccount: (password: string) => request<{ ok: true }>('/account', { method: 'DELETE', body: { password } }),
  tickets: () => api.get<{ items: TicketView[] }>('/account/tickets').then((r) => r.items),
  ticket: (id: string) => api.get<{ ticket: TicketView }>(`/account/tickets/${id}`).then((r) => r.ticket),
  openTicket: (body: { subject: string; body: string; orderNumber?: string }) => api.post<{ ticket: TicketView }>('/account/tickets', body).then((r) => r.ticket),
  replyTicket: (id: string, body: string) => api.post<{ ticket: TicketView }>(`/account/tickets/${id}/messages`, { body }).then((r) => r.ticket),
  wallet: () => api.get<WalletView>('/account/wallet'),
  returns: () => api.get<{ items: ReturnRequestRow[] }>('/account/returns').then((r) => r.items),
  requestReturn: (orderNumber: string, reason: string) => api.post<{ request: ReturnRequestRow }>('/account/returns', { orderNumber, reason }).then((r) => r.request),
  updateProfile: (data: { name: string; email?: string }) => api.patch<{ user: User }>('/account/profile', data).then((r) => r.user),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post<{ ok: true; token: string }>('/account/password', { currentPassword, newPassword }),
  addresses: () => api.get<{ items: Address[] }>('/account/addresses').then((r) => r.items),
  createAddress: (data: unknown) => api.post<{ address: Address }>('/account/addresses', data).then((r) => r.address),
  updateAddress: (id: string, data: unknown) => api.put<{ address: Address }>(`/account/addresses/${id}`, data).then((r) => r.address),
  deleteAddress: (id: string) => api.delete<{ ok: true }>(`/account/addresses/${id}`),
  orders: () => api.get<{ items: Order[] }>('/account/orders').then((r) => r.items),
  /** First-visit answers kept on the account (null = never answered). */
  preferences: () => api.get<{ preferences: ShopperPreferences | null }>('/account/preferences').then((r) => r.preferences),
  savePreferences: (p: ShopperPreferences) => api.put<{ preferences: ShopperPreferences }>('/account/preferences', p).then((r) => r.preferences),
};

export const riderApi = {
  me: () => api.get<{ rider: RiderProfile }>('/rider/me').then((r) => r.rider),
  setOnline: (online: boolean) => api.patch<{ online: boolean }>('/rider/status', { online }).then((r) => r.online),
  orders: () => api.get<{ items: Order[] }>('/rider/orders').then((r) => r.items),
  history: (page = 1) => api.get<{ items: Order[]; total: number; page: number; totalPages: number }>('/rider/orders/history', { page }),
  available: () => api.get<{ items: AvailableOrder[]; online: boolean; locationKnown?: boolean; offerSeconds?: number }>('/rider/orders/available'),
  claim: (id: string) => api.post<{ order: Order }>(`/rider/orders/${id}/claim`).then((r) => r.order),
  /** Pass an order offered to this rider on to the next nearest one. */
  decline: (id: string) => api.post<{ ok: true }>(`/rider/orders/${id}/decline`),
  accept: (id: string) => api.post<{ order: Order }>(`/rider/orders/${id}/accept`).then((r) => r.order),
  reject: (id: string, reason?: string) => api.post<{ ok: true }>(`/rider/orders/${id}/reject`, { reason }),
  /** Shop orders need the shop's pickup code; Brio Cart's own don't. */
  pickup: (id: string, code?: string) => api.post<{ order: Order }>(`/rider/orders/${id}/pickup`, code ? { code } : {}).then((r) => r.order),
  start: (id: string) => api.post<{ order: Order }>(`/rider/orders/${id}/start`).then((r) => r.order),
  /** "I've arrived" at the customer's door (used when there's no pinned location or GPS is off). */
  arrived: (id: string) => api.post<{ order: Order }>(`/rider/orders/${id}/arrived`).then((r) => r.order),
  fail: (id: string, reason: string) => api.post<{ order: Order }>(`/rider/orders/${id}/fail`, { reason }).then((r) => r.order),
  /** `cashAmount` in rupees for cash on delivery; `cashCollected` for UPI on delivery. */
  deliver: (id: string, otp: string, cash: { cashCollected?: boolean; cashAmount?: number; cashDifferenceReason?: string }) =>
    api.post<{ order: Order }>(`/rider/orders/${id}/deliver`, { otp, ...cash }).then((r) => r.order),
  cash: () => api.get<RiderCash>('/rider/cash'),
  handover: (amount: number, note?: string) => api.post<{ settlement: { id: string } }>('/rider/cash/handover', { amount, note }),
  location: (lat: number, lng: number, accuracy?: number) => api.post<{ ok: true; ordersUpdated: number; arrived: number }>('/rider/location', { lat, lng, accuracy }),
  earnings: () => api.get<RiderEarnings>('/rider/earnings'),
};

export const notificationsApi = {
  list: (page = 1, pageSize = 20) => api.get<NotificationPage>('/notifications', { page, pageSize }),
  unreadCount: () => api.get<{ count: number }>('/notifications/unread-count').then((r) => r.count),
  markRead: (id: string) => api.post<{ notification: AppNotification }>(`/notifications/${id}/read`).then((r) => r.notification),
  markAllRead: () => api.post<{ ok: true; updated: number }>('/notifications/read-all'),
  pushKey: () => api.get<{ publicKey: string }>('/notifications/push/key').then((r) => r.publicKey),
  subscribePush: (sub: { endpoint: string; keys: { p256dh: string; auth: string } }) => api.post<{ ok: true }>('/notifications/push', sub),
  unsubscribePush: (endpoint: string) => api.delete<{ ok: true }>('/notifications/push', { endpoint }),
};

/** Direct link to the invoice PDF (the session cookie, or the guest access key, authorises it). */
export const invoiceUrl = (orderNumber: string, key?: string | null) =>
  `${API_BASE}/orders/${encodeURIComponent(orderNumber)}/invoice.pdf${key ? `?key=${encodeURIComponent(key)}` : ''}`;