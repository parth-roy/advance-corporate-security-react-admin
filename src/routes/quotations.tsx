import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, FileSpreadsheet, ScrollText } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MonthlyQuotationBuilder } from "@/components/quotations/MonthlyQuotationBuilder";

export const Route = createFileRoute("/quotations")({
  head: () => ({
    meta: [
      { title: "Quotations — ACS Admin Panel" },
      {
        name: "description",
        content:
          "Create, customize, preview, and export Monthly and Party-Wise Manpower Supply Quotations in Word (.docx) and PDF formats for Advance Corporate Security.",
      },
      { property: "og:title", content: "Quotations — ACS Admin Panel" },
      {
        property: "og:description",
        content: "Monthly & Party-Wise Quotation builder with Word (.docx) and PDF export.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: QuotationsPage,
});

function QuotationsPage() {
  const [tab, setTab] = useState<"monthly" | "per-party">("monthly");

  return (
    <div className="space-y-6">
      <Tabs value={tab} onValueChange={(v) => setTab(v as "monthly" | "per-party")} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="monthly" className="gap-1.5">
              <CalendarDays className="size-3.5" />
              Monthly Quotation
            </TabsTrigger>
            <TabsTrigger value="per-party" className="gap-1.5">
              <FileSpreadsheet className="size-3.5" />
              Party / Per-Duty Quotation
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="monthly" className="mt-0">
          <MonthlyQuotationBuilder />
        </TabsContent>

        <TabsContent value="per-party" className="mt-0">
          <div className="acs-card mx-auto max-w-2xl space-y-3 p-8 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ScrollText className="size-6" />
            </div>
            <h2 className="text-lg font-bold text-foreground">
              Party / Per-Duty Quotation Template Ready
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Monthly Quotations are active in the first tab using your official ACS Word template.
              Whenever you share your <strong>Party / Per-Duty Quotation</strong> Word (<code>.docx</code>) file,
              we will plug its exact replica and `.docx` + PDF exporter directly into this section in the same way.
            </p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
