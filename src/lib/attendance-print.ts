import type { SiteMusterApproval } from "./acs-types";

export interface MusterPrintRow {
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
}

export interface MusterPrintOptions {
  siteName?: string;
  yearMonth?: string;
  monthLabel?: string;
  days: number[];
  blank: boolean;
  universalBlank?: boolean;
  blankRowCount?: number;
  musterApproval?: SiteMusterApproval | null;
  rows: MusterPrintRow[];
  grandTotals: {
    normal: number;
    extra: number;
    nhDays: number;
    otHours: number;
    total: number;
  };
}

export function escapeMusterPrintHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Opens an A4 clean print / Save-as-PDF window for Monthly Muster Roll sheets.
 * Supports site-filled sheets, site blank sheets, and the universal Blank Printable
 * Format (no site name, no employee names, bottom Signature & Authorized Signatory).
 */
export function openMusterPrintWindow(options: MusterPrintOptions): boolean {
  if (typeof window === "undefined") return false;
  const popup = window.open("", "_blank", "width=1200,height=850");
  if (!popup) return false;

  const {
    siteName = "",
    yearMonth = "",
    monthLabel = "",
    days,
    blank,
    universalBlank = false,
    blankRowCount = 24,
    musterApproval,
    rows,
    grandTotals,
  } = options;

  const dayHeadersHtml = days.map((d) => `<th class="day-col">${d}</th>`).join("");
  const isBlankMode = blank || universalBlank;

  const bodyRowsHtml = isBlankMode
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
              return `<td class="day-cell ${cls}">${escapeMusterPrintHtml(code || "")}</td>`;
            })
            .join("");
          return `<tr>
            <td class="sl-col">${r.sl}</td>
            <td class="rank-col">${escapeMusterPrintHtml(r.designation)}</td>
            <td class="name-col"><b>${escapeMusterPrintHtml(r.employeeName)}</b>${r.employeeId ? `<div class="emp-id">${escapeMusterPrintHtml(r.employeeId)}</div>` : ""}</td>
            ${dayCells}
            <td class="sum-col">${r.normalDuty}</td>
            <td class="sum-col">${r.extraDuty}</td>
            <td class="sum-col">${r.nhDays}</td>
            <td class="sum-col">${r.otHours}</td>
            <td class="sum-col"><b>${r.totalDuty}</b></td>
          </tr>`;
        })
        .join("");

  const footerRowHtml = universalBlank
    ? `<tr class="tfoot-row">
        <td colspan="3" style="text-align:right;font-weight:700;">Total Attendance</td>
        <td colspan="${days.length}" style="text-align:center;color:#64748b;">Blank Printable Monthly Attendance Sheet (${days.length} Days)</td>
        <td class="sum-col">&nbsp;</td>
        <td class="sum-col">&nbsp;</td>
        <td class="sum-col">&nbsp;</td>
        <td class="sum-col">&nbsp;</td>
        <td class="sum-col">&nbsp;</td>
      </tr>`
    : blank
      ? `<tr class="tfoot-row">
          <td colspan="3" style="text-align:right;font-weight:700;">Total Attendance</td>
          <td colspan="${days.length}" style="text-align:center;color:#64748b;">${escapeMusterPrintHtml(monthLabel)} (${days.length} Days Blank Format)</td>
          <td class="sum-col">&nbsp;</td>
          <td class="sum-col">&nbsp;</td>
          <td class="sum-col">&nbsp;</td>
          <td class="sum-col">&nbsp;</td>
          <td class="sum-col">&nbsp;</td>
        </tr>`
      : `<tr class="tfoot-row">
          <td colspan="3" style="text-align:right;font-weight:700;">Total Attendance (${rows.length} Personnel)</td>
          <td colspan="${days.length}" style="text-align:center;color:#475569;">${escapeMusterPrintHtml(monthLabel)} · Grand Duty Summary</td>
          <td class="sum-col"><b>${grandTotals.normal}</b></td>
          <td class="sum-col"><b>${grandTotals.extra}</b></td>
          <td class="sum-col"><b>${grandTotals.nhDays}</b></td>
          <td class="sum-col"><b>${grandTotals.otHours}</b></td>
          <td class="sum-col"><b>${grandTotals.total}</b></td>
        </tr>`;

  const docTitle = universalBlank
    ? "Advance Corporate Security — Monthly Master Roll Sheet (Blank Printable Format)"
    : `${escapeMusterPrintHtml(siteName)} — ${escapeMusterPrintHtml(monthLabel)} (${blank ? "Blank Format" : "Muster Register"})`;

  const headerSubRow = universalBlank
    ? `<div class="hdr-sub-blank">Site / Unit: ______________________________ &nbsp;&nbsp; Month / Year: ____________________</div>`
    : `<div class="hdr-site">SITE: ${escapeMusterPrintHtml(siteName)} &nbsp;|&nbsp; MONTH: ${escapeMusterPrintHtml(monthLabel)} (${escapeMusterPrintHtml(yearMonth)})</div>`;

  const leftSigLabel = universalBlank ? "Signature" : "Site Supervisor / Field Officer Signature";
  const rightSigLabel = universalBlank ? "Authorized Signatory" : "Client Authorized Signatory &amp; Stamp";

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${docTitle}</title>
  <style>
    @page { size: auto; margin: 6mm 7mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #0f172a; background: #fff; font-size: 9px; }
    .hdr { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #1F497D; padding-bottom: 5px; margin-bottom: 7px; }
    .hdr-title { font-size: ${universalBlank ? "12px" : "10px"}; font-weight: 700; color: #1F497D; letter-spacing: 0.04em; text-transform: uppercase; }
    .hdr-site { font-size: 13px; font-weight: 700; color: #0f172a; margin-top: 2px; }
    .hdr-sub-blank { font-size: 9.5px; color: #334155; margin-top: 4px; font-weight: 600; }
    .hdr-sub { font-size: 8.5px; color: #475569; margin-top: 3px; }
    .hdr-right { text-align: right; font-size: 9px; color: #334155; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    th, td { border: 1px solid #94a3b8; padding: 2.5px 1.5px; text-align: center; vertical-align: middle; overflow: hidden; word-wrap: break-word; }
    th { background: #eef2f7; font-weight: 700; color: #0f172a; font-size: 8px; }
    .sl-col { width: 22px; }
    .rank-col { width: 64px; text-align: left; padding-left: 3px; font-size: 8px; }
    .name-col { width: 108px; text-align: left; padding-left: 3px; font-size: 8px; }
    .emp-id { font-size: 7px; color: #64748b; font-family: monospace; }
    .day-col, .day-cell { font-size: 7.5px; padding: 2px 0.5px; }
    .day-cell { height: ${isBlankMode ? "19px" : "18px"}; }
    .sum-col { width: 32px; font-size: 8px; }
    .c-p { background: #ecfdf5; color: #047857; font-weight: 700; }
    .c-pp { background: #eff6ff; color: #1d4ed8; font-weight: 700; }
    .c-nh { background: #eef2ff; color: #4338ca; font-weight: 700; }
    .c-a { background: #fef2f2; color: #b91c1c; font-weight: 700; }
    .c-hl { background: #fffbeb; color: #b45309; font-weight: 700; }
    .tfoot-row td { background: #f1f5f9; font-size: 8.5px; padding: 4px 2px; }
    .ftr { margin-top: 14px; display: flex; justify-content: space-between; align-items: flex-end; font-size: 8.5px; color: #475569; }
    .sig-line { min-width: 170px; border-top: 1px solid #64748b; padding-top: 3px; text-align: center; margin-top: 22px; font-weight: 600; color: #0f172a; }
  </style>
</head>
<body>
  <div class="hdr">
    <div>
      <div class="hdr-title">Advance Corporate Security — Monthly Master Roll Sheet${isBlankMode ? " (Blank Printable Format)" : ""}</div>
      ${headerSubRow}
      <div class="hdr-sub">Codes: P = Normal (1) · P/P = Double Duty (1+1) · NH = National Holiday (1) · H = Half Day (0.5) · A = Absent · L = Leave · WO = Off</div>
    </div>
    <div class="hdr-right">
      <div>Days in ${universalBlank ? "Sheet" : "Month"}: <b>${days.length}</b></div>
      ${
        !isBlankMode && musterApproval?.verifiedByName
          ? `<div>Verified: ${escapeMusterPrintHtml(musterApproval.verifiedByName)} (${escapeMusterPrintHtml(musterApproval.verificationStatus)})</div>`
          : `<div>Rows: ${isBlankMode ? `${blankRowCount} Blank` : rows.length}</div>`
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
    <div class="sig-line">${leftSigLabel}</div>
    <div class="sig-line">${rightSigLabel}</div>
  </div>

  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`;

  popup.document.open();
  popup.document.write(html);
  popup.document.close();
  return true;
}
