export type Language = 'en' | 'fr' | 'rw';

export type ThemeMode = 'light' | 'dark' | 'system' | 'custom';

export type WorkspaceMode = 'simple' | 'professional';

export type PlanType = 'free' | 'starter' | 'premium' | 'lifetime';

export type BusinessType = 
  | 'retail'
  | 'supermarket'
  | 'restaurant'
  | 'garage'
  | 'salon'
  | 'school'
  | 'transport'
  | 'logistics'
  | 'tourism'
  | 'realEstate'
  | 'freelancer'
  | 'serviceProvider'
  | 'sme'
  | 'other';

export interface Business {
  id: string;
  name: string;
  type: BusinessType;
  location: string;
  phone: string;
  email?: string;
  logo?: string;
  description?: string;
  website?: string;
  model: 'products' | 'services' | 'both' | 'restaurant' | 'retail' | 'garage' | 'salon' | 'school' | 'transport' | 'other';
  createdAt: string;
  updatedAt: string;
  plan: PlanType;
  ownerId: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  language: Language;
  theme: ThemeMode;
  workspaceMode: WorkspaceMode;
  browseAnonymously: boolean;
  stopTrackingProfile: boolean;
  businessIds: string[];
  createdAt: string;
}

export interface Product {
  id: string;
  businessId: string;
  name: string;
  description?: string;
  sellingPrice: number;
  costPrice?: number;
  category?: string;
  unit: string;
  image?: string;
  stockManaged: boolean;
  currentStock: number;
  lowStockThreshold: number;
  sku?: string;
  barcode?: string;
  isService: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Sale {
  id: string;
  businessId: string;
  customerId?: string;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  total: number;
  paymentStatus: 'paid' | 'partial' | 'unpaid' | 'refunded' | 'cancelled';
  payments: Payment[];
  remainingAmount: number;
  status: 'completed' | 'cancelled' | 'refunded';
  createdAt: string;
  updatedAt: string;
}

export interface SaleItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Payment {
  id: string;
  businessId: string;
  amount: number;
  method: 'cash' | 'mobile_money' | 'bank' | 'other';
  relatedType: 'sale' | 'purchase' | 'customer_balance' | 'supplier_balance' | 'expense';
  relatedId: string;
  notes?: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  businessId: string;
  name: string;
  amount: number;
  category: string;
  date: string;
  paymentMethod: 'cash' | 'mobile_money' | 'bank' | 'other';
  description?: string;
  supplierId?: string;
  receiptImage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  businessId: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  notes?: string;
  balance: number;
  createdAt: string;
  updatedAt: string;
}

export interface Purchase {
  id: string;
  businessId: string;
  supplierId?: string;
  items: PurchaseItem[];
  subtotal: number;
  discount: number;
  total: number;
  paymentStatus: 'paid' | 'partial' | 'unpaid';
  payments: Payment[];
  remainingAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitCost: number;
  total: number;
}

export interface Supplier {
  id: string;
  businessId: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  balance: number;
  createdAt: string;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  businessId: string;
  productId: string;
  quantityChange: number;
  type: 'sale' | 'purchase' | 'adjustment' | 'return' | 'waste' | 'initial';
  reason?: string;
  referenceId?: string;
  createdAt: string;
}

export interface ProfileEvent {
  id: string;
  profileId: string;
  sessionId: string;
  viewerUserId?: string;
  eventType: 'view' | 'click' | 'scroll' | 'contact' | 'product_view' | 'follow' | 'share';
  target?: string;
  path: string;
  occurredAt: string;
  deviceType: 'mobile' | 'desktop' | 'tablet';
  browserFamily: string;
  country?: string;
  city?: string;
  referrerType: 'direct' | 'search' | 'external' | 'social' | 'qr' | 'unknown';
  dwellMs?: number;
}

export interface VisitorActivity {
  sessionId: string;
  viewerUserId?: string;
  visitorName?: string;
  visitorAvatar?: string;
  isAnonymous: boolean;
  firstVisit: string;
  lastVisit: string;
  deviceType: 'mobile' | 'desktop' | 'tablet';
  browserFamily: string;
  country?: string;
  city?: string;
  actions: VisitorAction[];
  totalTimeSpent: number;
  referrerType: string;
}

export interface VisitorAction {
  type: ProfileEvent['eventType'];
  target?: string;
  path: string;
  timestamp: string;
  dwellMs?: number;
}

export interface ProfileInsightsData {
  profileViews: number;
  uniqueVisitors: number;
  actions: number;
  avgTimeOnProfile: number;
  viewsChange: number | null;
  visitorsChange: number | null;
  actionsChange: number | null;
  timeSeries: TimeSeriesPoint[];
  visitorActivities: VisitorActivity[];
  topViewed: {
    products: { id: string; name: string; views: number }[];
    sections: { name: string; views: number }[];
    links: { url: string; clicks: number }[];
  };
}

export interface TimeSeriesPoint {
  timestamp: string;
  views: number;
  uniqueVisitors: number;
}

export interface DashboardStats {
  moneyReceivedToday: number;
  salesToday: number;
  expensesToday: number;
  estimatedProfit: number;
  outstandingBalances: number;
  lowStockCount: number;
}

export interface QuickAction {
  id: string;
  label: string;
  icon: string;
  href: string;
  businessTypes?: BusinessType[];
  planRequired?: PlanType[];
}

export interface IndustryConfig {
  businessType: BusinessType;
  dashboardWidgets: string[];
  quickActions: QuickAction[];
  mainActivities: string[];
  relevantReports: string[];
}

export interface Entitlements {
  dashboard: boolean;
  sales: boolean;
  products: boolean;
  inventory: boolean;
  expenses: boolean;
  customers: boolean;
  debtTracking: boolean;
  purchases: boolean;
  reports: boolean;
  koraFind: boolean;
  businessProfile: boolean;
  offline: boolean;
  voice: boolean;
  voiceCommerce: boolean;
  riseBusiness: boolean;
  trustScore: boolean;
  qrOrdering: boolean;
  supplierMarketplace: boolean;
  websiteStudio: boolean;
  api: boolean;
  videoMeet: boolean;
  agent: boolean;
  advancedReports: boolean;
  forecasting: boolean;
  automation: boolean;
  integrations: boolean;
  teamManagement: boolean;
  multiBranch: boolean;
  customBranding: boolean;
}

export const PLAN_ENTITLEMENTS: Record<PlanType, Entitlements> = {
  free: {
    dashboard: true,
    sales: true,
    products: true,
    inventory: true,
    expenses: true,
    customers: true,
    debtTracking: true,
    purchases: true,
    reports: true,
    koraFind: true,
    businessProfile: true,
    offline: true,
    // Kora Voice (local speech entry) ships on every plan — only the paid
    // voice-commerce features stay locked.
    voice: true,
    voiceCommerce: false,
    riseBusiness: false,
    trustScore: false,
    qrOrdering: false,
    supplierMarketplace: false,
    websiteStudio: false,
    api: false,
    videoMeet: false,
    agent: false,
    advancedReports: false,
    forecasting: false,
    automation: false,
    integrations: false,
    teamManagement: false,
    multiBranch: false,
    customBranding: false,
  },
  starter: {
    dashboard: true,
    sales: true,
    products: true,
    inventory: true,
    expenses: true,
    customers: true,
    debtTracking: true,
    purchases: true,
    reports: true,
    koraFind: true,
    businessProfile: true,
    offline: true,
    voice: true,
    voiceCommerce: false,
    riseBusiness: true,
    trustScore: false,
    qrOrdering: false,
    supplierMarketplace: false,
    websiteStudio: false,
    api: false,
    videoMeet: false,
    agent: false,
    advancedReports: false,
    forecasting: false,
    automation: false,
    integrations: false,
    teamManagement: false,
    multiBranch: false,
    customBranding: false,
  },
  premium: {
    dashboard: true,
    sales: true,
    products: true,
    inventory: true,
    expenses: true,
    customers: true,
    debtTracking: true,
    purchases: true,
    reports: true,
    koraFind: true,
    businessProfile: true,
    offline: true,
    voice: true,
    voiceCommerce: true,
    riseBusiness: true,
    trustScore: true,
    qrOrdering: true,
    supplierMarketplace: true,
    websiteStudio: true,
    api: true,
    videoMeet: true,
    agent: true,
    advancedReports: true,
    forecasting: true,
    automation: true,
    integrations: true,
    teamManagement: true,
    multiBranch: true,
    customBranding: true,
  },
  lifetime: {
    dashboard: true,
    sales: true,
    products: true,
    inventory: true,
    expenses: true,
    customers: true,
    debtTracking: true,
    purchases: true,
    reports: true,
    koraFind: true,
    businessProfile: true,
    offline: true,
    voice: true,
    voiceCommerce: true,
    riseBusiness: true,
    trustScore: true,
    qrOrdering: true,
    supplierMarketplace: true,
    websiteStudio: true,
    api: true,
    videoMeet: true,
    agent: true,
    advancedReports: true,
    forecasting: true,
    automation: true,
    integrations: true,
    teamManagement: true,
    multiBranch: true,
    customBranding: true,
  },
};

export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  retail: 'Retail Shop',
  supermarket: 'Supermarket',
  restaurant: 'Restaurant',
  garage: 'Garage',
  salon: 'Salon',
  school: 'School',
  transport: 'Transport',
  logistics: 'Logistics',
  tourism: 'Tourism',
  realEstate: 'Real Estate',
  freelancer: 'Freelancer',
  serviceProvider: 'Service Provider',
  sme: 'SME',
  other: 'Other',
};