import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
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
import {
  formatQuotationDateLabel,
  MonthlyQuotationPreview,
  printMonthlyQuotationPdf,
  type MonthlyQuotationDraft,
} from "@/components/quotations/MonthlyQuotationPreview";
import { useAcsStore } from "@/lib/acs-store";
import type { QuotationRateRow, QuotationRecord, QuotationStatus } from "@/lib/acs-types";
import { getApiBaseUrl, useOptionalAuth } from "@/lib/auth";

const STATUS_BADGE: Record<QuotationStatus, "neutral" | "info" | "success" | "danger"> = {
  DRAFT: "neutral",
  SENT: "info",
  ACCEPTED: "success",
  REJECTED: "danger",
};

function createDefaultMonthlyDraft(quotationNo = ""): MonthlyQuotationDraft {
  const today = new Date().toISOString().slice(0, 10);
  return {
    quotationType: "MONTHLY",
    quotationNo: quotationNo || `ACS/QTN/WB/${today.slice(0, 4)}-${today.slice(5, 7)}${today.slice(8, 10)}-01`,
    quotationDate: today,
    dateLabel: formatQuotationDateLabel(today),
    titleLine1: "MANPOWER SUPPLY QUOTATION",
    titleLine2: "QUOTATION",
    servicesHeadline: "SECURITY GUARD  |  SECURITY SUPERVISOR",
    toName: "The President - Mr. Ashim Munshi",
    siteName: "Mangalam Park",
    address: "14, Ho Chi Minh Sarani, Sanjib Pally, Behala, Kolkata, West Bengal - 700034, India",
    mobile: "7720046671",
    email: "ashimmunshi1@gmail.com",
    workType: "Security Guard / Security Supervisor",
    dutyBasis: "12 hours/day | 30 days/month",
    salutation: "Dear Mr. Munshi,",
    introText:
      "Advance Corporate Security (ACS) is pleased to submit our quotation for Security Guard and Security Supervisor manpower deployment at your Mangalam Park site, Behala, Kolkata.",
    rateItems: [
      {
        serviceName: "Security Guard",
        dutyLine1: "12 hours/day",
        dutyLine2: "30 days/month",
        monthlyRateText: "₹14,200 per person/month",
      },
      {
        serviceName: "Security Supervisor",
        dutyLine1: "12 hours/day",
        dutyLine2: "30 days/month",
        monthlyRateText: "₹15,500 per person/month",
      },
    ],
    gstNote: "Extra as applicable, as per Government rules.",
    includedNote: "Security compliance and service support as applicable.",
    terms: [
      "Billing will be based on actual deployed manpower and certified attendance.",
      "The quoted monthly rates cover one Security Guard or one Security Supervisor for 30 days per month, at 12 hours per day.",
      "Payment is due within 30 days against invoice and attendance confirmation.",
    ],
    closingText: "We look forward to your confirmation.",
    signatoryOrg: "For ADVANCE CORPORATE SECURITY",
    signatoryLine: "Jai Gopal Roy | Proprietor / Authorized Signatory",
    status: "DRAFT",
    notes: "",
  };
}

function quotationToDraft(q: QuotationRecord): MonthlyQuotationDraft {
  return {
    id: q.id,
    quotationType: q.quotationType === "PER_PARTY" ? "PER_PARTY" : "MONTHLY",
    quotationNo: q.quotationNo,
    quotationDate: q.quotationDate || new Date().toISOString().slice(0, 10),
    dateLabel: q.dateLabel,
    titleLine1: q.titleLine1,
    titleLine2: q.titleLine2,
    servicesHeadline: q.servicesHeadline,
    toName: q.toName,
    siteId: q.siteId ?? null,
    siteName: q.siteName,
    address: q.address,
    mobile: q.mobile,
    email: q.email,
    workType: q.workType,
    dutyBasis: q.dutyBasis,
    salutation: q.salutation,
    introText: q.introText,
    rateItems: q.rateItems.map((r) => ({ ...r })),
    gstNote: q.gstNote,
    includedNote: q.includedNote,
    terms: [...q.terms],
    closingText: q.closingText,
    signatoryOrg: q.signatoryOrg,
    signatoryLine: q.signatoryLine,
    status: q.status,
    notes: q.notes ?? "",
  };
}

