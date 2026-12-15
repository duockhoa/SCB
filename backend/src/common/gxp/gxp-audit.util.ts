import { BadRequestException } from '@nestjs/common';

export interface GxpActorContext {
  id: number | null;
  email: string | null;
  name: string | null;
  ip: string | null;
  userAgent: string | null;
}

export interface GxpAuditEntry {
  module: 'HO_SO' | 'GIAY_CHUNG_NHAN' | 'RBAC' | 'AUTH' | 'UPLOAD' | 'SETTINGS';
  entityType: string;
  entityId: string | number;
  action: string;
  actor?: Partial<GxpActorContext> | null;
  oldValue?: unknown;
  newValue?: unknown;
  changedFields?: string[];
  reasonForChange?: string | null;
}

const SENSITIVE_KEY_PATTERN = /password|pass|mat_khau|token|secret|authorization|cookie|api_key/i;

export function extractGxpActor(req?: any): GxpActorContext {
  const user = req?.user;
  const xff = req?.headers?.['x-forwarded-for'];
  const ip = typeof xff === 'string'
    ? xff.split(',')[0].trim()
    : (req?.ip || req?.socket?.remoteAddress || null);
  const userAgent = typeof req?.headers?.['user-agent'] === 'string'
    ? req.headers['user-agent'].slice(0, 500)
    : null;

  return {
    id: user?.userId ? Number(user.userId) : null,
    email: user?.email || null,
    name: user?.name || user?.username || null,
    ip,
    userAgent,
  };
}

export function redactSensitivePayload(value: unknown, depth = 0): unknown {
  if (depth > 8 || value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitivePayload(item, depth + 1));
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactSensitivePayload(v, depth + 1);
      }
    }
    return out;
  }
  return value;
}

function normalizeForCompare(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return v.toISOString();
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

export function computeFieldDiff(
  before: Record<string, any> | null | undefined,
  after: Record<string, any> | null | undefined,
  ignoreKeys: string[] = ['updated_at', 'created_at', 'updated_by_id', 'co_so', 'loai_gcn', 'co_quan', 'nguoi_phu_trach', 'lich_su_duy_tri', 'loai_ho_so', 'tinh_trang', 'tai_lieu', 'nhat_ky'],
): {
  changedFields: string[];
  oldDiff: Record<string, unknown>;
  newDiff: Record<string, unknown>;
} {
  const ignore = new Set(ignoreKeys);
  const keys = new Set([
    ...Object.keys(before || {}),
    ...Object.keys(after || {}),
  ]);

  const changedFields: string[] = [];
  const oldDiff: Record<string, unknown> = {};
  const newDiff: Record<string, unknown> = {};

  for (const key of keys) {
    if (ignore.has(key) || SENSITIVE_KEY_PATTERN.test(key)) continue;
    const prevVal = before?.[key] ?? null;
    const nextVal = after?.[key] ?? null;
    if (normalizeForCompare(prevVal) !== normalizeForCompare(nextVal)) {
      changedFields.push(key);
      oldDiff[key] = prevVal instanceof Date ? prevVal.toISOString() : prevVal;
      newDiff[key] = nextVal instanceof Date ? nextVal.toISOString() : nextVal;
    }
  }

  return { changedFields, oldDiff, newDiff };
}

export function assertDeleteReason(reason?: string | null, minLength = 5): string {
  const trimmed = (reason || '').trim();
  if (trimmed.length < minLength) {
    throw new BadRequestException(
      `Bắt buộc nhập lý do xóa (tối thiểu ${minLength} ký tự) theo quy chuẩn toàn vẹn dữ liệu ALCOA+`,
    );
  }
  return trimmed;
}

export async function writeGxpAudit(tx: any, entry: GxpAuditEntry) {
  return tx.gxp_audit_log.create({
    data: {
      module: entry.module,
      entity_type: entry.entityType,
      entity_id: String(entry.entityId),
      action: entry.action,
      actor_id: entry.actor?.id ?? null,
      actor_email: entry.actor?.email ?? null,
      actor_name: entry.actor?.name ?? null,
      old_value: entry.oldValue !== undefined ? (redactSensitivePayload(entry.oldValue) as any) : undefined,
      new_value: entry.newValue !== undefined ? (redactSensitivePayload(entry.newValue) as any) : undefined,
      changed_fields: entry.changedFields && entry.changedFields.length > 0 ? entry.changedFields : undefined,
      reason_for_change: entry.reasonForChange?.trim() || null,
      ip_address: entry.actor?.ip ?? null,
      user_agent: entry.actor?.userAgent ?? null,
    },
  });
}
