import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Calculator,
  Copy,
  Eye,
  FileDown,
  FileText,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { StatCard } from "@/components/acs/StatCard";
import { formatQuotationDateLabel } from "@/components/quotations/MonthlyQuotationPreview";
import {
  BreakdownQuotationPreview,
  printBreakdownQuotationPdf,
  quotationRecordToBreakdownDraft,
  type BreakdownQuotationDraft,
} from "@/components/quotations/BreakdownQuotationPreview";
import { useAcsStore } from "@/lib/acs-store";
import type {
  QuotationBreakdownRow,
  QuotationBreakdownRowStyle,
  QuotationRecord,
  QuotationStatus,
} from "@/lib/acs-types";
import { getApiBaseUrl, useOptionalAuth } from "@/lib/auth";

const STATUS_BADGE: Record<QuotationStatus, "neutral" | "info" | "success" | "danger"> = {
  DRAFT: "neutral",
  SENT: "info",
  ACCEPTED: "success",
  REJECTED: "danger",
};

const ROW_STYLE_OPTIONS: { value: QuotationBreakdownRowStyle; label: string }[] = [
  { value: "NORMAL", label: "Standard" },
  { value: "SUBTOTAL", label: "Subtotal" },
  { value: "HIGHLIGHT", label: "Total Highlight" },
  { value: "GRAND_TOTAL", label: "Final / Round Off" },
];

