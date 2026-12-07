import type { QuotationMetaField, QuotationRecord, QuotationType } from "./acs-types";

export const UNIVERSAL_HEAD_OFFICE_ADDRESS =
  "Head Office: 29/23/A, Ghosh Para Road, Barrackpore, Kolkata - 700120";
export const UNIVERSAL_HEAD_OFFICE_CONTACT =
  "www.advancecorporatesecurity.com | advancecorporatesecurityj@gmail.com";

export type MetaSource = Partial<
  Pick<
    QuotationRecord,
    | "quotationNo"
    | "dateLabel"
    | "toName"
    | "siteName"
    | "address"
    | "contactPerson"
    | "mobile"
    | "email"
    | "workType"
    | "dutyBasis"
    | "baseDuty"
    | "metaFields"
  >
>;

export type PackedMetaRow =
  | { kind: "full"; field: QuotationMetaField }
  | { kind: "pair"; left: QuotationMetaField; right: QuotationMetaField };

const CORE_META_KEYS = [
  "quotationNo",
  "dateLabel",
  "toName",
  "siteName",
  "address",
  "contactPerson",
  "mobile",
  "email",
  "workType",
  "dutyBasis",
  "baseDuty",
] as const;

type CoreMetaKey = (typeof CORE_META_KEYS)[number];

/** Returns default metadata rows for each of the 3 ACS quotation variants. */
export function buildDefaultMetaFields(
  type: QuotationType,
  source: MetaSource
): QuotationMetaField[] {
  const qNo = source.quotationNo || "";
  const dLabel = source.dateLabel || "";
  const toVal = source.toName || "";
  const siteVal = source.siteName || "";
  const addrVal = source.address || "";
  const contactVal = source.contactPerson || "";
  const mobVal = source.mobile || "";
  const emailVal = source.email || "";
  const workVal = source.workType || "";
  const dutyVal = source.dutyBasis || "";
  const baseVal = source.baseDuty || "";

  if (type === "SECURITY_GUARD") {
    return [
      { id: "quotationNo", label: "QUOTATION NO.", value: qNo, enabled: true },
      { id: "dateLabel", label: "DATE", value: dLabel, enabled: true },
      { id: "toName", label: "TO", value: toVal, enabled: true },
      { id: "email", label: "EMAIL", value: emailVal || mobVal || siteVal, enabled: true },
      { id: "workType", label: "WORK TYPE", value: workVal || "Security Guard", enabled: true },
      {
        id: "dutyBasis",
        label: "DUTY BASIS",
        value: dutyVal || "08 hours/day | 26 days/month",
        enabled: true,
      },
      { id: "siteName", label: "SITE", value: siteVal, enabled: false },
      { id: "address", label: "ADDRESS", value: addrVal, enabled: false, fullWidth: true },
      { id: "mobile", label: "MOBILE", value: mobVal, enabled: false },
    ];
  }

  if (type === "PER_DAY") {
    return [
      { id: "quotationNo", label: "QUOTATION NO.", value: qNo, enabled: true },
      { id: "dateLabel", label: "DATE", value: dLabel, enabled: true },
      { id: "toName", label: "TO", value: toVal, enabled: true },
      { id: "siteName", label: "SITE", value: siteVal || addrVal, enabled: true },
      {
        id: "contactPerson",
        label: "KIND ATTN.",
        value: contactVal || "Authorized Signatory",
        enabled: true,
      },
      { id: "mobile", label: "MOBILE", value: mobVal, enabled: true },
      { id: "dutyBasis", label: "DUTY BASIS", value: dutyVal || "Per day / per head", enabled: true },
      { id: "baseDuty", label: "BASE DUTY", value: baseVal || "12 Hrs / 26 Days", enabled: true },
      { id: "email", label: "EMAIL", value: emailVal, enabled: false },
      { id: "address", label: "ADDRESS", value: addrVal, enabled: false, fullWidth: true },
    ];
  }

  return [
    { id: "quotationNo", label: "QUOTATION NO.", value: qNo, enabled: true },
    { id: "dateLabel", label: "DATE", value: dLabel, enabled: true },
    { id: "toName", label: "TO", value: toVal, enabled: true },
    { id: "siteName", label: "SITE", value: siteVal, enabled: true },
    { id: "address", label: "ADDRESS", value: addrVal, enabled: true, fullWidth: true },
    { id: "mobile", label: "MOBILE", value: mobVal, enabled: true },
    { id: "email", label: "EMAIL", value: emailVal, enabled: true },
    { id: "workType", label: "WORK TYPE", value: workVal, enabled: true },
    { id: "dutyBasis", label: "DUTY BASIS", value: dutyVal, enabled: true },
  ];
}

