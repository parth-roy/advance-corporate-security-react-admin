import { useMemo, useState } from "react";
import { Download, FileSpreadsheet, Printer } from "lucide-react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/acs/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { AttendanceRecord, AttendanceStatus, SiteMusterApproval } from "@/lib/acs-types";
import {
  ATTENDANCE_STATUS_META,
  findRecordForEmployeeDate,
  formatDayIso,
  formatMonthLabel,
  getDaysInMonth,
  getExtendedDutyCounts,
  getLocalTodayIso,
  type SiteEmployeeSummary,
  statusToCode,
} from "@/lib/attendance-utils";
import { downloadCsv } from "@/lib/acs-utils";
import { cn } from "@/lib/utils";

function codeBadgeStyle(code: string): string {
  if (code === "P") return "text-success font-semibold bg-success-soft/60";
  if (code === "P/P") return "text-info font-bold bg-info-soft";
  if (code === "NH") return "text-primary font-bold bg-brand-accent-soft/80";
  if (code === "H" || code === "L") return "text-warning font-semibold bg-warning-soft/60";
  if (code === "A") return "text-danger font-semibold bg-danger-soft/70";
  if (code === "WO") return "text-muted-foreground font-medium bg-muted";
  if (code && code !== "·") return "text-info font-semibold bg-info-soft/50";
  return "text-muted-foreground/50";
}

function formatCellCode(rec: AttendanceRecord | undefined): string {
  if (!rec) return "";
  if (rec.dutyType === "CUSTOM" && typeof rec.shiftFraction === "number" && rec.shiftFraction > 0) {
    return String(rec.shiftFraction);
  }
  return statusToCode(rec.status);
}

function escapePrintHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function openMusterPrintWindow(options: {
  siteName: string;
  yearMonth: string;
  monthLabel: string;
  days: number[];
  blank: boolean;
  musterApproval?: SiteMusterApproval | null;
  rows: {
    sl: number;
    designation: string;
    employeeName: string;
    employeeId?: string;
    dayCodes: string[];
    normalDuty: number;
    extraDuty: number;
    nhDays: number;
    otHours: number;
    totalDuty: number;
  }[];
  grandTotals: {
    normal: number;
    extra: number;
    nhDays: number;
    otHours: number;
    total: number;
  };
}): boolean {
  if (typeof window === "undefined") return false;
  const popup = window.open("", "_blank", "width=1200,height=850");
  if (!popup) return false;

  const { siteName, yearMonth, monthLabel, days, blank, musterApproval, rows, grandTotals } = options;
  const dayHeadersHtml = days.map((d) => `<th class="day-col">${d}</th>`).join("");
  const blankRowCount = 24;

  const bodyRowsHtml = blank
    ? Array.from({ length: blankRowCount }, () => {
        const emptyDays = days.map(() => `<td class="day-cell">&nbsp;</td>`).join("");
        return `<tr>
          <td class="sl-col">&nbsp;</td>
          <td class="rank-col">&nbsp;</td>
          <td class="name-col">&nbsp;</td>
          ${emptyDays}
          <td class="sum-col">&nbsp;</td>
          <td class="sum-col">&nbsp;</td>
          <td class="sum-col">&nbsp;</td>
          <td class="sum-col">&nbsp;</td>
          <td class="sum-col">&nbsp;</td>
        </tr>`;
      }).join("")
    : rows
        .map((r) => {
          const dayCells = r.dayCodes
            .map((code) => {
              const cls =
                code === "P"
                  ? "c-p"
                  : code === "P/P"
                    ? "c-pp"
                    : code === "NH"
                      ? "c-nh"
                      : code === "A"
                        ? "c-a"
                        : code === "H" || code === "L"
                          ? "c-hl"
                          : "";
              return `<td class="day-cell ${cls}">${escapePrintHtml(code || "")}</td>`;
            })
            .join("");
          return `<tr>
            <td class="sl-col">${r.sl}</td>
            <td class="rank-col">${escapePrintHtml(r.designation)}</td>
            <td class="name-col"><b>${escapePrintHtml(r.employeeName)}</b>${r.employeeId ? `<div class="emp-id">${escapePrintHtml(r.employeeId)}</div>` : ""}</td>
            ${dayCells}
            <td class="sum-col">${r.normalDuty}</td>
            <td class="sum-col">${r.extraDuty}</td>
            <td class="sum-col">${r.nhDays}</td>
            <td class="sum-col">${r.otHours}</td>
            <td class="sum-col"><b>${r.totalDuty}</b></td>
          </tr>`;
        })
        .join("");

  const footerRowHtml = blank
    ? `<tr class="tfoot-row">
        <td colspan="3" style="text-align:right;font-weight:700;">Total Attendance</td>
        <td colspan="${days.length}" style="text-align:center;color:#64748b;">${escapePrintHtml(monthLabel)} (${days.length} Days Blank Format)</td>
        <td class="sum-col">&nbsp;</td>
        <td class="sum-col">&nbsp;</td>
        <td class="sum-col">&nbsp;</td>
        <td class="sum-col">&nbsp;</td>
        <td class="sum-col">&nbsp;</td>
      </tr>`
    : `<tr class="tfoot-row">
        <td colspan="3" style="text-align:right;font-weight:700;">Total Attendance (${rows.length} Personnel)</td>
        <td colspan="${days.length}" style="text-align:center;color:#475569;">${escapePrintHtml(monthLabel)} · Grand Duty Summary</td>
        <td class="sum-col"><b>${grandTotals.normal}</b></td>
        <td class="sum-col"><b>${grandTotals.extra}</b></td>
        <td class="sum-col"><b>${grandTotals.nhDays}</b></td>
        <td class="sum-col"><b>${grandTotals.otHours}</b></td>
        <td class="sum-col"><b>${grandTotals.total}</b></td>
      </tr>`;

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapePrintHtml(siteName)} — ${escapePrintHtml(monthLabel)} (${blank ? "Blank Format" : "Muster Register"})</title>
  <style>
    @page { size: auto; margin: 6mm 7mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #0f172a; background: #fff; font-size: 9px; }
    .hdr { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #1F497D; padding-bottom: 5px; margin-bottom: 7px; }
    .hdr-title { font-size: 10px; font-weight: 700; color: #1F497D; letter-spacing: 0.04em; text-transform: uppercase; }
    .hdr-site { font-size: 13px; font-weight: 700; color: #0f172a; margin-top: 2px; }
    .hdr-sub { font-size: 8.5px; color: #475569; margin-top: 2px; }
    .hdr-right { text-align: right; font-size: 9px; color: #334155; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    th, td { border: 1px solid #94a3b8; padding: 2.5px 1.5px; text-align: center; vertical-align: middle; overflow: hidden; word-wrap: break-word; }
    th { background: #eef2f7; font-weight: 700; color: #0f172a; font-size: 8px; }
    .sl-col { width: 22px; }
    .rank-col { width: 64px; text-align: left; padding-left: 3px; font-size: 8px; }
    .name-col { width: 108px; text-align: left; padding-left: 3px; font-size: 8px; }
    .emp-id { font-size: 7px; color: #64748b; font-family: monospace; }
    .day-col, .day-cell { font-size: 7.5px; padding: 2px 0.5px; }
    .day-cell { height: ${blank ? "19px" : "18px"}; }
    .sum-col { width: 32px; font-size: 8px; }
    .c-p { background: #ecfdf5; color: #047857; font-weight: 700; }
    .c-pp { background: #eff6ff; color: #1d4ed8; font-weight: 700; }
    .c-nh { background: #eef2ff; color: #4338ca; font-weight: 700; }
    .c-a { background: #fef2f2; color: #b91c1c; font-weight: 700; }
    .c-hl { background: #fffbeb; color: #b45309; font-weight: 700; }
    .tfoot-row td { background: #f1f5f9; font-size: 8.5px; padding: 4px 2px; }
    .ftr { margin-top: 10px; display: flex; justify-content: space-between; align-items: flex-end; font-size: 8.5px; color: #475569; }
    .sig-line { min-width: 170px; border-top: 1px solid #64748b; padding-top: 3px; text-align: center; margin-top: 22px; }
  </style>
</head>
<body>
  <div class="hdr">
    <div>
      <div class="hdr-title">Advance Corporate Security — Monthly Muster Roll Sheet${blank ? " (Blank Printable Format)" : ""}</div>
      <div class="hdr-site">SITE: ${escapePrintHtml(siteName)} &nbsp;|&nbsp; MONTH: ${escapePrintHtml(monthLabel)} (${escapePrintHtml(yearMonth)})</div>
      <div class="hdr-sub">Codes: P = Normal (1) · P/P = Double Duty (1+1) · NH = National Holiday (1) · H = Half Day (0.5) · A = Absent · L = Leave · WO = Off</div>
    </div>
    <div class="hdr-right">
      <div>Days in Month: <b>${days.length}</b></div>
      ${
        !blank && musterApproval?.verifiedByName
          ? `<div>Verified: ${escapePrintHtml(musterApproval.verifiedByName)} (${escapePrintHtml(musterApproval.verificationStatus)})</div>`
          : `<div>Rows: ${blank ? `${blankRowCount} Blank` : rows.length}</div>`
      }
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th class="sl-col">Sl</th>
        <th class="rank-col">Rank</th>
        <th class="name-col">Employee Name</th>
        ${dayHeadersHtml}
        <th class="sum-col">Normal</th>
        <th class="sum-col">Extra</th>
        <th class="sum-col">NH</th>
        <th class="sum-col">OT Hrs</th>
        <th class="sum-col">Total</th>
      </tr>
    </thead>
    <tbody>
      ${bodyRowsHtml}
    </tbody>
    <tfoot>
      ${footerRowHtml}
    </tfoot>
  </table>

  <div class="ftr">
    <div class="sig-line">Site Supervisor / Field Officer Signature</div>
    <div class="sig-line">Client Authorized Signatory &amp; Stamp</div>
  </div>

  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`;

  popup.document.open();
  popup.document.write(html);
  popup.document.close();
  return true;
}

export function MonthlyRegisterGrid({
  siteName,
  yearMonth,
  employees,
  records,
  musterApproval,
  isLocked = false,
  onMarkCell,
}: {
  siteName: string;
  yearMonth: string;
  employees: SiteEmployeeSummary[];
  records: AttendanceRecord[];
  musterApproval?: SiteMusterApproval | null;
  isLocked?: boolean;
  onMarkCell: (emp: SiteEmployeeSummary, dateIso: string, status: AttendanceStatus) => void;
}) {
  const totalDays = getDaysInMonth(yearMonth);
  const days = Array.from({ length: totalDays }, (_, i) => i + 1);
  const todayIso = getLocalTodayIso();
  const [openCellKey, setOpenCellKey] = useState<string | null>(null);

  const monthRecords = useMemo(
    () =>
      records.filter(
        (r) =>
          r.date.startsWith(yearMonth) &&
          r.location.trim().toLowerCase() === siteName.trim().toLowerCase(),
      ),
    [records, yearMonth, siteName],
  );

  const employeeRows = useMemo(() => {
    return employees.map((emp) => {
      let normalSum = 0;
      let extraSum = 0;
      let otHoursSum = 0;
      let nhDaysSum = 0;
      const dayRecords = days.map((day) => {
        const dateIso = formatDayIso(yearMonth, day);
        const rec = findRecordForEmployeeDate(monthRecords, emp, dateIso);
        if (rec) {
          const counts = getExtendedDutyCounts(rec);
          normalSum += counts.normalDuty;
          extraSum += counts.extraDuty;
          otHoursSum += counts.otHours;
          nhDaysSum += counts.nhDays;
        }
        return { day, dateIso, rec };
      });
      return {
        emp,
        dayRecords,
        normalDuty: Number(normalSum.toFixed(2)),
        extraDuty: Number(extraSum.toFixed(2)),
        otHours: Number(otHoursSum.toFixed(2)),
        nhDays: nhDaysSum,
        totalDuty: Number((normalSum + extraSum).toFixed(2)),
      };
    });
  }, [employees, monthRecords, days, yearMonth]);

  const grandTotals = useMemo(
    () =>
      employeeRows.reduce(
        (acc, row) => ({
          normal: Number((acc.normal + row.normalDuty).toFixed(2)),
          extra: Number((acc.extra + row.extraDuty).toFixed(2)),
          otHours: Number((acc.otHours + row.otHours).toFixed(2)),
          nhDays: acc.nhDays + row.nhDays,
          total: Number((acc.total + row.totalDuty).toFixed(2)),
        }),
        { normal: 0, extra: 0, otHours: 0, nhDays: 0, total: 0 },
      ),
    [employeeRows],
  );

  const handleExportRegister = () => {
    const dayCols = days.map((d) => String(d));
    const headers = [
      "Sl No",
      "Rank / Designation",
      "Employee ID",
      "Employee Name",
      "Home Site (Reliever)",
      ...dayCols,
      "Normal Duty",
      "Extra Duty",
      "NH Days",
      "OT Hours",
      "Total Duty",
    ];
    const rows = employeeRows.map((row, idx) => [
      String(idx + 1),
      row.emp.designation,
      row.emp.employeeId || "—",
      row.emp.employeeName,
      row.emp.isReliever ? `Reliever (${row.emp.primarySiteName || "External"})` : siteName,
      ...row.dayRecords.map((d) => formatCellCode(d.rec)),
      String(row.normalDuty),
      String(row.extraDuty),
      String(row.nhDays),
      String(row.otHours),
      String(row.totalDuty),
    ]);
    rows.push([
      "",
      "",
      "",
      `TOTAL ATTENDANCE (${siteName})`,
      "",
      ...days.map(() => ""),
      String(grandTotals.normal),
      String(grandTotals.extra),
      String(grandTotals.nhDays),
      String(grandTotals.otHours),
      String(grandTotals.total),
    ]);

    downloadCsv(`acs-register-${siteName.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-${yearMonth}.csv`, headers, rows);
    toast.success("Monthly register CSV exported.");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-lg border bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold tracking-wider text-primary uppercase">
              Advance Corporate Security — Monthly Muster Roll Sheet
            </p>
            {musterApproval && <StatusBadge status={musterApproval.verificationStatus} />}
          </div>
          <p className="text-sm font-semibold text-foreground">
            UNIT: {siteName} · {formatMonthLabel(yearMonth)}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Click any date cell to mark/change: P = Normal (1), P/P = Double (1+1), NH = Holiday (1), H = Half (0.5), A = Absent, L = Leave, WO = Off
          </p>
          {musterApproval?.verifiedByName && (
            <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">
              Verified by {musterApproval.verifiedByName}
              {musterApproval.verifiedByDesignation ? ` (${musterApproval.verifiedByDesignation})` : ""}
              {musterApproval.verifiedDate ? ` on ${musterApproval.verifiedDate}` : ""}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const ok = openMusterPrintWindow({
                siteName,
                yearMonth,
                monthLabel: formatMonthLabel(yearMonth),
                days,
                blank: false,
                musterApproval: musterApproval ?? null,
                rows: employeeRows.map((row, idx) => ({
                  sl: idx + 1,
                  designation: row.emp.designation,
                  employeeName: row.emp.employeeName,
                  ...(row.emp.employeeId ? { employeeId: row.emp.employeeId } : {}),
                  dayCodes: row.dayRecords.map((d) => formatCellCode(d.rec)),
                  normalDuty: row.normalDuty,
                  extraDuty: row.extraDuty,
                  nhDays: row.nhDays,
                  otHours: row.otHours,
                  totalDuty: row.totalDuty,
                })),
                grandTotals,
              });
              if (!ok) toast.error("Please allow pop-ups to print or save PDF.");
            }}
          >
            <Printer className="size-4" />
            Print / PDF
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const ok = openMusterPrintWindow({
                siteName,
                yearMonth,
                monthLabel: formatMonthLabel(yearMonth),
                days,
                blank: true,
                rows: [],
                grandTotals: { normal: 0, extra: 0, nhDays: 0, otHours: 0, total: 0 },
              });
              if (!ok) toast.error("Please allow pop-ups to download/print the blank muster format.");
            }}
          >
            <FileSpreadsheet className="size-4" />
            Blank Format PDF
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleExportRegister}>
            <Download className="size-4" />
            Export Muster CSV
          </Button>
        </div>
      </div>

      {employeeRows.length === 0 ? (
        <div className="rounded-lg border p-8 text-center text-sm text-muted-foreground">
          No employees assigned to this site yet. Add an employee or attendance record to populate the monthly register.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-muted/60 text-left font-semibold text-foreground">
                <th className="sticky left-0 z-10 border-r border-b bg-muted px-2.5 py-2 text-center">Sl</th>
                <th className="sticky left-8 z-10 min-w-[110px] border-r border-b bg-muted px-2.5 py-2">Rank</th>
                <th className="sticky left-[142px] z-10 min-w-[160px] border-r border-b bg-muted px-2.5 py-2">Employee Name</th>
                {days.map((day) => {
                  const iso = formatDayIso(yearMonth, day);
                  const isToday = iso === todayIso;
                  return (
                    <th
                      key={day}
                      className={cn(
                        "min-w-[34px] border-r border-b px-1 py-2 text-center tabular-nums",
                        isToday && "bg-brand-accent-soft text-primary",
                      )}
                    >
                      {day}
                    </th>
                  );
                })}
                <th className="min-w-[60px] border-r border-b bg-muted/60 px-2 py-2 text-center">Normal</th>
                <th className="min-w-[56px] border-r border-b bg-muted/60 px-2 py-2 text-center">Extra</th>
                <th className="min-w-[48px] border-r border-b bg-muted/60 px-2 py-2 text-center">NH</th>
                <th className="min-w-[56px] border-r border-b bg-muted/60 px-2 py-2 text-center">OT Hrs</th>
                <th className="min-w-[64px] border-b bg-muted/80 px-2 py-2 text-center font-bold">Total</th>
              </tr>
            </thead>
            <tbody>
              {employeeRows.map((row, idx) => (
                <tr key={row.emp.key} className="border-b hover:bg-muted/20">
                  <td className="sticky left-0 z-10 border-r bg-card px-2.5 py-1.5 text-center tabular-nums text-muted-foreground">
                    {idx + 1}
                  </td>
                  <td className="sticky left-8 z-10 border-r bg-card px-2.5 py-1.5 text-muted-foreground">
                    <span className="line-clamp-1">{row.emp.designation}</span>
                  </td>
                  <td className="sticky left-[142px] z-10 border-r bg-card px-2.5 py-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-foreground">{row.emp.employeeName}</span>
                      {row.emp.isReliever && (
                        <Badge variant="info" className="px-1.5 py-0 text-[9px]">
                          Reliever
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1 font-mono text-[10px] text-muted-foreground">
                      {row.emp.employeeId && <span>{row.emp.employeeId}</span>}
                      {row.emp.isReliever && row.emp.primarySiteName && (
                        <span>· From {row.emp.primarySiteName}</span>
                      )}
                    </div>
                  </td>
                  {row.dayRecords.map(({ day, dateIso, rec }) => {
                    const code = formatCellCode(rec);
                    const cellKey = `${row.emp.key}::${dateIso}`;
                    return (
                      <td key={day} className="border-r p-0 text-center">
                        <Popover
                          open={openCellKey === cellKey}
                          onOpenChange={(isOpen) => setOpenCellKey(isOpen ? cellKey : null)}
                        >
                          <PopoverTrigger asChild>
                            <button
                              type="button"
                              disabled={isLocked}
                              aria-label={`${row.emp.employeeName} Day ${day}`}
                              className={cn(
                                "flex h-9 w-full items-center justify-center text-[11px] transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-75",
                                codeBadgeStyle(code),
                              )}
                            >
                              {code || "·"}
                            </button>
                          </PopoverTrigger>
                          <PopoverContent align="center" className="w-52 p-1.5">
                            <p className="px-2 py-1 text-[11px] font-semibold text-muted-foreground">
                              {row.emp.employeeName} ({dateIso})
                            </p>
                            <div className="grid grid-cols-1 gap-0.5">
                              {ATTENDANCE_STATUS_META.map((opt) => (
                                <button
                                  key={opt.status}
                                  type="button"
                                  onClick={() => {
                                    onMarkCell(row.emp, dateIso, opt.status);
                                    setOpenCellKey(null);
                                  }}
                                  className="flex items-center justify-between rounded px-2 py-1.5 text-left text-xs hover:bg-accent"
                                >
                                  <span className="font-medium text-foreground">{opt.shortLabel}</span>
                                  <span className="font-mono font-bold text-primary">{opt.code}</span>
                                </button>
                              ))}
                            </div>
                          </PopoverContent>
                        </Popover>
                      </td>
                    );
                  })}
                  <td className="border-r px-2 py-1.5 text-center font-medium tabular-nums text-foreground">
                    {row.normalDuty}
                  </td>
                  <td className="border-r px-2 py-1.5 text-center font-medium tabular-nums text-info">
                    {row.extraDuty}
                  </td>
                  <td className="border-r px-2 py-1.5 text-center font-medium tabular-nums text-primary">
                    {row.nhDays}
                  </td>
                  <td className="border-r px-2 py-1.5 text-center font-medium tabular-nums text-muted-foreground">
                    {row.otHours}
                  </td>
                  <td className="px-2 py-1.5 text-center font-bold tabular-nums text-foreground">
                    {row.totalDuty}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-muted/70 font-bold text-foreground">
                <td colSpan={3} className="sticky left-0 z-10 border-r bg-muted/90 px-3 py-2 text-right">
                  Total Attendance ({employeeRows.length} Personnel)
                </td>
                <td colSpan={days.length} className="border-r px-3 py-2 text-center text-[11px] font-normal text-muted-foreground">
                  {formatMonthLabel(yearMonth)} · Grand Duty Summary
                </td>
                <td className="border-r px-2 py-2 text-center tabular-nums">{grandTotals.normal}</td>
                <td className="border-r px-2 py-2 text-center tabular-nums text-info">{grandTotals.extra}</td>
                <td className="border-r px-2 py-2 text-center tabular-nums text-primary">{grandTotals.nhDays}</td>
                <td className="border-r px-2 py-2 text-center tabular-nums text-muted-foreground">{grandTotals.otHours}</td>
                <td className="px-2 py-2 text-center tabular-nums">{grandTotals.total}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
