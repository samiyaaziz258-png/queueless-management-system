import { Timestamp } from 'firebase/firestore';

export type OrganizationType = 'university' | 'clinic' | 'office' | 'bank' | 'other';

export type QueueEntryStatus =
  | 'waiting'
  | 'serving'
  | 'completed'
  | 'skipped'
  | 'cancelled';

export interface Organization {
  id: string;
  name: string;
  type: OrganizationType;
  location: string;
  description: string;
  isActive: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface QueueService {
  id: string;
  organizationId: string;
  organizationName: string;
  organizationType: OrganizationType;
  name: string;
  description: string;
  tokenPrefix: string;
  estimatedMinutesPerCustomer: number;
  isActive: boolean;
  currentServingEntryId: string | null;
  currentServingToken: string | null;
  currentServingSequence: number | null;
  waitingCount: number;
  waitingSequences: number[];
  completedTodayCount: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface QueueEntry {
  id: string;
  trackingRef: string;
  serviceId: string;
  serviceName: string;
  organizationId: string;
  organizationName: string;
  customerName: string;
  notes?: string | null;
  tokenNumber: string;
  sequenceNumber: number;
  status: QueueEntryStatus;
  joinedAt?: Timestamp | null;
  calledAt?: Timestamp | null;
  completedAt?: Timestamp | null;
  skippedAt?: Timestamp | null;
  cancelledAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AdminProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'superadmin';
  isActive: boolean;
  createdAt?: Timestamp | null;
}

export interface RecentTicketRef {
  trackingRef: string;
  tokenNumber: string;
  serviceName: string;
  organizationName: string;
  createdAtIso: string;
}
