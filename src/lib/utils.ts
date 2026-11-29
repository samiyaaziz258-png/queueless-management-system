import { Timestamp } from 'firebase/firestore';
import { OrganizationType, RecentTicketRef } from '../types/queue';

/**
 * Volumetric & pattern constraints synchronized verbatim with firebase-blueprint.json & firestore.rules.
 */
export const FIELD_LIMITS = {
  ORG_NAME_MIN: 2,
  ORG_NAME_MAX: 100,
  ORG_LOCATION_MIN: 2,
  ORG_LOCATION_MAX: 120,
  ORG_DESC_MAX: 300,
  SERVICE_NAME_MIN: 2,
  SERVICE_NAME_MAX: 100,
  SERVICE_DESC_MAX: 300,
  TOKEN_PREFIX_MIN: 1,
  TOKEN_PREFIX_MAX: 4,
  TOKEN_PREFIX_REGEX: /^[A-Z]{1,4}$/,
  CUSTOMER_NAME_MIN: 2,
  CUSTOMER_NAME_MAX: 80,
  NOTES_MAX: 120,
  TRACKING_REF_REGEX: /^QL-[A-Z0-9]{20,32}$/,
  ADMIN_NAME_MIN: 2,
  ADMIN_NAME_MAX: 80,
} as const;

const TRACKING_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const RECENT_TICKETS_KEY = 'queueless_recent_tickets_v1';

export function generatePrivateTrackingRef(): string {
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < 20; i++) {
    suffix += TRACKING_ALPHABET[bytes[i] % TRACKING_ALPHABET.length];
  }
  return `QL-${suffix}`;
}

export function normalizeTrackingRef(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, '');
}

export function isValidTrackingRefFormat(ref: string): boolean {
  return FIELD_LIMITS.TRACKING_REF_REGEX.test(normalizeTrackingRef(ref));
}

export function formatTokenNumber(prefix: string, sequence: number): string {
  const cleanPrefix = (prefix || 'Q')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, FIELD_LIMITS.TOKEN_PREFIX_MAX) || 'Q';
  return `${cleanPrefix}-${String(sequence).padStart(3, '0')}`;
}

export function formatTimestamp(ts?: Timestamp | null): string {
  if (!ts) return '—';
  const date = ts.toDate();
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(ts?: Timestamp | null): string {
  if (!ts) return '—';
  const date = ts.toDate();
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getOrgTypeLabel(type: OrganizationType): string {
  const map: Record<OrganizationType, string> = {
    university: 'University',
    clinic: 'Clinic',
    office: 'Office',
    bank: 'Bank',
    other: 'Organization',
  };
  return map[type] ?? 'Organization';
}

export function saveRecentTicketRef(item: RecentTicketRef): void {
  try {
    const existing = getRecentTicketRefs().filter(
      (t) => t.trackingRef !== item.trackingRef
    );
    const updated = [item, ...existing].slice(0, 5);
    localStorage.setItem(RECENT_TICKETS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function getRecentTicketRefs(): RecentTicketRef[] {
  try {
    const raw = localStorage.getItem(RECENT_TICKETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
