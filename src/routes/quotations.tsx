import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CalendarDays, FileSpreadsheet, Shield } from "lucide-react";
import { MonthlyQuotationBuilder } from "@/components/quotations/MonthlyQuotationBuilder";
import { BreakdownQuotationBuilder } from "@/components/quotations/BreakdownQuotationBuilder";

export type QuotationSectionType = "monthly" | "per-day" | "security-guard";

const QUOTATION_SECTIONS: {
  id: QuotationSectionType;
  label: string;
  description: string;
  icon: typeof CalendarDays;
}[] = [
  {
    id: "monthly",
    label: "Monthly Quotation",
    description: "Fixed monthly manpower supply rates with dynamic service & duty table.",
    icon: CalendarDays,
  },
  {
    id: "per-day",
    label: "Per Day Basis Quotation",
    description: "Multi-role per-day & 26-day commercial rate table (Basic, ESI, EPF, Admin, Reliever).",
    icon: FileSpreadsheet,
  },
  {
    id: "security-guard",
    label: "Only For Security Guard Quotation",
    description: "Detailed Security Guard monthly commercial rate schedule including Bonus & Round Off.",
    icon: Shield,
  },
];

export const Route = createFileRoute("/quotations")({
  validateSearch: (search: Record<string, unknown>): { type?: QuotationSectionType } => {
    const raw = typeof search["type"] === "string" ? search["type"].toLowerCase() : "";
    if (raw === "per-day" || raw === "security-guard" || raw === "monthly") {
      return { type: raw };
    }
    return {};
  },
  head: () => ({
    meta: [
      { title: "Quotations — ACS Admin Panel" },
      {
        name: "description",
        content:
          "Create, customize, preview, and export Monthly, Per Day Basis, and Security Guard Quotations in Word (.docx) and PDF formats for Advance Corporate Security.",
      },
      { property: "og:title", content: "Quotations — ACS Admin Panel" },
      {
        property: "og:description",
        content: "Monthly, Per Day Basis & Security Guard Quotation builders with Word (.docx) and PDF export.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: QuotationsPage,
});

function QuotationsPage() {
  const { type } = Route.useSearch();
  const navigate = useNavigate();
  const activeType: QuotationSectionType = type ?? "monthly";
  const currentMeta = QUOTATION_SECTIONS.find((s) => s.id === activeType) ?? QUOTATION_SECTIONS[0]!;

  return (
    <div className="space-y-5">
      {/* Dedicated Section Header + Quick Section Switcher synced with Sidebar Dropdown */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
        <div>
          <h2 className="text-base font-bold text-foreground">{currentMeta.label}</h2>
          <p className="text-xs text-muted-foreground">{currentMeta.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-muted/60 p-1">
          {QUOTATION_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const isActive = activeType === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => void navigate({ to: "/quotations", search: { type: sec.id } })}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "bg-background font-semibold text-primary shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="size-3.5" />
                <span>{sec.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Render completely separate section per selected Quotation option */}
      {activeType === "monthly" ? (
        <MonthlyQuotationBuilder key="monthly" />
      ) : activeType === "per-day" ? (
        <BreakdownQuotationBuilder key="per-day" variant="PER_DAY" />
      ) : (
        <BreakdownQuotationBuilder key="security-guard" variant="SECURITY_GUARD" />
      )}
    </div>
  );
}
