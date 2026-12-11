import { useMemo, useState } from "react";
import { ArrowLeft, FileDown, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { openMusterPrintWindow } from "@/lib/attendance-print";

interface BlankAttendanceFormViewProps {
  onBack?: () => void;
}

/**
 * Universal Blank Monthly Master Roll Sheet view (no site name, no pre-filled employee
 * names) with live format preview, configurable day count (28–31) & blank row count,
 * and direct Print / Save-as-PDF controls.
 */
export function BlankAttendanceFormView({ onBack }: BlankAttendanceFormViewProps) {
  const [dayCount, setDayCount] = useState<number>(31);
  const [rowCount, setRowCount] = useState<number>(24);

  const days = useMemo(
    () => Array.from({ length: dayCount }, (_, i) => i + 1),
    [dayCount]
  );

  const handleOpenPrint = () => {
    const ok = openMusterPrintWindow({
      days,
      blank: true,
      universalBlank: true,
      blankRowCount: rowCount,
      rows: [],
      grandTotals: { normal: 0, extra: 0, nhDays: 0, otHours: 0, total: 0 },
    });
    if (!ok) {
      toast.error("Please allow pop-ups to print or save PDF.");
    }
  };

  return (
    <div className="space-y-4">
      <section className="acs-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          {onBack ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onBack}
              className="mt-0.5 shrink-0"
            >
              <ArrowLeft className="size-4" />
              Back to Attendance
            </Button>
          ) : null}
          <div>
            <h2 className="text-base font-bold text-foreground">
              Blank Attendance Form — Universal Printable Sheet
            </h2>
            <p className="text-xs text-muted-foreground">
              Clean blank muster sheet with no site or employee names pre-filled — ready for offline field printing or PDF export.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">Days:</span>
            <Select value={String(dayCount)} onValueChange={(v) => setDayCount(Number(v))}>
              <SelectTrigger aria-label="Sheet days count" className="h-8 w-[108px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="31">31 Days</SelectItem>
                <SelectItem value="30">30 Days</SelectItem>
                <SelectItem value="29">29 Days</SelectItem>
                <SelectItem value="28">28 Days</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">Rows:</span>
            <Select value={String(rowCount)} onValueChange={(v) => setRowCount(Number(v))}>
              <SelectTrigger aria-label="Sheet blank rows count" className="h-8 w-[106px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="18">18 Rows</SelectItem>
                <SelectItem value="24">24 Rows</SelectItem>
                <SelectItem value="30">30 Rows</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button type="button" variant="outline" size="sm" onClick={handleOpenPrint}>
            <Printer className="size-4" />
            Print Sheet
          </Button>
          <Button type="button" size="sm" onClick={handleOpenPrint}>
            <FileDown className="size-4" />
            Download / Save PDF
          </Button>
        </div>
      </section>

      {/* Live Printable Format Preview */}
      <section className="acs-card overflow-hidden p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2 border-b-2 border-[#1F497D] pb-2">
          <div>
            <p className="text-sm font-bold tracking-wide text-[#1F497D] uppercase">
              Advance Corporate Security — Monthly Master Roll Sheet (Blank Printable Format)
            </p>
            <p className="mt-1 text-[11px] font-medium text-slate-600">
              Site / Unit: ______________________________ &nbsp;&nbsp; Month / Year: ____________________
            </p>
            <p className="mt-0.5 text-[10px] text-muted-foreground">
              Codes: P = Normal (1) · P/P = Double Duty (1+1) · NH = National Holiday (1) · H = Half Day (0.5) · A = Absent · L = Leave · WO = Off
            </p>
          </div>
          <div className="text-right text-xs text-muted-foreground">
            <div>
              Days in Sheet: <strong className="text-foreground">{days.length}</strong>
            </div>
            <div>
              Blank Rows: <strong className="text-foreground">{rowCount}</strong>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto rounded border border-slate-300 bg-white">
          <table className="w-full border-collapse text-[10px] text-slate-900">
            <thead>
              <tr className="bg-slate-100 font-bold">
                <th className="w-7 border border-slate-300 px-1 py-1.5 text-center">Sl</th>
                <th className="w-20 border border-slate-300 px-1.5 py-1.5 text-left">Rank</th>
                <th className="w-32 border border-slate-300 px-1.5 py-1.5 text-left">Employee Name</th>
                {days.map((d) => (
                  <th key={d} className="min-w-[20px] border border-slate-300 px-0.5 py-1.5 text-center">
                    {d}
                  </th>
                ))}
                <th className="w-10 border border-slate-300 px-1 py-1.5 text-center">Normal</th>
                <th className="w-10 border border-slate-300 px-1 py-1.5 text-center">Extra</th>
                <th className="w-9 border border-slate-300 px-1 py-1.5 text-center">NH</th>
                <th className="w-10 border border-slate-300 px-1 py-1.5 text-center">OT Hrs</th>
                <th className="w-10 border border-slate-300 px-1 py-1.5 text-center">Total</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: rowCount }, (_, rIdx) => (
                <tr key={rIdx}>
                  <td className="h-5 border border-slate-300 px-1">&nbsp;</td>
                  <td className="border border-slate-300 px-1">&nbsp;</td>
                  <td className="border border-slate-300 px-1">&nbsp;</td>
                  {days.map((d) => (
                    <td key={d} className="border border-slate-300 px-0.5">
                      &nbsp;
                    </td>
                  ))}
                  <td className="border border-slate-300 px-1">&nbsp;</td>
                  <td className="border border-slate-300 px-1">&nbsp;</td>
                  <td className="border border-slate-300 px-1">&nbsp;</td>
                  <td className="border border-slate-300 px-1">&nbsp;</td>
                  <td className="border border-slate-300 px-1">&nbsp;</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 font-semibold">
                <td colSpan={3} className="border border-slate-300 px-2 py-1.5 text-right">
                  Total Attendance
                </td>
                <td colSpan={days.length} className="border border-slate-300 px-2 py-1.5 text-center text-slate-500">
                  Blank Monthly Master Roll Format ({days.length} Days)
                </td>
                <td className="border border-slate-300 px-1">&nbsp;</td>
                <td className="border border-slate-300 px-1">&nbsp;</td>
                <td className="border border-slate-300 px-1">&nbsp;</td>
                <td className="border border-slate-300 px-1">&nbsp;</td>
                <td className="border border-slate-300 px-1">&nbsp;</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="mt-8 flex flex-wrap items-end justify-between gap-6 px-2 text-xs text-slate-700">
          <div className="min-w-[180px] border-t border-slate-400 pt-1 text-center font-semibold">
            Signature
          </div>
          <div className="min-w-[180px] border-t border-slate-400 pt-1 text-center font-semibold">
            Authorized Signatory
          </div>
        </div>
      </section>
    </div>
  );
}
