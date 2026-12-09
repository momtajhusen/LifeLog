export type FieldType =
  | 'text'
  | 'number'
  | 'date'
  | 'money'
  | 'weight'
  | 'area'
  | 'boolean'
  | 'select';

export type FieldDefinition = {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: string[];
  encrypted?: boolean;
  unitHint?: string;
};

export type AssetType = {
  _id: string;
  key: string;
  name: string;
  description?: string;
  icon?: string;
  isSystem?: boolean;
  fields: FieldDefinition[];
};

export type OwnerShare = {
  personId?: string;
  name: string;
  sharePercent: number;
};

export type Asset = {
  _id: string;
  id?: string;
  name: string;
  typeId: string;
  typeKey: string;
  owners: OwnerShare[];
  acquiredDate?: string;
  acquiredMethod?: 'purchase' | 'inheritance' | 'gift' | 'transfer' | 'other';
  costPaisa?: number;
  currentValuePaisa?: number;
  status: 'active' | 'sold' | 'gifted' | 'lost' | 'archived';
  papersLocation?: string;
  nominee?: { personId?: string; name: string };
  tags: string[];
  notes?: string;
  attachments?: Array<{
    name: string;
    mimeType?: string;
    size?: number;
    uri?: string;
  }>;
  customValues: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
};

export type User = {
  id: string;
  email: string;
  name: string;
};

export type ActivityCategory =
  | 'assets'
  | 'documents'
  | 'auth'
  | 'security'
  | 'system';

export type DocumentCategory =
  | 'land'
  | 'identity'
  | 'vehicle'
  | 'insurance'
  | 'investment'
  | 'receipt'
  | 'other';

export type VaultDocumentFile = {
  name: string;
  mimeType?: string;
  size?: number;
  uri?: string;
};

export type VaultDocument = {
  _id: string;
  id?: string;
  title: string;
  category: DocumentCategory;
  /** One or more images / PDFs */
  files?: VaultDocumentFile[];
  fileCount?: number;
  /** Primary / legacy first file */
  fileName: string;
  mimeType?: string;
  size?: number;
  uri?: string;
  assetId?: string;
  notes?: string;
  tags?: string[];
  createdAt?: string;
  updatedAt?: string;
};

export type ActivityNotification = {
  _id: string;
  id?: string;
  category: ActivityCategory;
  action: string;
  title: string;
  message: string;
  entityType?: string;
  entityId?: string;
  meta?: Record<string, unknown>;
  read: boolean;
  createdAt?: string;
};

export type PlanCategory =
  | 'home'
  | 'education'
  | 'emergency'
  | 'land'
  | 'vehicle'
  | 'wedding'
  | 'trip'
  | 'other';

export type PlanStatus = 'active' | 'completed' | 'paused';

export type PlanContribution = {
  _id?: string;
  amountPaisa: number;
  note?: string;
  date?: string;
};

export type VaultPlan = {
  _id: string;
  id?: string;
  title: string;
  category: PlanCategory;
  targetPaisa: number;
  savedPaisa: number;
  progressPct?: number;
  targetDate?: string;
  destination?: string;
  status: PlanStatus;
  notes?: string;
  contributions?: PlanContribution[];
  createdAt?: string;
  updatedAt?: string;
};

export type PlanSummary = {
  totalTargetPaisa: number;
  totalSavedPaisa: number;
  overallPct: number;
  activeCount: number;
  completedCount: number;
  totalCount: number;
};

export type AuthResponse = {
  user: User;
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
};

export type ApiError = {
  success: false;
  error: { message: string; code?: string };
};

export type ApiSuccess<T> = {
  success: true;
  data: T;
};