export function resolveMetaFields(
  type: QuotationType,
  source: MetaSource
): QuotationMetaField[] {
  if (Array.isArray(source.metaFields) && source.metaFields.length > 0) {
    return source.metaFields;
  }
  return buildDefaultMetaFields(type, source);
}

export function getEnabledMetaFields(
  type: QuotationType,
  source: MetaSource
): QuotationMetaField[] {
  return resolveMetaFields(type, source).filter(
    (f) => f.enabled !== false && (f.label.trim().length > 0 || f.value.trim().length > 0)
  );
}

/** Packs enabled top metadata fields into balanced 2-column or full-width rows. */
export function packMetaRows(fields: QuotationMetaField[]): PackedMetaRow[] {
  const rows: PackedMetaRow[] = [];
  let pending: QuotationMetaField | null = null;
  for (const field of fields) {
    if (field.fullWidth) {
      if (pending) {
        rows.push({ kind: "full", field: pending });
        pending = null;
      }
      rows.push({ kind: "full", field });
    } else if (!pending) {
      pending = field;
    } else {
      rows.push({ kind: "pair", left: pending, right: field });
      pending = null;
    }
  }
  if (pending) {
    rows.push({ kind: "full", field: pending });
  }
  return rows;
}

/** Synchronizes core top-level draft fields from edited metaFields array. */
export function syncDraftWithMetaFields<T extends MetaSource>(
  draft: T,
  nextMetaFields: QuotationMetaField[]
): T {
  const next: T = { ...draft, metaFields: nextMetaFields };
  for (const key of CORE_META_KEYS) {
    const match = nextMetaFields.find((f) => f.id === key);
    if (match) {
      (next as Record<CoreMetaKey, string>)[key] = match.value;
    }
  }
  return next;
}

/** Applies a partial core field update (e.g. Site quick-fill or Date change) into metaFields too. */
export function applyCorePatchToMetaFields<T extends MetaSource>(
  draft: T,
  type: QuotationType,
  patch: Partial<Pick<QuotationRecord, CoreMetaKey>>
): T {
  const updated = { ...draft, ...patch };
  const baseFields = resolveMetaFields(type, updated);
  const nextFields = baseFields.map((field) => {
    if ((CORE_META_KEYS as readonly string[]).includes(field.id)) {
      const k = field.id as CoreMetaKey;
      if (patch[k] !== undefined) {
        return { ...field, value: String(patch[k] ?? "") };
      }
    }
    return field;
  });
  return { ...updated, metaFields: nextFields };
}

/** Resolves recipient name safely even if client switched off/renamed default TO field. */
export function getMetaRecipientFallback(source: MetaSource): string {
  const direct = String(source.toName || "").trim();
  if (direct) return direct;
  const fromMeta = (source.metaFields || []).find(
    (f) => f.enabled !== false && f.value.trim().length > 0 && /^(to|client|recipient|kind attn)/i.test(f.label)
  );
  if (fromMeta) return fromMeta.value.trim();
  const anyEnabled = (source.metaFields || []).find(
    (f) => f.enabled !== false && f.value.trim().length > 0 && !/^(quotation|date)/i.test(f.label)
  );
  return anyEnabled?.value.trim() || "";
}

export function escPrintHtml(str: string): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