function formatInrTwoDec(n: number): string {
  return n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatInrInt(n: number): string {
  return Math.round(n).toLocaleString("en-IN");
}

function createDefaultSecurityGuardDraft(quotationNo = ""): BreakdownQuotationDraft {
  const today = new Date().toISOString().slice(0, 10);
  return {
    quotationType: "SECURITY_GUARD",
    quotationNo,
    quotationDate: today,
    dateLabel: formatQuotationDateLabel(today),
    titleLine1: "MANPOWER SUPPLY QUOTATION",
    titleLine2: "QUOTATION",
    servicesHeadline: "SECURITY GUARD | MANPOWER DEPLOYMENT",
    toName: "",
    siteId: null,
    siteName: "",
    address: "",
    contactPerson: "",
    mobile: "",
    email: "",
    workType: "Security Guard",
    dutyBasis: "08 hours/day | 26 days/month",
    baseDuty: "",
    salutation: "Dear Sir / Madam,",
    introText:
      "Advance Corporate Security (ACS) is pleased to submit its quotation for the deployment of one Security Guard. The monthly cost details are provided below for the specified duty basis.",
    roleColumns: [],
    breakdownRows: [
      { particulars: "Minimum Wages w.e.f. 01.10.2026", rateOrSlab: "Monthly wage", amountText: "26,624.00", rowStyle: "NORMAL" },
      { particulars: "HRA @ 5%", rateOrSlab: "As provided", amountText: "0.00", rowStyle: "NORMAL" },
      { particulars: "Total", rateOrSlab: "-", amountText: "26,624.00", rowStyle: "SUBTOTAL" },
      { particulars: "ESI @ 3.25%", rateOrSlab: "Slab: INR 21,000", amountText: "682.50", rowStyle: "NORMAL" },
      { particulars: "EPF @ 13%", rateOrSlab: "Slab: INR 25,000", amountText: "3,250.00", rowStyle: "NORMAL" },
      { particulars: "Bonus @ 8.33%", rateOrSlab: "Slab: INR 21,000", amountText: "1,749.30", rowStyle: "NORMAL" },
      { particulars: "Sub Total", rateOrSlab: "-", amountText: "32,305.80", rowStyle: "SUBTOTAL" },
      { particulars: "Administration Charge @ 8%", rateOrSlab: "8% of Sub Total", amountText: "2,584.46", rowStyle: "NORMAL" },
      {
        particulars: "Total Billing Amount for 08 Hrs / 26 Days",
        rateOrSlab: "Monthly per guard",
        amountText: "34,890.26",
        rowStyle: "HIGHLIGHT",
      },
      { particulars: "ROUND OFF", rateOrSlab: "-", amountText: "34,890.00", rowStyle: "GRAND_TOTAL" },
    ],
    gstNote: "Extra as applicable, as per Government rules.",
    quotedDailyRateNote: "",
    monthlyBillingHeading: "MONTHLY BILLING (26 DAYS):",
    monthlyBillingNote: "",
    includedNote:
      "The wage, statutory contribution and administration components itemised in the above cost breakdown; security compliance and service support as applicable.",
    terms: [
      "Billing will be based on actual deployed manpower and certified attendance.",
      "The quoted amount covers one Security Guard for 26 days per month, at 08 hours per day.",
      "Payment is due within 30 days against invoice and attendance confirmation.",
    ],
    closingText: "We look forward to your confirmation.",
    signatoryOrg: "For ADVANCE CORPORATE SECURITY",
    signatoryLine: "Jai Gopal Roy | Proprietor / Authorized Signatory",
    status: "DRAFT",
    notes: "",
  };
}

function createDefaultPerDayDraft(quotationNo = ""): BreakdownQuotationDraft {
  const today = new Date().toISOString().slice(0, 10);
  return {
    quotationType: "PER_DAY",
    quotationNo,
    quotationDate: today,
    dateLabel: formatQuotationDateLabel(today),
    titleLine1: "MANPOWER SUPPLY QUOTATION",
    titleLine2: "QUOTATION",
    servicesHeadline: "HOUSEKEEPING | HOUSEKEEPING SUPERVISOR",
    toName: "",
    siteId: null,
    siteName: "",
    address: "",
    contactPerson: "",
    mobile: "",
    email: "",
    workType: "Housekeeping / Supervisor",
    dutyBasis: "Per day / per head",
    baseDuty: "12 Hrs / 26 Days",
    salutation: "Dear Sir/Madam,",
    introText:
      "Advance Corporate Security (ACS) is pleased to submit this quotation for Housekeeping and Housekeeping Supervisor services.",
    roleColumns: ["HOUSEKEEPING", "HOUSEKEEPING\nSUPERVISOR"],
    breakdownRows: [
      { particulars: "BASIC CHARGES AS PER GOVT. RULES", values: ["645", "712"], rowStyle: "NORMAL" },
      { particulars: "Total", values: ["645", "712"], rowStyle: "SUBTOTAL" },
      { particulars: "ESI @ 3.25%", values: ["21", "23"], rowStyle: "NORMAL" },
      { particulars: "EPF @ 13%", values: ["84", "93"], rowStyle: "NORMAL" },
      { particulars: "S. TOTAL", values: ["750", "828"], rowStyle: "SUBTOTAL" },
      { particulars: "ADMINISTRATION CHARGE", values: ["75", "83"], rowStyle: "NORMAL" },
      { particulars: "TOTAL BILLING AMOUNT FOR 08 HRS / 26 DAYS", values: ["825", "910"], rowStyle: "HIGHLIGHT" },
      { particulars: "RELIEVER DUTY", values: ["108", "119"], rowStyle: "NORMAL" },
      { particulars: "PER DAY 12 HRS / 26 DAYS", values: ["932", "1029"], rowStyle: "HIGHLIGHT" },
      { particulars: "GRAND TOTAL - 12 HRS / 26 DAYS", values: ["24,232", "26,754"], rowStyle: "GRAND_TOTAL" },
    ],
    gstNote: "Extra as applicable, as per Government rules.",
    quotedDailyRateNote:
      "Housekeeping - Rs. 932 per day per head  |  Housekeeping Supervisor - Rs. 1,029 per day per head",
    monthlyBillingHeading: "MONTHLY BILLING (26 DAYS):",
    monthlyBillingNote:
      "Housekeeping - Rs. 24,232 per head  |  Housekeeping Supervisor - Rs. 26,754 per head",
    includedNote: "Statutory compliance and manpower service support as applicable.",
    terms: [
      "Billing will be based on actual deployed manpower and certified attendance.",
      "The quoted rates are on a per-day, per-head basis for 12 hours per day and 26 days per month.",
      "Payment is due within 30 days against invoice and attendance confirmation.",
    ],
    closingText: "We look forward to your confirmation.",
    signatoryOrg: "For ADVANCE CORPORATE SECURITY",
    signatoryLine: "Jai Gopal Roy | Proprietor / Authorized Signatory",
    status: "DRAFT",
    notes: "",
  };
}

export function BreakdownQuotationBuilder({
  variant,
}: {
  variant: "SECURITY_GUARD" | "PER_DAY";
}) {
  const isSecurityGuard = variant === "SECURITY_GUARD";
  const auth = useOptionalAuth();
  const { data } = useAcsStore();

  const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const [mode, setMode] = useState<"list" | "editor">("list");
  const [draft, setDraft] = useState<BreakdownQuotationDraft>(() =>
    isSecurityGuard ? createDefaultSecurityGuardDraft() : createDefaultPerDayDraft()
  );
  const [previewRecord, setPreviewRecord] = useState<QuotationRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<QuotationRecord | null>(null);

  // Quick Auto-Calculator states for Security Guard (With Bonus)
  const [sgCalcOpen, setSgCalcOpen] = useState(false);
  const [sgBasicWage, setSgBasicWage] = useState("26624");
  const [sgHraPct, setSgHraPct] = useState("0");
  const [sgEsiSlab, setSgEsiSlab] = useState("21000");
  const [sgEpfSlab, setSgEpfSlab] = useState("25000");
  const [sgBonusSlab, setSgBonusSlab] = useState("21000");
  const [sgAdminPct, setSgAdminPct] = useState("8");

  // Quick Auto-Calculator state for Per Day Basis columns
  const [pdCalcOpen, setPdCalcOpen] = useState(false);
  const [pdAdminPct, setPdAdminPct] = useState("10");
  const [pdDaysPerMonth, setPdDaysPerMonth] = useState("26");
  const [pdRelieverDivisor, setPdRelieverDivisor] = useState("7.66");
  const [pdBasicInputs, setPdBasicInputs] = useState<string[]>(["645", "712"]);

  const buildHeaders = useCallback(
    (json = false): Record<string, string> => {
      const headers: Record<string, string> = {};
      if (json) headers["Content-Type"] = "application/json";
      if (auth?.token) headers["Authorization"] = `Bearer ${auth.token}`;
      return headers;
    },
    [auth?.token]
  );

  const loadQuotations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/admin/quotations?quotationType=${variant}&limit=200`, {
        headers: buildHeaders(false),
        credentials: "include",
      });
      const json = (await res.json()) as { success?: boolean; data?: QuotationRecord[] };
      if (res.ok && json.success && Array.isArray(json.data)) {
        setQuotations(json.data);
      }
    } catch {
      toast.error("Could not load quotations from server.");
    } finally {
      setLoading(false);
    }
  }, [buildHeaders, variant]);

  useEffect(() => {
    void loadQuotations();
  }, [loadQuotations]);

  const fetchNextQuotationNumber = useCallback(
    async (isoDate?: string): Promise<string> => {
      try {
        const q = isoDate ? `?quotationDate=${encodeURIComponent(isoDate)}` : "";
        const res = await fetch(`${getApiBaseUrl()}/api/admin/quotations/next-number${q}`, {
          headers: buildHeaders(false),
          credentials: "include",
        });
        const json = (await res.json()) as { success?: boolean; data?: { quotationNo?: string } };
        if (res.ok && json.success && json.data?.quotationNo) {
          return json.data.quotationNo;
        }
      } catch {
        // fallback below
      }
      const d = (isoDate || new Date().toISOString().slice(0, 10)).replace(/-/g, "");
      const suffix = isSecurityGuard ? "SG01" : "PD01";
      return `ACS/QTN/WB/${d.slice(0, 4)}-${d.slice(4, 8)}-${suffix}`;
    },
    [buildHeaders, isSecurityGuard]
  );

  const openNewEditor = async () => {
    const nextNo = await fetchNextQuotationNumber();
    setDraft(isSecurityGuard ? createDefaultSecurityGuardDraft(nextNo) : createDefaultPerDayDraft(nextNo));
    if (!isSecurityGuard) setPdBasicInputs(["645", "712"]);
    setMode("editor");
  };

  const openEditEditor = (record: QuotationRecord) => {
    const nextDraft = quotationRecordToBreakdownDraft(record, variant);
    setDraft(nextDraft);
    if (!isSecurityGuard) {
      const basics = nextDraft.breakdownRows[0]?.values ?? [];
      setPdBasicInputs(nextDraft.roleColumns.map((_, i) => basics[i] ?? "645"));
    }
    setMode("editor");
  };

  const handleDuplicate = async (record: QuotationRecord) => {
    const nextNo = await fetchNextQuotationNumber();
    const copy = quotationRecordToBreakdownDraft(record, variant);
    delete copy.id;
    copy.quotationNo = nextNo;
    copy.status = "DRAFT";
    setDraft(copy);
    setMode("editor");
    toast.info(`Duplicated as draft (${nextNo}). Update recipient details and Save.`);
  };

  const applyClientSite = (siteId: string) => {
    const site = data.sites.find((s) => s.id === siteId);
    if (!site) return;
    const clientName = site.clientName || site.siteName;
    const addr = site.billToAddress || site.shipToAddress || "";
    setDraft((prev) => ({
      ...prev,
      siteId: site.id,
      siteName: prev.quotationType === "PER_DAY" ? addr || site.siteName : site.siteName,
      toName: clientName,
      address: addr || prev.address,
      introText:
        prev.quotationType === "PER_DAY"
          ? `Advance Corporate Security (ACS) is pleased to submit this quotation to ${clientName} for ${prev.roleColumns.map((c) => c.replace(/\s+/g, " ")).join(" and ")} services.`
          : prev.introText,
    }));
  };

  // Security Guard 1-Click Recalculate
  const applySecurityGuardAutoCalc = () => {
    const wage = Math.max(0, Number(sgBasicWage) || 0);
    const hraPct = Math.max(0, Number(sgHraPct) || 0);
    const hraAmt = (wage * hraPct) / 100;
    const wageTotal = wage + hraAmt;
    const esiBase = Math.min(wageTotal, Math.max(0, Number(sgEsiSlab) || 21000));
    const esiAmt = esiBase * 0.0325;
    const epfBase = Math.min(wageTotal, Math.max(0, Number(sgEpfSlab) || 25000));
    const epfAmt = epfBase * 0.13;
    const bonusSlabVal = Math.max(0, Number(sgBonusSlab) || 0);
    const bonusBase = bonusSlabVal > 0 ? Math.min(wageTotal, bonusSlabVal) : 0;
    const bonusAmt = bonusBase * 0.0833;
    const subTotal = wageTotal + esiAmt + epfAmt + bonusAmt;
    const adminPct = Math.max(0, Number(sgAdminPct) || 0);
    const adminAmt = (subTotal * adminPct) / 100;
    const totalBilling = subTotal + adminAmt;
    const roundedBilling = Math.round(totalBilling);

    const newRows: QuotationBreakdownRow[] = [
      { particulars: "Minimum Wages w.e.f. 01.10.2026", rateOrSlab: "Monthly wage", amountText: formatInrTwoDec(wage), rowStyle: "NORMAL" },
      { particulars: `HRA @ ${hraPct}%`, rateOrSlab: "As provided", amountText: formatInrTwoDec(hraAmt), rowStyle: "NORMAL" },
      { particulars: "Total", rateOrSlab: "-", amountText: formatInrTwoDec(wageTotal), rowStyle: "SUBTOTAL" },
      {
        particulars: "ESI @ 3.25%",
        rateOrSlab: `Slab: INR ${formatInrInt(Number(sgEsiSlab) || 21000)}`,
        amountText: formatInrTwoDec(esiAmt),
        rowStyle: "NORMAL",
      },
      {
        particulars: "EPF @ 13%",
        rateOrSlab: `Slab: INR ${formatInrInt(Number(sgEpfSlab) || 25000)}`,
        amountText: formatInrTwoDec(epfAmt),
        rowStyle: "NORMAL",
      },
      {
        particulars: "Bonus @ 8.33%",
        rateOrSlab: `Slab: INR ${formatInrInt(bonusSlabVal)}`,
        amountText: formatInrTwoDec(bonusAmt),
        rowStyle: "NORMAL",
      },
      { particulars: "Sub Total", rateOrSlab: "-", amountText: formatInrTwoDec(subTotal), rowStyle: "SUBTOTAL" },
      {
        particulars: `Administration Charge @ ${adminPct}%`,
        rateOrSlab: `${adminPct}% of Sub Total`,
        amountText: formatInrTwoDec(adminAmt),
        rowStyle: "NORMAL",
      },
      {
        particulars: `Total Billing Amount for ${draft.dutyBasis || "08 Hrs / 26 Days"}`,
        rateOrSlab: "Monthly per guard",
        amountText: formatInrTwoDec(totalBilling),
        rowStyle: "HIGHLIGHT",
      },
      { particulars: "ROUND OFF", rateOrSlab: "-", amountText: formatInrTwoDec(roundedBilling), rowStyle: "GRAND_TOTAL" },
    ];
    setDraft((prev) => ({ ...prev, breakdownRows: newRows }));
    toast.success("Cost breakdown recalculated & rounded off.");
  };

  // Per Day Basis 1-Click Recalculate
  const applyPerDayAutoCalc = () => {
    const adminPct = Math.max(0, Number(pdAdminPct) || 0);
    const days = Math.max(1, Number(pdDaysPerMonth) || 26);
    const relDiv = Math.max(1, Number(pdRelieverDivisor) || 7.66);

    const metrics = draft.roleColumns.map((col, idx) => {
      const basic = Math.max(0, Number(String(pdBasicInputs[idx] || "0").replace(/,/g, "")) || 0);
      const esi = Math.round(basic * 0.0325);
      const epf = Math.round(basic * 0.13);
      const sTotal = basic + esi + epf;
      const admin = Math.round((sTotal * adminPct) / 100);
      const total8 = Math.round(sTotal + admin);
      const reliever = Math.round(total8 / relDiv);
      const perDay12 = Math.round(total8 + reliever);
      const grandTotal = perDay12 * days;
      return { col, basic, esi, epf, sTotal, admin, total8, reliever, perDay12, grandTotal };
    });

    const newRows: QuotationBreakdownRow[] = [
      { particulars: "BASIC CHARGES AS PER GOVT. RULES", values: metrics.map((m) => formatInrInt(m.basic)), rowStyle: "NORMAL" },
      { particulars: "Total", values: metrics.map((m) => formatInrInt(m.basic)), rowStyle: "SUBTOTAL" },
      { particulars: "ESI @ 3.25%", values: metrics.map((m) => formatInrInt(m.esi)), rowStyle: "NORMAL" },
      { particulars: "EPF @ 13%", values: metrics.map((m) => formatInrInt(m.epf)), rowStyle: "NORMAL" },
      { particulars: "S. TOTAL", values: metrics.map((m) => formatInrInt(m.sTotal)), rowStyle: "SUBTOTAL" },
      { particulars: "ADMINISTRATION CHARGE", values: metrics.map((m) => formatInrInt(m.admin)), rowStyle: "NORMAL" },
      { particulars: `TOTAL BILLING AMOUNT FOR 08 HRS / ${days} DAYS`, values: metrics.map((m) => formatInrInt(m.total8)), rowStyle: "HIGHLIGHT" },
      { particulars: "RELIEVER DUTY", values: metrics.map((m) => formatInrInt(m.reliever)), rowStyle: "NORMAL" },
      { particulars: `PER DAY 12 HRS / ${days} DAYS`, values: metrics.map((m) => formatInrInt(m.perDay12)), rowStyle: "HIGHLIGHT" },
      { particulars: `GRAND TOTAL - 12 HRS / ${days} DAYS`, values: metrics.map((m) => formatInrInt(m.grandTotal)), rowStyle: "GRAND_TOTAL" },
    ];

    const headline = metrics.map((m) => m.col.replace(/\s+/g, " ").toUpperCase()).join(" | ");
    const toTitleCase = (s: string) =>
      s
        .replace(/\s+/g, " ")
        .toLowerCase()
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
    const dailyNote = metrics.map((m) => `${toTitleCase(m.col)} - Rs. ${formatInrInt(m.perDay12)} per day per head`).join("  |  ");
    const monthlyNote = metrics.map((m) => `${toTitleCase(m.col)} - Rs. ${formatInrInt(m.grandTotal)} per head`).join("  |  ");

    setDraft((prev) => ({
      ...prev,
      servicesHeadline: headline,
      breakdownRows: newRows,
      quotedDailyRateNote: dailyNote,
      monthlyBillingHeading: `MONTHLY BILLING (${days} DAYS):`,
      monthlyBillingNote: monthlyNote,
    }));
    toast.success("Per-day breakdown and summary notes recalculated.");
  };

  // Row / Column editors
  const updateRow = (idx: number, patch: Partial<QuotationBreakdownRow>) => {
    setDraft((prev) => ({
      ...prev,
      breakdownRows: prev.breakdownRows.map((r, i) => (i === idx ? { ...r, ...patch } : r)),
    }));
  };

  const updatePerDayCellValue = (rowIdx: number, colIdx: number, val: string) => {
    setDraft((prev) => ({
      ...prev,
      breakdownRows: prev.breakdownRows.map((r, i) => {
        if (i !== rowIdx) return r;
        const nextVals = prev.roleColumns.map((_, c) => (c === colIdx ? val : r.values?.[c] ?? ""));
        return { ...r, values: nextVals };
      }),
    }));
  };

  const addBreakdownRow = () => {
    setDraft((prev) => ({
      ...prev,
      breakdownRows: [
        ...prev.breakdownRows,
        prev.quotationType === "SECURITY_GUARD"
          ? { particulars: "Other Component", rateOrSlab: "-", amountText: "0.00", rowStyle: "NORMAL" }
          : {
              particulars: "ADDITIONAL CHARGE",
              values: prev.roleColumns.map(() => "0"),
              rowStyle: "NORMAL",
            },
      ],
    }));
  };

  const removeBreakdownRow = (idx: number) => {
    setDraft((prev) => {
      if (prev.breakdownRows.length <= 1) {
        toast.error("At least one cost breakdown row is required.");
        return prev;
      }
      return { ...prev, breakdownRows: prev.breakdownRows.filter((_, i) => i !== idx) };
    });
  };

  const addRoleColumn = () => {
    setDraft((prev) => {
      if (prev.roleColumns.length >= 6) {
        toast.error("Maximum 6 columns supported cleanly on A4 width.");
        return prev;
      }
      const nextCols = [...prev.roleColumns, "NEW ROLE"];
      return {
        ...prev,
        roleColumns: nextCols,
        servicesHeadline: nextCols.map((c) => c.replace(/\s+/g, " ").toUpperCase()).join(" | "),
        breakdownRows: prev.breakdownRows.map((r) => ({
          ...r,
          values: [...(r.values ?? []), "0"],
        })),
      };
    });
    setPdBasicInputs((prev) => [...prev, "650"]);
  };

  const renameRoleColumn = (colIdx: number, label: string) => {
    setDraft((prev) => {
      const nextCols = prev.roleColumns.map((c, i) => (i === colIdx ? label : c));
      return {
        ...prev,
        roleColumns: nextCols,
        servicesHeadline: nextCols.map((c) => c.replace(/\s+/g, " ").toUpperCase()).filter(Boolean).join(" | "),
      };
    });
  };

  const removeRoleColumn = (colIdx: number) => {
    setDraft((prev) => {
      if (prev.roleColumns.length <= 1) {
        toast.error("At least one manpower category column is required.");
        return prev;
      }
      const nextCols = prev.roleColumns.filter((_, i) => i !== colIdx);
      return {
        ...prev,
        roleColumns: nextCols,
        servicesHeadline: nextCols.map((c) => c.replace(/\s+/g, " ").toUpperCase()).join(" | "),
        breakdownRows: prev.breakdownRows.map((r) => ({
          ...r,
          values: (r.values ?? []).filter((_, i) => i !== colIdx),
        })),
      };
    });
    setPdBasicInputs((prev) => prev.filter((_, i) => i !== colIdx));
  };

  const updateTerm = (idx: number, val: string) => {
    setDraft((prev) => ({
      ...prev,
      terms: prev.terms.map((t, i) => (i === idx ? val : t)),
    }));
  };

  const addTerm = () => {
    setDraft((prev) => ({ ...prev, terms: [...prev.terms, ""] }));
  };

  const removeTerm = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      terms: prev.terms.filter((_, i) => i !== idx),
    }));
  };

  const buildPayloadFromDraft = (d: BreakdownQuotationDraft) => ({
    quotationType: d.quotationType,
    quotationNo: d.quotationNo.trim(),
    quotationDate: d.quotationDate,
    dateLabel: d.dateLabel.trim() || formatQuotationDateLabel(d.quotationDate),
    titleLine1: d.titleLine1.trim() || "MANPOWER SUPPLY QUOTATION",
    titleLine2: d.titleLine2.trim() || "QUOTATION",
    servicesHeadline: d.servicesHeadline.trim(),
    toName: d.toName.trim(),
    siteId: d.siteId || null,
    siteName: d.siteName.trim() || (isSecurityGuard ? d.workType.trim() || "Security Guard" : ""),
    address: d.address.trim(),
    contactPerson: d.contactPerson.trim(),
    mobile: d.mobile.trim(),
    email: d.email.trim(),
    workType: d.workType.trim(),
    dutyBasis: d.dutyBasis.trim(),
    baseDuty: d.baseDuty.trim(),
    salutation: d.salutation.trim(),
    introText: d.introText.trim(),
    rateItems: [],
    roleColumns: d.roleColumns.map((c) => c.trim()).filter(Boolean),
    breakdownRows: d.breakdownRows.map((r) => ({
      particulars: r.particulars.trim(),
      rateOrSlab: r.rateOrSlab?.trim() ?? "",
      amountText: r.amountText?.trim() ?? "",
      values: d.quotationType === "PER_DAY" ? (r.values ?? []).map((v) => String(v ?? "").trim()) : [],
      rowStyle: r.rowStyle || "NORMAL",
    })),
    gstNote: d.gstNote.trim(),
    quotedDailyRateNote: d.quotedDailyRateNote.trim(),
    monthlyBillingHeading: d.monthlyBillingHeading.trim(),
    monthlyBillingNote: d.monthlyBillingNote.trim(),
    includedNote: d.includedNote.trim(),
    terms: d.terms.map((t) => t.trim()).filter(Boolean),
    closingText: d.closingText.trim(),
    signatoryOrg: d.signatoryOrg.trim(),
    signatoryLine: d.signatoryLine.trim(),
    status: d.status,
    notes: d.notes.trim(),
  });

  const handleSave = async () => {
    if (!draft.toName.trim()) {
      toast.error("Please enter the recipient / client name (TO).");
      return;
    }
    if (!isSecurityGuard && !draft.siteName.trim()) {
      toast.error("Please enter the site / location.");
      return;
    }
    if (draft.breakdownRows.filter((r) => r.particulars.trim()).length === 0) {
      toast.error("Add at least one cost breakdown row.");
      return;
    }

    setSaving(true);
    try {
      const url = draft.id
        ? `${getApiBaseUrl()}/api/admin/quotations/${draft.id}`
        : `${getApiBaseUrl()}/api/admin/quotations`;
      const method = draft.id ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: buildHeaders(true),
        credentials: "include",
        body: JSON.stringify(buildPayloadFromDraft(draft)),
      });
      const json = (await res.json()) as {
        success?: boolean;
        message?: string;
        data?: QuotationRecord;
      };
      if (!res.ok || !json.success || !json.data) {
        toast.error(json.message || "Could not save quotation.");
        return;
      }
      setDraft(quotationRecordToBreakdownDraft(json.data, variant));
      toast.success(
        draft.id
          ? `Quotation ${json.data.quotationNo} updated.`
          : `Quotation ${json.data.quotationNo} saved.`
      );
      await loadQuotations();
    } catch {
      toast.error("Network error while saving quotation.");
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadDocx = async (targetDraft: BreakdownQuotationDraft, exportCurrentDraft = false) => {
    setExportingDocx(true);
    try {
      const useSaved = Boolean(targetDraft.id) && !exportCurrentDraft;
      const endpoint = useSaved
        ? `${getApiBaseUrl()}/api/admin/quotations/${targetDraft.id}/docx`
        : `${getApiBaseUrl()}/api/admin/quotations/export-docx`;
      const res = await fetch(endpoint, {
        method: useSaved ? "GET" : "POST",
        headers: buildHeaders(!useSaved),
        credentials: "include",
        ...(useSaved ? {} : { body: JSON.stringify(buildPayloadFromDraft(targetDraft)) }),
      });
      if (!res.ok) {
        toast.error("Failed to generate Word (.docx) file.");
        return;
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      const cleanName = (targetDraft.quotationNo || "ACS-Quotation").replace(/[^A-Z0-9._-]+/gi, "-");
      a.href = url;
      a.download = `${cleanName}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`Downloaded ${cleanName}.docx`);
    } catch {
      toast.error("Could not export Word (.docx) file.");
    } finally {
      setExportingDocx(false);
    }
  };

  const handleDelete = async (record: QuotationRecord) => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/admin/quotations/${record.id}`, {
        method: "DELETE",
        headers: buildHeaders(false),
        credentials: "include",
      });
      if (!res.ok) {
        toast.error("Could not delete quotation.");
        return;
      }
      toast.success(`Deleted ${record.quotationNo}.`);
      setDeleteTarget(null);
      await loadQuotations();
    } catch {
      toast.error("Error deleting quotation.");
    }
  };

  const filteredQuotations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return quotations.filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.quotationNo.toLowerCase().includes(q) ||
        item.toName.toLowerCase().includes(q) ||
        item.siteName.toLowerCase().includes(q) ||
        (item.contactPerson ?? "").toLowerCase().includes(q) ||
        item.workType.toLowerCase().includes(q)
      );
    });
  }, [quotations, searchTerm, statusFilter]);

  const stats = useMemo(
    () => ({
      total: quotations.length,
      draft: quotations.filter((q) => q.status === "DRAFT").length,
      sent: quotations.filter((q) => q.status === "SENT").length,
      accepted: quotations.filter((q) => q.status === "ACCEPTED").length,
    }),
    [quotations]
  );

  if (mode === "editor") {
    return (
      <div className="space-y-4">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
          <div className="flex items-center gap-3">
            <Button type="button" variant="outline" size="sm" onClick={() => setMode("list")} className="gap-1.5">
              <ArrowLeft className="size-4" />
              Back to Saved
            </Button>
            <div>
              <div className="text-sm font-bold text-foreground">
                {draft.id ? `Editing ${draft.quotationNo}` : `New ${isSecurityGuard ? "Security Guard" : "Per Day Basis"} Quotation`}
              </div>
              <div className="text-xs text-muted-foreground">
                Edit fields or auto-calculate — live preview mirrors your exact Word (.docx) &amp; PDF export.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setDraft((prev) =>
                  isSecurityGuard
                    ? createDefaultSecurityGuardDraft(prev.quotationNo)
                    : createDefaultPerDayDraft(prev.quotationNo)
                )
              }
              className="gap-1.5"
            >
              <RotateCcw className="size-3.5" />
              Reset Default
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                if (!printBreakdownQuotationPdf(draft)) {
                  toast.error("Please allow pop-ups to print/save PDF.");
                }
              }}
              className="gap-1.5"
            >
              <Printer className="size-3.5" />
              Export PDF / Print
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={exportingDocx}
              onClick={() => void handleDownloadDocx(draft, true)}
              className="gap-1.5 border-primary/40 text-primary hover:bg-primary/5"
            >
              <FileDown className="size-3.5" />
              {exportingDocx ? "Generating .docx..." : "Download Word (.docx)"}
            </Button>
            <Button type="button" size="sm" disabled={saving} onClick={() => void handleSave()} className="gap-1.5">
              <Save className="size-3.5" />
              {saving ? "Saving..." : draft.id ? "Update Quotation" : "Save Quotation"}
            </Button>
          </div>
        </div>

        {/* Split Editor & Live Preview */}
        <div className="grid gap-5 xl:grid-cols-12">
          {/* Left Form */}
          <div className="space-y-4 rounded-xl border border-border bg-card p-4 xl:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-foreground">Quotation Details</h2>
              <div className="w-56">
                <Select onValueChange={applyClientSite}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Quick-fill from Client Sites..." />
                  </SelectTrigger>
                  <SelectContent>
                    {data.sites.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.siteName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Quotation No.</Label>
                <Input
                  value={draft.quotationNo}
                  onChange={(e) => setDraft((p) => ({ ...p, quotationNo: e.target.value.toUpperCase() }))}
                  placeholder="ACS/QTN/WB/..."
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Quotation Date</Label>
                <Input
                  type="date"
                  value={draft.quotationDate}
                  onChange={(e) => {
                    const iso = e.target.value;
                    setDraft((p) => ({ ...p, quotationDate: iso, dateLabel: formatQuotationDateLabel(iso) }));
                  }}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Display Date Text</Label>
                <Input
                  value={draft.dateLabel}
                  onChange={(e) => setDraft((p) => ({ ...p, dateLabel: e.target.value }))}
                  placeholder="24 November 2026"
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Status</Label>
                <Select
                  value={draft.status}
                  onValueChange={(v) => setDraft((p) => ({ ...p, status: v as QuotationStatus }))}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DRAFT">DRAFT</SelectItem>
                    <SelectItem value="SENT">SENT</SelectItem>
                    <SelectItem value="ACCEPTED">ACCEPTED</SelectItem>
                    <SelectItem value="REJECTED">REJECTED</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Red Subtitle Banner</Label>
              <Input
                value={draft.servicesHeadline}
                onChange={(e) => setDraft((p) => ({ ...p, servicesHeadline: e.target.value }))}
                className="h-8 text-xs"
              />
            </div>

            <Separator />

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">TO (Client / Company) *</Label>
                <Input
                  value={draft.toName}
                  onChange={(e) => setDraft((p) => ({ ...p, toName: e.target.value }))}
                  placeholder={isSecurityGuard ? "e.g., Mr. Biswajit Mondal" : "e.g., Henfruit Proteins PVT. LTD."}
                  className="h-8 text-xs"
                />
              </div>

              {isSecurityGuard ? (
                <>
                  <div className="space-y-1">
                    <Label className="text-xs">Email</Label>
                    <Input
                      value={draft.email}
                      onChange={(e) => setDraft((p) => ({ ...p, email: e.target.value }))}
                      placeholder="client@example.com"
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Work Type</Label>
                    <Input
                      value={draft.workType}
                      onChange={(e) => setDraft((p) => ({ ...p, workType: e.target.value }))}
                      placeholder="Security Guard"
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Duty Basis</Label>
                    <Input
                      value={draft.dutyBasis}
                      onChange={(e) => setDraft((p) => ({ ...p, dutyBasis: e.target.value }))}
                      placeholder="08 hours/day | 26 days/month"
                      className="h-8 text-xs"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1">
                    <Label className="text-xs">Site / Location *</Label>
                    <Input
                      value={draft.siteName}
                      onChange={(e) => setDraft((p) => ({ ...p, siteName: e.target.value }))}
                      placeholder="Village, District, State - PIN"
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Kind Attn.</Label>
                    <Input
                      value={draft.contactPerson}
                      onChange={(e) => setDraft((p) => ({ ...p, contactPerson: e.target.value }))}
                      placeholder="e.g., Joginder Kumar"
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Mobile</Label>
                    <Input
                      value={draft.mobile}
                      onChange={(e) => setDraft((p) => ({ ...p, mobile: e.target.value }))}
                      placeholder="Mobile number"
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Duty Basis</Label>
                    <Input
                      value={draft.dutyBasis}
                      onChange={(e) => setDraft((p) => ({ ...p, dutyBasis: e.target.value }))}
                      placeholder="Per day / per head"
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Base Duty</Label>
                    <Input
                      value={draft.baseDuty}
                      onChange={(e) => setDraft((p) => ({ ...p, baseDuty: e.target.value }))}
                      placeholder="12 Hrs / 26 Days"
                      className="h-8 text-xs"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Salutation</Label>
              <Input
                value={draft.salutation}
                onChange={(e) => setDraft((p) => ({ ...p, salutation: e.target.value }))}
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Opening Paragraph</Label>
              <Textarea
                rows={2}
                value={draft.introText}
                onChange={(e) => setDraft((p) => ({ ...p, introText: e.target.value }))}
                className="text-xs"
              />
            </div>

            <Separator />

            {/* Auto-Calculator Panel */}
            {isSecurityGuard ? (
              <div className="rounded-lg border border-border bg-muted/20 p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">Statutory &amp; Bonus Auto-Calculator</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 px-2 text-xs"
                    onClick={() => setSgCalcOpen((v) => !v)}
                  >
                    <Calculator className="size-3.5" />
                    {sgCalcOpen ? "Hide" : "Calculate"}
                  </Button>
                </div>
                {sgCalcOpen ? (
                  <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label className="text-[11px]">Min. Wage</Label>
                      <Input value={sgBasicWage} onChange={(e) => setSgBasicWage(e.target.value)} className="h-7 text-xs" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">HRA %</Label>
                      <Input value={sgHraPct} onChange={(e) => setSgHraPct(e.target.value)} className="h-7 text-xs" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">ESI Slab</Label>
                      <Input value={sgEsiSlab} onChange={(e) => setSgEsiSlab(e.target.value)} className="h-7 text-xs" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">EPF Slab</Label>
                      <Input value={sgEpfSlab} onChange={(e) => setSgEpfSlab(e.target.value)} className="h-7 text-xs" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Bonus Slab</Label>
                      <Input value={sgBonusSlab} onChange={(e) => setSgBonusSlab(e.target.value)} className="h-7 text-xs" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Admin Charge %</Label>
                      <Input value={sgAdminPct} onChange={(e) => setSgAdminPct(e.target.value)} className="h-7 text-xs" />
                    </div>
                    <div className="sm:col-span-3">
                      <Button type="button" size="sm" className="h-7 w-full text-xs" onClick={applySecurityGuardAutoCalc}>
                        Recalculate Breakdown &amp; Round Off
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="space-y-2.5 rounded-lg border border-border bg-muted/20 p-2.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold">Role Columns ({draft.roleColumns.length})</Label>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 gap-1 px-2 text-xs"
                      onClick={() => setPdCalcOpen((v) => !v)}
                    >
                      <Calculator className="size-3.5" />
                      {pdCalcOpen ? "Hide Calc" : "Auto-Calc"}
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={addRoleColumn} className="h-7 gap-1 text-xs">
                      <Plus className="size-3" />
                      Add Role
                    </Button>
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {draft.roleColumns.map((col, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <Input
                        value={col.replace(/\n/g, " ")}
                        onChange={(e) => renameRoleColumn(idx, e.target.value.toUpperCase())}
                        placeholder={`Role ${idx + 1}`}
                        className="h-7 text-xs"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 text-destructive hover:text-destructive"
                        onClick={() => removeRoleColumn(idx)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
                {pdCalcOpen ? (
                  <div className="space-y-2 border-t border-border pt-2">
                    <div className="grid gap-2 sm:grid-cols-3">
                      <div className="space-y-1">
                        <Label className="text-[11px]">Admin %</Label>
                        <Input value={pdAdminPct} onChange={(e) => setPdAdminPct(e.target.value)} className="h-7 text-xs" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px]">Days / Month</Label>
                        <Input value={pdDaysPerMonth} onChange={(e) => setPdDaysPerMonth(e.target.value)} className="h-7 text-xs" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px]">Reliever Divisor</Label>
                        <Input value={pdRelieverDivisor} onChange={(e) => setPdRelieverDivisor(e.target.value)} className="h-7 text-xs" />
                      </div>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {draft.roleColumns.map((col, idx) => (
                        <div key={idx} className="space-y-1">
                          <Label className="truncate text-[11px]">Basic / Day ({col.replace(/\s+/g, " ")})</Label>
                          <Input
                            value={pdBasicInputs[idx] ?? ""}
                            onChange={(e) =>
                              setPdBasicInputs((prev) =>
                                draft.roleColumns.map((_, i) => (i === idx ? e.target.value : prev[i] ?? ""))
                              )
                            }
                            className="h-7 text-xs"
                          />
                        </div>
                      ))}
                    </div>
                    <Button type="button" size="sm" className="h-7 w-full text-xs" onClick={applyPerDayAutoCalc}>
                      Recalculate Per-Day Table &amp; Notes
                    </Button>
                  </div>
                ) : null}
              </div>
            )}

            {/* Breakdown Rows */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold">Cost Breakdown Rows</Label>
                <Button type="button" variant="outline" size="sm" onClick={addBreakdownRow} className="h-7 gap-1 text-xs">
                  <Plus className="size-3" />
                  Add Row
                </Button>
              </div>
              <div className="max-h-[360px] space-y-2 overflow-y-auto pr-1">
                {draft.breakdownRows.map((row, rIdx) => (
                  <div key={rIdx} className="space-y-1.5 rounded-lg border border-border bg-muted/20 p-2">
                    <div className="flex items-center gap-1.5">
                      <Input
                        value={row.particulars}
                        onChange={(e) => updateRow(rIdx, { particulars: e.target.value })}
                        placeholder="Particulars"
                        className="h-7 flex-1 text-xs font-medium"
                      />
                      <Select
                        value={row.rowStyle || "NORMAL"}
                        onValueChange={(v) => updateRow(rIdx, { rowStyle: v as QuotationBreakdownRowStyle })}
                      >
                        <SelectTrigger className="h-7 w-[112px] text-[11px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ROW_STYLE_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 text-destructive hover:text-destructive"
                        onClick={() => removeBreakdownRow(rIdx)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                    {isSecurityGuard ? (
                      <div className="grid grid-cols-2 gap-1.5">
                        <Input
                          value={row.rateOrSlab ?? ""}
                          onChange={(e) => updateRow(rIdx, { rateOrSlab: e.target.value })}
                          placeholder="Rate / Slab"
                          className="h-7 text-xs"
                        />
                        <Input
                          value={row.amountText ?? ""}
                          onChange={(e) => updateRow(rIdx, { amountText: e.target.value })}
                          placeholder="Amount (INR)"
                          className="h-7 text-right text-xs font-semibold"
                        />
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                        {draft.roleColumns.map((col, cIdx) => (
                          <Input
                            key={cIdx}
                            value={row.values?.[cIdx] ?? ""}
                            onChange={(e) => updatePerDayCellValue(rIdx, cIdx, e.target.value)}
                            placeholder={col.replace(/\s+/g, " ")}
                            className="h-7 text-center text-xs font-semibold"
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <Separator />

            <div className="space-y-2">
              <div className="space-y-1">
                <Label className="text-xs">GST Note</Label>
                <Input
                  value={draft.gstNote}
                  onChange={(e) => setDraft((p) => ({ ...p, gstNote: e.target.value }))}
                  className="h-8 text-xs"
                />
              </div>

              {!isSecurityGuard ? (
                <>
                  <div className="space-y-1">
                    <Label className="text-xs">QUOTED DAILY RATE Note</Label>
                    <Textarea
                      rows={2}
                      value={draft.quotedDailyRateNote}
                      onChange={(e) => setDraft((p) => ({ ...p, quotedDailyRateNote: e.target.value }))}
                      className="text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Monthly Billing Heading &amp; Line</Label>
                    <Input
                      value={draft.monthlyBillingHeading}
                      onChange={(e) => setDraft((p) => ({ ...p, monthlyBillingHeading: e.target.value }))}
                      className="mb-1 h-7 text-xs"
                    />
                    <Textarea
                      rows={2}
                      value={draft.monthlyBillingNote}
                      onChange={(e) => setDraft((p) => ({ ...p, monthlyBillingNote: e.target.value }))}
                      className="text-xs"
                    />
                  </div>
                </>
              ) : null}

              <div className="space-y-1">
                <Label className="text-xs">Included in the Rate</Label>
                <Textarea
                  rows={2}
                  value={draft.includedNote}
                  onChange={(e) => setDraft((p) => ({ ...p, includedNote: e.target.value }))}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold">Basic Terms</Label>
                <Button type="button" variant="outline" size="sm" onClick={addTerm} className="h-7 gap-1 text-xs">
                  <Plus className="size-3" />
                  Add Term
                </Button>
              </div>
              {draft.terms.map((t, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <Input
                    value={t}
                    onChange={(e) => updateTerm(idx, e.target.value)}
                    placeholder={`Term ${idx + 1}`}
                    className="h-8 flex-1 text-xs"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7 text-destructive hover:text-destructive"
                    onClick={() => removeTerm(idx)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs">Closing Line</Label>
                <Input
                  value={draft.closingText}
                  onChange={(e) => setDraft((p) => ({ ...p, closingText: e.target.value }))}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Signatory Organization</Label>
                <Input
                  value={draft.signatoryOrg}
                  onChange={(e) => setDraft((p) => ({ ...p, signatoryOrg: e.target.value }))}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Authorized Signatory Line</Label>
                <Input
                  value={draft.signatoryLine}
                  onChange={(e) => setDraft((p) => ({ ...p, signatoryLine: e.target.value }))}
                  className="h-8 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Right Live Exact-Replica Preview */}
          <div className="space-y-2 xl:col-span-7">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Live A4 Quotation Preview ({isSecurityGuard ? "Only For Security Guard" : "Per Day Basis"})
              </span>
              <span className="text-xs text-muted-foreground">Synced 1:1 with Word (.docx) &amp; PDF export</span>
            </div>
            <div className="overflow-auto rounded-xl border border-border bg-muted/30 p-3">
              <BreakdownQuotationPreview draft={draft} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={isSecurityGuard ? "Security Guard Quotes" : "Per Day Basis Quotes"}
          value={stats.total}
          icon={FileText}
        />
        <StatCard label="Draft" value={stats.draft} icon={Pencil} tone="warning" />
        <StatCard label="Sent to Client" value={stats.sent} icon={FileDown} tone="info" />
        <StatCard label="Accepted" value={stats.accepted} icon={FileText} tone="success" />
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <div className="relative min-w-[220px] flex-1 max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search quotation no., client, site..."
                className="h-9 pl-8 text-sm"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 w-[150px] text-sm">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="DRAFT">DRAFT</SelectItem>
                <SelectItem value="SENT">SENT</SelectItem>
                <SelectItem value="ACCEPTED">ACCEPTED</SelectItem>
                <SelectItem value="REJECTED">REJECTED</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button type="button" onClick={() => void openNewEditor()} className="gap-1.5">
            <Plus className="size-4" />
            {isSecurityGuard ? "New Security Guard Quotation" : "New Per Day Basis Quotation"}
          </Button>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Quotation No.</TableHead>
                <TableHead>{isSecurityGuard ? "Client / Recipient" : "Company & Kind Attn."}</TableHead>
                <TableHead>{isSecurityGuard ? "Duty Basis" : "Site / Role Columns"}</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">
                    Loading saved quotations...
                  </TableCell>
                </TableRow>
              ) : filteredQuotations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                    No {isSecurityGuard ? "Security Guard" : "Per Day Basis"} quotations found. Click{" "}
                    <strong>
                      {isSecurityGuard ? "New Security Guard Quotation" : "New Per Day Basis Quotation"}
                    </strong>{" "}
                    to create one from your Word template.
                  </TableCell>
                </TableRow>
              ) : (
                filteredQuotations.map((q) => (
                  <TableRow key={q.id}>
                    <TableCell className="font-mono text-xs font-semibold text-primary">{q.quotationNo}</TableCell>
                    <TableCell>
                      <div className="text-sm font-semibold text-foreground">{q.toName}</div>
                      <div className="text-xs text-muted-foreground">
                        {isSecurityGuard
                          ? q.email || q.mobile || q.workType
                          : q.contactPerson
                            ? `Attn: ${q.contactPerson}${q.mobile ? ` · ${q.mobile}` : ""}`
                            : q.mobile || "—"}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-medium text-foreground">
                        {isSecurityGuard ? q.dutyBasis : q.siteName}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {isSecurityGuard
                          ? q.breakdownRows?.slice(-1)[0]?.amountText
                            ? `Round Off: ₹${q.breakdownRows.slice(-1)[0]!.amountText}`
                            : q.workType
                          : (q.roleColumns ?? []).map((c) => c.replace(/\s+/g, " ")).join(" | ")}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{q.dateLabel}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_BADGE[q.status] ?? "neutral"}>{q.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Preview quotation"
                          onClick={() => setPreviewRecord(q)}
                        >
                          <Eye className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Edit quotation"
                          onClick={() => openEditEditor(q)}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Download Word (.docx)"
                          onClick={() => void handleDownloadDocx(quotationRecordToBreakdownDraft(q, variant))}
                        >
                          <FileDown className="size-4 text-primary" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Print / Export PDF"
                          onClick={() => printBreakdownQuotationPdf(quotationRecordToBreakdownDraft(q, variant))}
                        >
                          <Printer className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Duplicate quotation"
                          onClick={() => void handleDuplicate(q)}
                        >
                          <Copy className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Delete quotation"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleteTarget(q)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Quick Preview Modal */}
      <Dialog open={Boolean(previewRecord)} onOpenChange={(o) => !o && setPreviewRecord(null)}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{previewRecord?.quotationNo} — Replica Preview</DialogTitle>
            <DialogDescription>
              {previewRecord?.toName}
              {previewRecord?.siteName ? ` · ${previewRecord.siteName}` : ""}
            </DialogDescription>
          </DialogHeader>
          {previewRecord ? (
            <div className="space-y-3">
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    printBreakdownQuotationPdf(quotationRecordToBreakdownDraft(previewRecord, variant))
                  }
                  className="gap-1.5"
                >
                  <Printer className="size-3.5" />
                  Export PDF / Print
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleDownloadDocx(quotationRecordToBreakdownDraft(previewRecord, variant))}
                  className="gap-1.5"
                >
                  <FileDown className="size-3.5" />
                  Download Word (.docx)
                </Button>
              </div>
              <BreakdownQuotationPreview draft={quotationRecordToBreakdownDraft(previewRecord, variant)} />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Quotation {deleteTarget?.quotationNo}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the quotation for {deleteTarget?.toName}. Exported `.docx` or PDF files remain
              unaffected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && void handleDelete(deleteTarget)}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