export function MonthlyQuotationBuilder() {
  const { data } = useAcsStore();
  const auth = useOptionalAuth();

  const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [mode, setMode] = useState<"list" | "editor">("list");
  const [draft, setDraft] = useState<MonthlyQuotationDraft>(() => createDefaultMonthlyDraft());
  const [saving, setSaving] = useState(false);
  const [downloadingDocx, setDownloadingDocx] = useState(false);
  const [previewRecord, setPreviewRecord] = useState<QuotationRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<QuotationRecord | null>(null);

  const loadQuotations = useCallback(async () => {
    if (auth?.status !== "authenticated") return;
    setLoading(true);
    try {
      const res = await auth.apiRequest<QuotationRecord[]>("/api/admin/quotations?quotationType=MONTHLY&limit=100");
      setQuotations(Array.isArray(res) ? res : []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load quotations.");
    } finally {
      setLoading(false);
    }
  }, [auth]);

  useEffect(() => {
    void loadQuotations();
  }, [loadQuotations]);

  const fetchNextNo = async (isoDate: string): Promise<string> => {
    if (auth?.status === "authenticated") {
      try {
        const res = await auth.apiRequest<{ quotationNo: string }>(
          `/api/admin/quotations/next-number?quotationDate=${encodeURIComponent(isoDate)}`,
        );
        if (res?.quotationNo) return res.quotationNo;
      } catch {
        // Fallback below
      }
    }
    return `ACS/QTN/WB/${isoDate.slice(0, 4)}-${isoDate.slice(5, 7)}${isoDate.slice(8, 10)}-01`;
  };

  const openNewQuotation = async () => {
    const today = new Date().toISOString().slice(0, 10);
    const nextNo = await fetchNextNo(today);
    setDraft(createDefaultMonthlyDraft(nextNo));
    setMode("editor");
  };

  const openEditQuotation = (q: QuotationRecord) => {
    setDraft(quotationToDraft(q));
    setMode("editor");
  };

  const handleDuplicate = async (q: QuotationRecord) => {
    const today = new Date().toISOString().slice(0, 10);
    const nextNo = await fetchNextNo(today);
    const { id: _ignored, ...rest } = quotationToDraft(q);
    setDraft({
      ...rest,
      quotationNo: nextNo,
      quotationDate: today,
      dateLabel: formatQuotationDateLabel(today),
      status: "DRAFT",
    });
    setMode("editor");
    toast.info("Cloned quotation as a new draft — update client/site details and save.");
  };

  const handlePrefillFromSite = (siteId: string) => {
    const site = data.sites.find((s) => s.id === siteId);
    if (!site) return;
    setDraft((prev) => ({
      ...prev,
      siteId: site.id,
      siteName: site.siteName,
      toName: site.clientName || prev.toName,
      address: site.billToAddress || site.shipToAddress || prev.address,
      introText: `Advance Corporate Security (ACS) is pleased to submit our quotation for ${prev.workType} manpower deployment at your ${site.siteName} site.`,
    }));
  };

  const handleSave = async () => {
    if (!draft.toName.trim() || !draft.siteName.trim()) {
      toast.error("To (Client Name) and Site Name are required.");
      return;
    }
    const validRates = draft.rateItems.filter((r) => r.serviceName.trim() && r.monthlyRateText.trim());
    if (validRates.length === 0) {
      toast.error("Add at least one Commercial Rate row.");
      return;
    }

    if (auth?.status !== "authenticated") {
      toast.error("Please sign in to save quotations to the server.");
      return;
    }

    setSaving(true);
    try {
      const payload = { ...draft, rateItems: validRates };
      if (draft.id) {
        const updated = await auth.apiRequest<QuotationRecord>(`/api/admin/quotations/${draft.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        if (updated?.id) {
          setQuotations((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
          setDraft(quotationToDraft(updated));
          toast.success(`Updated quotation ${updated.quotationNo}.`);
        }
      } else {
        const created = await auth.apiRequest<QuotationRecord>("/api/admin/quotations", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        if (created?.id) {
          setQuotations((prev) => [created, ...prev]);
          setDraft(quotationToDraft(created));
          toast.success(`Saved quotation ${created.quotationNo}.`);
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save quotation.");
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadDocx = async (target: MonthlyQuotationDraft | QuotationRecord) => {
    if (auth?.status !== "authenticated" || !auth.token) {
      toast.error("Sign in to the live server to export Word (.docx) files.");
      return;
    }
    setDownloadingDocx(true);
    try {
      const apiBase = getApiBaseUrl();
      const useSavedEndpoint = "id" in target && Boolean(target.id) && mode === "list";
      const res = await fetch(
        useSavedEndpoint
          ? `${apiBase}/api/admin/quotations/${target.id}/docx`
          : `${apiBase}/api/admin/quotations/export-docx`,
        {
          method: useSavedEndpoint ? "GET" : "POST",
          headers: {
            Authorization: `Bearer ${auth.token}`,
            ...(!useSavedEndpoint ? { "Content-Type": "application/json" } : {}),
          },
          ...(!useSavedEndpoint ? { body: JSON.stringify(target) } : {}),
        },
      );
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.message || `Export failed (HTTP ${res.status})`);
      }
      const blob = await res.blob();
      const safeName = (target.quotationNo || "ACS-Quotation").replace(/[^A-Z0-9._-]+/gi, "-");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${safeName}.docx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${safeName}.docx (exact ACS Word replica).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to export Word file.");
    } finally {
      setDownloadingDocx(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || auth?.status !== "authenticated") return;
    try {
      await auth.apiRequest(`/api/admin/quotations/${deleteTarget.id}`, { method: "DELETE" });
      setQuotations((prev) => prev.filter((q) => q.id !== deleteTarget.id));
      toast.success(`Deleted quotation ${deleteTarget.quotationNo}.`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete quotation.");
    }
  };

  const updateRateRow = (idx: number, patch: Partial<QuotationRateRow>) => {
    setDraft((prev) => {
      const nextRows = prev.rateItems.map((r, i) => (i === idx ? { ...r, ...patch } : r));
      return {
        ...prev,
        rateItems: nextRows,
        servicesHeadline: nextRows.map((r) => r.serviceName.trim().toUpperCase()).filter(Boolean).join("  |  "),
        workType: nextRows.map((r) => r.serviceName.trim()).filter(Boolean).join(" / "),
      };
    });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return quotations.filter((item) => {
      const matchQ =
        !q ||
        item.quotationNo.toLowerCase().includes(q) ||
        item.toName.toLowerCase().includes(q) ||
        item.siteName.toLowerCase().includes(q) ||
        item.workType.toLowerCase().includes(q) ||
        item.mobile.toLowerCase().includes(q);
      const matchSt = statusFilter === "All" || item.status === statusFilter;
      return matchQ && matchSt;
    });
  }, [quotations, search, statusFilter]);

  const counts = useMemo(
    () => ({
      total: quotations.length,
      draft: quotations.filter((q) => q.status === "DRAFT").length,
      sent: quotations.filter((q) => q.status === "SENT").length,
      accepted: quotations.filter((q) => q.status === "ACCEPTED").length,
    }),
    [quotations],
  );

  if (mode === "editor") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            tooltip="Return to saved Monthly Quotations list"
            onClick={() => {
              setMode("list");
              void loadQuotations();
            }}
          >
            <ArrowLeft className="size-4" />
            Back to Quotations
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={downloadingDocx}
              onClick={() => void handleDownloadDocx(draft)}
            >
              <FileDown className="size-4" />
              {downloadingDocx ? "Generating .docx..." : "Download Word (.docx)"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => printMonthlyQuotationPdf(draft)}
            >
              <Printer className="size-4" />
              Export PDF / Print
            </Button>
            <Button type="button" size="sm" disabled={saving} onClick={() => void handleSave()}>
              <Save className="size-4" />
              {saving ? "Saving..." : draft.id ? "Update Quotation" : "Save Quotation"}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
          {/* Left Editable Form */}
          <div className="acs-card space-y-4 p-5 xl:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-foreground">Edit Monthly Quotation Fields</h3>
              <Select
                value={draft.status}
                onValueChange={(v) => setDraft({ ...draft, status: v as QuotationStatus })}
              >
                <SelectTrigger className="h-8 w-32 text-xs">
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

            {data.sites.length > 0 && (
              <div className="space-y-1">
                <Label className="text-xs">Quick Fill from Existing Client Site (Optional)</Label>
                <Select onValueChange={handlePrefillFromSite}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Choose a site to auto-fill client details..." />
                  </SelectTrigger>
                  <SelectContent>
                    {data.sites.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.siteName} {s.clientName ? `(${s.clientName})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="q-no" className="text-xs">Quotation No.</Label>
                <Input
                  id="q-no"
                  value={draft.quotationNo}
                  onChange={(e) => setDraft({ ...draft, quotationNo: e.target.value.toUpperCase() })}
                  className="font-mono text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="q-date" className="text-xs">Quotation Date</Label>
                <Input
                  id="q-date"
                  type="date"
                  value={draft.quotationDate}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      quotationDate: e.target.value,
                      dateLabel: formatQuotationDateLabel(e.target.value),
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="q-to" className="text-xs">To (Recipient / Designation) *</Label>
                <Input
                  id="q-to"
                  value={draft.toName}
                  onChange={(e) => setDraft({ ...draft, toName: e.target.value })}
                  placeholder="e.g. The President - Mr. Ashim Munshi"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="q-site" className="text-xs">Site Name *</Label>
                <Input
                  id="q-site"
                  value={draft.siteName}
                  onChange={(e) => setDraft({ ...draft, siteName: e.target.value })}
                  placeholder="e.g. Mangalam Park"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="q-addr" className="text-xs">Address</Label>
              <Textarea
                id="q-addr"
                rows={2}
                value={draft.address}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="q-mobile" className="text-xs">Mobile</Label>
                <Input
                  id="q-mobile"
                  value={draft.mobile}
                  onChange={(e) => setDraft({ ...draft, mobile: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="q-email" className="text-xs">Email</Label>
                <Input
                  id="q-email"
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="q-work" className="text-xs">Work Type</Label>
                <Input
                  id="q-work"
                  value={draft.workType}
                  onChange={(e) => setDraft({ ...draft, workType: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="q-basis" className="text-xs">Duty Basis</Label>
                <Input
                  id="q-basis"
                  value={draft.dutyBasis}
                  onChange={(e) => setDraft({ ...draft, dutyBasis: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="q-headline" className="text-xs">Banner Services Headline</Label>
                <Input
                  id="q-headline"
                  value={draft.servicesHeadline}
                  onChange={(e) => setDraft({ ...draft, servicesHeadline: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="q-salutation" className="text-xs">Salutation</Label>
                <Input
                  id="q-salutation"
                  value={draft.salutation}
                  onChange={(e) => setDraft({ ...draft, salutation: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="q-intro" className="text-xs">Opening Paragraph</Label>
              <Textarea
                id="q-intro"
                rows={2}
                value={draft.introText}
                onChange={(e) => setDraft({ ...draft, introText: e.target.value })}
              />
            </div>

            <Separator />

            {/* Commercial Rate Rows */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-primary uppercase">Commercial Rate Rows</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-xs"
                  tooltip="Add another service category & monthly rate row"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      rateItems: [
                        ...prev.rateItems,
                        {
                          serviceName: "Housekeeping Staff",
                          dutyLine1: "8 hours/day",
                          dutyLine2: "26 days/month",
                          monthlyRateText: "₹12,500 per person/month",
                        },
                      ],
                    }))
                  }
                >
                  <Plus className="size-3.5" />
                  Add Row
                </Button>
              </div>
              {draft.rateItems.map((row, idx) => (
                <div key={idx} className="space-y-2 rounded-lg border bg-background p-3">
                  <div className="flex items-center justify-between gap-2">
                    <Input
                      aria-label={`Service ${idx + 1}`}
                      value={row.serviceName}
                      onChange={(e) => updateRateRow(idx, { serviceName: e.target.value })}
                      placeholder="Service / Particulars"
                      className="h-8 text-xs font-medium"
                    />
                    {draft.rateItems.length > 1 && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Remove service row ${idx + 1}`}
                        className="size-7 text-danger"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            rateItems: prev.rateItems.filter((_, i) => i !== idx),
                          }))
                        }
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <Input
                      value={row.dutyLine1}
                      onChange={(e) => updateRateRow(idx, { dutyLine1: e.target.value })}
                      placeholder="12 hours/day"
                      className="h-8 text-xs"
                    />
                    <Input
                      value={row.dutyLine2}
                      onChange={(e) => updateRateRow(idx, { dutyLine2: e.target.value })}
                      placeholder="30 days/month"
                      className="h-8 text-xs"
                    />
                    <Input
                      aria-label={`Monthly Rate ${idx + 1}`}
                      value={row.monthlyRateText}
                      onChange={(e) => updateRateRow(idx, { monthlyRateText: e.target.value })}
                      placeholder="₹14,200 per person/month"
                      className="h-8 text-xs font-semibold"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              <div className="space-y-1">
                <Label htmlFor="q-gst" className="text-xs">GST Note</Label>
                <Input
                  id="q-gst"
                  value={draft.gstNote}
                  onChange={(e) => setDraft({ ...draft, gstNote: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="q-inc" className="text-xs">Included in Rate Note</Label>
                <Input
                  id="q-inc"
                  value={draft.includedNote}
                  onChange={(e) => setDraft({ ...draft, includedNote: e.target.value })}
                />
              </div>
            </div>

            <Separator />

            {/* Basic Terms */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-primary uppercase">Basic Terms Bullets</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-xs"
                  onClick={() => setDraft((p) => ({ ...p, terms: [...p.terms, ""] }))}
                >
                  <Plus className="size-3.5" />
                  Add Term
                </Button>
              </div>
              {draft.terms.map((t, idx) => (
                <div key={idx} className="flex gap-1.5">
                  <Input
                    value={t}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        terms: prev.terms.map((x, i) => (i === idx ? e.target.value : x)),
                      }))
                    }
                    className="h-8 text-xs"
                  />
                  {draft.terms.length > 1 && (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-8 shrink-0 text-danger"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          terms: prev.terms.filter((_, i) => i !== idx),
                        }))
                      }
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  )}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="q-sig-org" className="text-xs">Signatory Organization</Label>
                <Input
                  id="q-sig-org"
                  value={draft.signatoryOrg}
                  onChange={(e) => setDraft({ ...draft, signatoryOrg: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="q-sig-line" className="text-xs">Signatory Name / Title</Label>
                <Input
                  id="q-sig-line"
                  value={draft.signatoryLine}
                  onChange={(e) => setDraft({ ...draft, signatoryLine: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Right Live Exact-Replica Preview */}
          <div className="space-y-2 xl:col-span-7 xl:sticky xl:top-20">
            <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">Live Word (.docx) Replica Preview</span>
              <span>Updates live as you type</span>
            </div>
            <MonthlyQuotationPreview quotation={draft} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Monthly Quotations" value={counts.total} icon={FileText} tone="primary" />
        <StatCard label="Drafts" value={counts.draft} icon={Pencil} tone="warning" />
        <StatCard label="Sent to Clients" value={counts.sent} icon={Copy} tone="info" />
        <StatCard label="Accepted" value={counts.accepted} icon={FileDown} tone="success" />
      </section>

      <section className="acs-card space-y-4 p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1 lg:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search monthly quotations"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search quotation no, client, site, work type..."
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Statuses</SelectItem>
                <SelectItem value="DRAFT">DRAFT</SelectItem>
                <SelectItem value="SENT">SENT</SelectItem>
                <SelectItem value="ACCEPTED">ACCEPTED</SelectItem>
                <SelectItem value="REJECTED">REJECTED</SelectItem>
              </SelectContent>
            </Select>
            {(search || statusFilter !== "All") && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("All");
                }}
              >
                <RotateCcw className="size-3.5" />
                Reset Filters
              </Button>
            )}
          </div>

          <Button type="button" onClick={() => void openNewQuotation()}>
            <Plus className="size-4" />
            New Monthly Quotation
          </Button>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="acs-table-header hover:bg-transparent">
                <TableHead>Quotation No.</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>To / Client</TableHead>
                <TableHead>Site</TableHead>
                <TableHead>Services &amp; Rates</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                    {loading
                      ? "Loading saved monthly quotations..."
                      : 'No monthly quotations yet. Click "New Monthly Quotation" to create one using your official Word template.'}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((q) => (
                  <TableRow key={q.id}>
                    <TableCell className="whitespace-nowrap font-mono text-xs font-semibold text-primary">
                      {q.quotationNo}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {q.dateLabel}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-foreground">{q.toName}</div>
                      <div className="text-xs text-muted-foreground">{q.mobile || q.email || "—"}</div>
                    </TableCell>
                    <TableCell className="text-foreground">{q.siteName}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {q.rateItems.map((r) => `${r.serviceName}: ${r.monthlyRateText}`).join(" · ")}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_BADGE[q.status]}>{q.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`View ${q.quotationNo}`}
                          onClick={() => setPreviewRecord(q)}
                        >
                          <Eye className="size-4 text-primary" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Edit ${q.quotationNo}`}
                          onClick={() => openEditQuotation(q)}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 gap-1 px-2 text-xs"
                          tooltip={`Download Word (.docx) replica of ${q.quotationNo}`}
                          onClick={() => void handleDownloadDocx(q)}
                        >
                          <FileDown className="size-3.5" />
                          Word
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 gap-1 px-2 text-xs"
                          tooltip={`Open printable PDF view for ${q.quotationNo}`}
                          onClick={() => printMonthlyQuotationPdf(q)}
                        >
                          <Printer className="size-3.5" />
                          PDF
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Duplicate ${q.quotationNo}`}
                          tooltip={`Clone ${q.quotationNo} as a new quotation draft`}
                          onClick={() => void handleDuplicate(q)}
                        >
                          <Copy className="size-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Delete ${q.quotationNo}`}
                          onClick={() => setDeleteTarget(q)}
                        >
                          <Trash2 className="size-4 text-danger" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      <Dialog open={Boolean(previewRecord)} onOpenChange={(o) => !o && setPreviewRecord(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex flex-wrap items-center justify-between gap-2 pr-8">
              <span>Quotation Replica — {previewRecord?.quotationNo}</span>
              {previewRecord && (
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => void handleDownloadDocx(previewRecord)}>
                    <FileDown className="size-4" />
                    Download Word (.docx)
                  </Button>
                  <Button size="sm" onClick={() => printMonthlyQuotationPdf(previewRecord)}>
                    <Printer className="size-4" />
                    Export PDF / Print
                  </Button>
                </div>
              )}
            </DialogTitle>
            <DialogDescription>
              Exact ACS Manpower Supply Quotation replica ready for MS Word download or PDF printing.
            </DialogDescription>
          </DialogHeader>
          {previewRecord && <MonthlyQuotationPreview quotation={previewRecord} />}
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete quotation {deleteTarget?.quotationNo}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the saved quotation for {deleteTarget?.siteName}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleDelete()}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
