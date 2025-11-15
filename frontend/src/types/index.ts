// User Types
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
  defaultLocation?: string;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ORDER_TAKER = 'ORDER_TAKER',
  PRODUCTION_ADMIN = 'PRODUCTION_ADMIN',
  PRODUCTION_WORKER = 'PRODUCTION_WORKER',
  WAREHOUSE_MANAGER = 'WAREHOUSE_MANAGER',
  STORE_MANAGER = 'STORE_MANAGER',
  STORE_CASHIER = 'STORE_CASHIER',
}

// Location Types
export interface Location {
  id: string;
  name: string;
  type: LocationType;
  address: Address;
  phone?: string;
  email?: string;
  managerId?: string;
  manager?: User;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export enum LocationType {
  PRODUCTION = 'PRODUCTION',
  WAREHOUSE = 'WAREHOUSE',
  STORE = 'STORE',
}

export interface Address {
  street: string;
  city: string;
  state: string;
  zip: string;
  country: string;
}

// Customer Types
export interface Customer {
  id: string;
  name: string;
  type: CustomerType;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: Address;
  businessType?: string;
  paymentTerms?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export enum CustomerType {
  CUSTOMER = 'CUSTOMER',
  VENDOR = 'VENDOR',
}

// Order Types
export interface CustomOrder {
  id: string;
  orderNumber: string;
  vendorId: string;
  vendor?: Customer;
  orderTakerId: string;
  orderTaker?: User;
  title: string;
  description?: string;
  requirements: Record<string, any>;
  specifications?: Record<string, any>;
  locationAddress: Address;
  images: string[];
  estimatedQuantity: number;
  targetDate: string;
  status: OrderStatus;
  adminNotes?: string;
  totalEstimatedCost?: number;
  approvedBy?: string;
  approver?: User;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export enum OrderStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  APPROVED = 'APPROVED',
  ASSIGNED = 'ASSIGNED',
  IN_PRODUCTION = 'IN_PRODUCTION',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

// Production Types
export interface ProductionStage {
  id: string;
  name: string;
  description?: string;
  sequenceOrder: number;
  estimatedDurationHours: number;
  checklistItems: string[];
  requiredSkills: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderProductionTracking {
  id: string;
  orderId: string;
  order?: CustomOrder;
  productionStageId: string;
  productionStage?: ProductionStage;
  locationId: string;
  location?: Location;
  assignedWorkerId?: string;
  assignedWorker?: User;
  status: TaskStatus;
  startTime?: string;
  endTime?: string;
  checklistCompletion?: Record<string, boolean>;
  notes?: string;
  actualDurationMinutes?: number;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export enum TaskStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  ON_HOLD = 'ON_HOLD',
}

// Material Types
export interface Material {
  id: string;
  name: string;
  code: string;
  category?: string;
  unitOfMeasure: string;
  currentStock: number;
  minimumStockLevel: number;
  unitCost: number;
  supplierId?: string;
  supplier?: Customer;
  storageLocation?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BillOfMaterial {
  id: string;
  productType: string;
  materialId: string;
  material?: Material;
  quantityRequired: number;
  unitOfMeasure: string;
  wastagePercentage: number;
  productionStageId: string;
  productionStage?: ProductionStage;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MaterialConsumption {
  id: string;
  orderId: string;
  order?: CustomOrder;
  materialId: string;
  material?: Material;
  quantityPlanned: number;
  quantityActual: number;
  unitCost: number;
  totalCost: number;
  consumptionDate: string;
  recordedBy: string;
  recorder?: User;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// Product Types
export interface FinishedProduct {
  id: string;
  orderId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  sellingPrice: number;
  productionCompletionDate: string;
  qualityStatus: QualityStatus;
  images: string[];
  storageLocation?: string;
  createdAt: string;
  updatedAt: string;
}

export enum QualityStatus {
  PASSED = 'PASSED',
  FAILED = 'FAILED',
  NEEDS_REWORK = 'NEEDS_REWORK',
}

// Inventory Types
export interface Inventory {
  id: string;
  productId: string;
  product?: FinishedProduct;
  locationId: string;
  location?: Location;
  batchId?: string;
  quantity: number;
  quantityReserved: number;
  lastUpdated: string;
  updatedBy: string;
}

export interface StockTransfer {
  id: string;
  fromLocationId: string;
  fromLocation?: Location;
  toLocationId: string;
  toLocation?: Location;
  productId: string;
  product?: FinishedProduct;
  batchId?: string;
  quantity: number;
  transferDate: string;
  status: TransferStatus;
  initiatedBy: string;
  initiator?: User;
  approvedBy?: string;
  approver?: User;
  trackingNumber?: string;
  receivedBy?: string;
  receiver?: User;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export enum TransferStatus {
  PENDING = 'PENDING',
  IN_TRANSIT = 'IN_TRANSIT',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

// Sales Types
export interface Sale {
  id: string;
  storeLocationId: string;
  storeLocation?: Location;
  cashierId: string;
  cashier?: User;
  customerId?: string;
  customer?: Customer;
  saleDate: string;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: SaleStatus;
  items: SaleItem[];
  createdAt: string;
  updatedAt: string;
}

export interface SaleItem {
  id: string;
  saleId: string;
  productId: string;
  product?: FinishedProduct;
  batchId?: string;
  quantity: number;
  unitPrice: number;
  discountPercentage: number;
  lineTotal: number;
  createdAt: string;
}

export enum PaymentMethod {
  CASH = 'CASH',
  CARD = 'CARD',
  MOBILE = 'MOBILE',
  CREDIT = 'CREDIT',
}

export enum PaymentStatus {
  PAID = 'PAID',
  PARTIAL = 'PARTIAL',
  PENDING = 'PENDING',
}

export enum SaleStatus {
  COMPLETED = 'COMPLETED',
  RETURNED = 'RETURNED',
  CANCELLED = 'CANCELLED',
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: PaginationInfo;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

// Form Types
export interface LoginFormData {
  email: string;
  password: string;
}

export interface RegisterFormData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role?: UserRole;
  defaultLocation?: string;
}

// Auth Types
export interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginFormData) => Promise<void>;
  logout: () => void;
  register: (userData: RegisterFormData) => Promise<void>;
  updateUser: (userData: Partial<User>) => void;
}

// Chart Data Types
export interface ChartData {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    backgroundColor?: string[];
    borderColor?: string[];
    borderWidth?: number;
  }[];
}

// Dashboard Types
export interface DashboardStats {
  totalOrders: number;
  ordersInProgress: number;
  completedOrders: number;
  totalRevenue: number;
  lowStockItems: number;
  pendingTransfers: number;
  activeProductionTasks: number;
  overdueTasks: number;
}