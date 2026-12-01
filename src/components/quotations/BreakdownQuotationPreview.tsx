import type { QuotationBreakdownRow, QuotationBreakdownRowStyle, QuotationRecord } from "@/lib/acs-types";
import { escapeHtml, formatQuotationDateLabel } from "@/components/quotations/MonthlyQuotationPreview";

export interface BreakdownQuotationDraft {
  id?: string;
  quotationType: "SECURITY_GUARD" | "PER_DAY";
  quotationNo: string;
  quotationDate: string;
  dateLabel: string;
  titleLine1: string;
  titleLine2: string;
  servicesHeadline: string;
  toName: string;
  siteId?: string | null;
  siteName: string;
  address: string;
  contactPerson: string;
  mobile: string;
  email: string;
  workType: string;
  dutyBasis: string;
  baseDuty: string;
  salutation: string;
  introText: string;
  roleColumns: string[];
  breakdownRows: QuotationBreakdownRow[];
  gstNote: string;
  quotedDailyRateNote: string;
  monthlyBillingHeading: string;
  monthlyBillingNote: string;
  includedNote: string;
  terms: string[];
  closingText: string;
  signatoryOrg: string;
  signatoryLine: string;
  status: "DRAFT" | "SENT" | "ACCEPTED" | "REJECTED";
  notes: string;
}

export function quotationRecordToBreakdownDraft(
  q: QuotationRecord,
  fallbackType: "SECURITY_GUARD" | "PER_DAY"
): BreakdownQuotationDraft {
  return {
    id: q.id,
    quotationType:
      q.quotationType === "PER_DAY" || q.quotationType === "SECURITY_GUARD"
        ? q.quotationType
        : fallbackType,
    quotationNo: q.quotationNo,
    quotationDate: q.quotationDate || new Date().toISOString().slice(0, 10),
    dateLabel: q.dateLabel || formatQuotationDateLabel(q.quotationDate || new Date().toISOString().slice(0, 10)),
    titleLine1: q.titleLine1 || "MANPOWER SUPPLY QUOTATION",
    titleLine2: q.titleLine2 || "QUOTATION",
    servicesHeadline:
      q.servicesHeadline ||
      (fallbackType === "SECURITY_GUARD"
        ? "SECURITY GUARD | MANPOWER DEPLOYMENT"
        : "HOUSEKEEPING | HOUSEKEEPING SUPERVISOR"),
    toName: q.toName || "",
    siteId: q.siteId ?? null,
    siteName: q.siteName || "",
    address: q.address || "",
    contactPerson: q.contactPerson || "",
    mobile: q.mobile || "",
    email: q.email || "",
    workType: q.workType || (fallbackType === "SECURITY_GUARD" ? "Security Guard" : ""),
    dutyBasis:
      q.dutyBasis ||
      (fallbackType === "SECURITY_GUARD" ? "08 hours/day | 26 days/month" : "Per day / per head"),
    baseDuty: q.baseDuty || (fallbackType === "PER_DAY" ? "12 Hrs / 26 Days" : ""),
    salutation: q.salutation || (fallbackType === "SECURITY_GUARD" ? "Dear Sir / Madam," : "Dear Sir/Madam,"),
    introText: q.introText || "",
    roleColumns:
      q.roleColumns && q.roleColumns.length > 0
        ? q.roleColumns
        : fallbackType === "PER_DAY"
          ? ["HOUSEKEEPING", "HOUSEKEEPING\nSUPERVISOR"]
          : [],
    breakdownRows: q.breakdownRows && q.breakdownRows.length > 0 ? q.breakdownRows : [],
    gstNote: q.gstNote || "Extra as applicable, as per Government rules.",
    quotedDailyRateNote: q.quotedDailyRateNote || "",
    monthlyBillingHeading: q.monthlyBillingHeading || "MONTHLY BILLING (26 DAYS):",
    monthlyBillingNote: q.monthlyBillingNote || "",
    includedNote:
      q.includedNote ||
      (fallbackType === "SECURITY_GUARD"
        ? "The wage, statutory contribution and administration components itemised in the above cost breakdown; security compliance and service support as applicable."
        : "Statutory compliance and manpower service support as applicable."),
    terms: q.terms && q.terms.length > 0 ? q.terms : [],
    closingText: q.closingText || "We look forward to your confirmation.",
    signatoryOrg: q.signatoryOrg || "For ADVANCE CORPORATE SECURITY",
    signatoryLine: q.signatoryLine || "Jai Gopal Roy | Proprietor / Authorized Signatory",
    status: q.status || "DRAFT",
    notes: q.notes || "",
  };
}

function rowStyleMeta(rowStyle?: QuotationBreakdownRowStyle) {
  switch (rowStyle) {
    case "SUBTOTAL":
      return { bg: "#F5F8FB", isSummary: true, topBorder: true };
    case "HIGHLIGHT":
      return { bg: "#EAF2F8", isSummary: true, topBorder: true };
    case "GRAND_TOTAL":
      return { bg: "#DDE9F2", isSummary: true, topBorder: true };
    default:
      return { bg: "#FFFFFF", isSummary: false, topBorder: false };
  }
}

export function BreakdownQuotationPreview({
  draft,
  logoSrc = "/images/acs-quotation-header-logo.png",
  className = "",
}: {
  draft: BreakdownQuotationDraft;
  logoSrc?: string;
  className?: string;
}) {
  const isSecurityGuard = draft.quotationType === "SECURITY_GUARD";
  const cols =
    draft.roleColumns && draft.roleColumns.length > 0
      ? draft.roleColumns
      : ["HOUSEKEEPING", "HOUSEKEEPING\nSUPERVISOR"];

  const metaRows = isSecurityGuard
    ? [
        [
          { label: "QUOTATION NO.", value: draft.quotationNo || "—", bg: "#EAF2F8" },
          { label: "DATE", value: draft.dateLabel || "—", bg: "#EAF2F8" },
        ],
        [
          { label: "TO", value: draft.toName || "—", bg: "#F5F8FB" },
          { label: "EMAIL", value: draft.email || draft.mobile || draft.siteName || "—", bg: "#F5F8FB" },
        ],
        [
          { label: "WORK TYPE", value: draft.workType || "Security Guard", bg: "#EAF2F8" },
          { label: "DUTY BASIS", value: draft.dutyBasis || "08 hours/day | 26 days/month", bg: "#EAF2F8" },
        ],
      ]
    : [
        [
          { label: "QUOTATION NO.", value: draft.quotationNo || "—", bg: "#EAF2F8" },
          { label: "DATE", value: draft.dateLabel || "—", bg: "#EAF2F8" },
        ],
        [
          { label: "TO", value: draft.toName || "—", bg: "#F5F8FB" },
          { label: "SITE", value: draft.siteName || draft.address || "—", bg: "#F5F8FB" },
        ],
        [
          { label: "KIND ATTN.", value: draft.contactPerson || "—", bg: "#EAF2F8" },
          { label: "MOBILE", value: draft.mobile || "—", bg: "#EAF2F8" },
        ],
        [
          { label: "DUTY BASIS", value: draft.dutyBasis || "Per day / per head", bg: "#F5F8FB" },
          { label: "BASE DUTY", value: draft.baseDuty || "12 Hrs / 26 Days", bg: "#F5F8FB" },
        ],
      ];

  return (
    <div
      className={`mx-auto w-full max-w-[794px] rounded border border-[#C4D3E0] bg-white text-[#263A50] shadow-sm ${className}`}
      style={{ fontFamily: "Arial, Helvetica, sans-serif", padding: "18px 34px 20px" }}
    >
      {/* Header Banner (word/header1.xml exact replica) */}
      <div
        className="grid items-center pb-2"
        style={{ gridTemplateColumns: "28% 72%", borderBottom: "2px solid #D92E50" }}
      >
        <div className="flex items-center justify-center">
          <img src={logoSrc} alt="ACS Logo" className="h-[68px] w-auto object-contain" />
        </div>
        <div className="text-center">
          <div
            className="text-[19px] font-bold tracking-[0.02em]"
            style={{ color: "#1F497D", fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            ADVANCE CORPORATE SECURITY
          </div>
          <div
            className="mt-0.5 text-[9px] font-bold tracking-[0.04em]"
            style={{ color: "#65758A", fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            SECURITY &nbsp;|&nbsp; FACILITY MANAGEMENT &nbsp;|&nbsp; MANPOWER OUTSOURCING
          </div>
          <div
            className="mt-0.5 text-[10px] font-bold"
            style={{ color: "#D92E50", fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            PSARA Licensed &nbsp;|&nbsp; ISO 9001:2015 Certified
          </div>
          <div
            className="text-[9.5px]"
            style={{ color: "#1F497D", fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            +91 98312 50270 &nbsp;|&nbsp; +91 93399 88999 &nbsp;|&nbsp; www.advancecorporatesecurity.com
          </div>
        </div>
      </div>

      {/* Title Banner */}
      <div className="pt-2.5 pb-1 text-center" style={{ borderBottom: "1.5px solid #D92E50" }}>
        <div
          className="text-[19px] font-bold leading-tight"
          style={{ color: "#1F497D", fontFamily: "Georgia, 'Times New Roman', serif" }}
        >
          {draft.titleLine1 || "MANPOWER SUPPLY QUOTATION"}
        </div>
        <div
          className="text-[19px] font-bold leading-tight"
          style={{ color: "#1F497D", fontFamily: "Georgia, 'Times New Roman', serif" }}
        >
          {draft.titleLine2 || "QUOTATION"}
        </div>
        <div className="mt-1 pb-1 text-[13px] font-bold tracking-wide" style={{ color: "#D92E50" }}>
          {draft.servicesHeadline}
        </div>
      </div>

      {/* Client / Meta Table */}
      <table
        className="mt-3 w-full border-collapse text-[11px]"
        style={{ border: "1px solid #C4D3E0" }}
      >
        <tbody>
          {metaRows.map((pair, idx) => (
            <tr key={idx}>
              {pair.map((cell) => (
                <td
                  key={cell.label}
                  className="w-1/2 px-2.5 py-1.5 align-middle"
                  style={{
                    backgroundColor: cell.bg,
                    border: "1px solid #C4D3E0",
                  }}
                >
                  <span className="font-bold" style={{ color: "#1F497D" }}>
                    {cell.label}
                  </span>{" "}
                  <span style={{ color: "#263A50" }}>{cell.value}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {/* Salutation & Intro */}
      <div className="mt-3.5">
        <div className="text-[13px] font-bold" style={{ color: "#1F497D" }}>
          {draft.salutation || "Dear Sir / Madam,"}
        </div>
        <p className="mt-1 text-[11px] leading-[1.45]" style={{ color: "#263A50" }}>
          {draft.introText}
        </p>
      </div>

      {/* Cost Breakdown */}
      <div className="mt-3 mb-2 text-[13.5px] font-bold" style={{ color: "#2F6F98" }}>
        COMMERCIAL RATE / COST BREAKDOWN
      </div>

      {isSecurityGuard ? (
        <table
          className="w-full border-collapse text-[11px]"
          style={{ border: "1px solid #C4D3E0" }}
        >
          <thead>
            <tr style={{ backgroundColor: "#1F497D", color: "#FFFFFF" }}>
              <th className="w-[52%] px-2.5 py-2 text-left font-bold" style={{ border: "1px solid #C4D3E0" }}>
                PARTICULARS
              </th>
              <th className="w-[24%] px-2.5 py-2 text-center font-bold" style={{ border: "1px solid #C4D3E0" }}>
                RATE / SLAB
              </th>
              <th className="w-[24%] px-2.5 py-2 text-center font-bold" style={{ border: "1px solid #C4D3E0" }}>
                AMOUNT (INR)
              </th>
            </tr>
          </thead>
          <tbody>
            {draft.breakdownRows.map((row, idx) => {
              const st = rowStyleMeta(row.rowStyle);
              const color = st.isSummary ? "#1F497D" : "#263A50";
              return (
                <tr key={idx} style={{ backgroundColor: st.bg }}>
                  <td
                    className={`px-2.5 py-1.5 ${st.isSummary ? "font-bold" : ""}`}
                    style={{
                      color,
                      border: "1px solid #C4D3E0",
                      borderTop: st.topBorder ? "1.5px solid #1F497D" : "1px solid #C4D3E0",
                    }}
                  >
                    {row.particulars || "—"}
                  </td>
                  <td
                    className={`px-2.5 py-1.5 text-center ${st.isSummary ? "font-bold" : ""}`}
                    style={{
                      color,
                      border: "1px solid #C4D3E0",
                      borderTop: st.topBorder ? "1.5px solid #1F497D" : "1px solid #C4D3E0",
                    }}
                  >
                    {row.rateOrSlab || "-"}
                  </td>
                  <td
                    className="px-2.5 py-1.5 text-right font-bold"
                    style={{
                      color,
                      border: "1px solid #C4D3E0",
                      borderTop: st.topBorder ? "1.5px solid #1F497D" : "1px solid #C4D3E0",
                    }}
                  >
                    {row.amountText || "0.00"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <table
          className="w-full border-collapse text-[11px]"
          style={{ border: "1px solid #C4D3E0" }}
        >
          <thead>
            <tr style={{ backgroundColor: "#1F497D", color: "#FFFFFF" }}>
              <th
                className="px-2.5 py-2 text-left font-bold"
                style={{ width: cols.length <= 2 ? "52%" : "40%", border: "1px solid #C4D3E0" }}
              >
                PARTICULARS
              </th>
              {cols.map((col, idx) => (
                <th
                  key={idx}
                  className="px-2 py-2 text-center font-bold whitespace-pre-line"
                  style={{ border: "1px solid #C4D3E0" }}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {draft.breakdownRows.map((row, idx) => {
              const st = rowStyleMeta(row.rowStyle);
              const showTopBorder = st.topBorder && row.particulars.trim().toLowerCase() !== "total";
              return (
                <tr key={idx} style={{ backgroundColor: st.bg }}>
                  <td
                    className={`px-2.5 py-1.5 ${st.isSummary ? "font-bold" : ""}`}
                    style={{
                      color: st.isSummary ? "#1F497D" : "#263A50",
                      border: "1px solid #C4D3E0",
                      borderTop: showTopBorder ? "1.5px solid #1F497D" : "1px solid #C4D3E0",
                    }}
                  >
                    {row.particulars || "—"}
                  </td>
                  {cols.map((_, cIdx) => (
                    <td
                      key={cIdx}
                      className={`px-2 py-1.5 text-center ${st.isSummary ? "font-bold" : ""}`}
                      style={{
                        color: st.isSummary ? "#D92E50" : "#263A50",
                        border: "1px solid #C4D3E0",
                        borderTop: showTopBorder ? "1.5px solid #1F497D" : "1px solid #C4D3E0",
                      }}
                    >
                      {row.values?.[cIdx] ?? "-"}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {/* Notes */}
      <div className="mt-2.5 space-y-1 text-[10.5px]" style={{ color: "#263A50" }}>
        <div>
          <span className="font-bold">GST:</span> {draft.gstNote}
        </div>
        {!isSecurityGuard && draft.quotedDailyRateNote ? (
          <div>
            <span className="font-bold">QUOTED DAILY RATE:</span> {draft.quotedDailyRateNote}
          </div>
        ) : null}
        {!isSecurityGuard && draft.monthlyBillingNote ? (
          <div>
            <div className="font-bold">{draft.monthlyBillingHeading || "MONTHLY BILLING (26 DAYS):"}</div>
            <div>{draft.monthlyBillingNote}</div>
          </div>
        ) : null}
        <div>
          <span className="font-bold">Included in the rate:</span> {draft.includedNote}
        </div>
      </div>

      {/* Basic Terms */}
      <div className="mt-3">
        <div className="mb-1.5 text-[13.5px] font-bold" style={{ color: "#2F6F98" }}>
          BASIC TERMS
        </div>
        <ul className="space-y-1 pl-3 text-[10.5px]" style={{ color: "#263A50" }}>
          {draft.terms
            .map((t) => t.trim())
            .filter(Boolean)
            .map((term, i) => (
              <li key={i} className="leading-[1.4]">
                • {term.replace(/^•\s*/, "")}
              </li>
            ))}
        </ul>
        <div className="mt-1.5 text-[11px]" style={{ color: "#263A50" }}>
          {draft.closingText || "We look forward to your confirmation."}
        </div>
      </div>

      {/* Signatory */}
      <div className="mt-9 text-right">
        <div className="text-[12px] font-bold" style={{ color: "#1F497D" }}>
          {draft.signatoryOrg || "For ADVANCE CORPORATE SECURITY"}
        </div>
        <div className="mt-0.5 text-[11px]" style={{ color: "#263A50" }}>
          {draft.signatoryLine || "Jai Gopal Roy | Proprietor / Authorized Signatory"}
        </div>
      </div>

      {/* Footer (word/footer1.xml exact replica) */}
      <div className="mt-5 border-t border-[#E5ECF2] pt-2 text-center text-[10px]" style={{ color: "#6B8198" }}>
        <div>Head Office: 29/23/A, Ghosh Para Road, Barrackpore, Kolkata - 700120</div>
        <div>www.advancecorporatesecurity.com | advancecorporatesecurityj@gmail.com</div>
      </div>
    </div>
  );
}

/**
 * Opens a clean A4 print window (Save as PDF) reproducing the exact Word template header/footer,
 * colors, breakdown grid, and signatory block.
 */
export function printBreakdownQuotationPdf(draft: BreakdownQuotationDraft): boolean {
  if (typeof window === "undefined") return false;
  const popup = window.open("", "_blank", "width=900,height=1100");
  if (!popup) return false;

  const isSecurityGuard = draft.quotationType === "SECURITY_GUARD";
  const cols =
    draft.roleColumns && draft.roleColumns.length > 0
      ? draft.roleColumns
      : ["HOUSEKEEPING", "HOUSEKEEPING\nSUPERVISOR"];
  const logoAbsUrl = `${window.location.origin}/images/acs-quotation-header-logo.png`;

  const metaRowsHtml = isSecurityGuard
    ? `
      <tr>
        <td style="background:#EAF2F8;"><b>QUOTATION NO.</b> ${escapeHtml(draft.quotationNo || "—")}</td>
        <td style="background:#EAF2F8;"><b>DATE</b> ${escapeHtml(draft.dateLabel || "—")}</td>
      </tr>
      <tr>
        <td style="background:#F5F8FB;"><b>TO</b> ${escapeHtml(draft.toName || "—")}</td>
        <td style="background:#F5F8FB;"><b>EMAIL</b> ${escapeHtml(draft.email || draft.mobile || draft.siteName || "—")}</td>
      </tr>
      <tr>
        <td style="background:#EAF2F8;"><b>WORK TYPE</b> ${escapeHtml(draft.workType || "Security Guard")}</td>
        <td style="background:#EAF2F8;"><b>DUTY BASIS</b> ${escapeHtml(draft.dutyBasis || "08 hours/day | 26 days/month")}</td>
      </tr>
    `
    : `
      <tr>
        <td style="background:#EAF2F8;"><b>QUOTATION NO.</b> ${escapeHtml(draft.quotationNo || "—")}</td>
        <td style="background:#EAF2F8;"><b>DATE</b> ${escapeHtml(draft.dateLabel || "—")}</td>
      </tr>
      <tr>
        <td style="background:#F5F8FB;"><b>TO</b> ${escapeHtml(draft.toName || "—")}</td>
        <td style="background:#F5F8FB;"><b>SITE</b> ${escapeHtml(draft.siteName || draft.address || "—")}</td>
      </tr>
      <tr>
        <td style="background:#EAF2F8;"><b>KIND ATTN.</b> ${escapeHtml(draft.contactPerson || "—")}</td>
        <td style="background:#EAF2F8;"><b>MOBILE</b> ${escapeHtml(draft.mobile || "—")}</td>
      </tr>
      <tr>
        <td style="background:#F5F8FB;"><b>DUTY BASIS</b> ${escapeHtml(draft.dutyBasis || "Per day / per head")}</td>
        <td style="background:#F5F8FB;"><b>BASE DUTY</b> ${escapeHtml(draft.baseDuty || "12 Hrs / 26 Days")}</td>
      </tr>
    `;

  const breakdownHeadHtml = isSecurityGuard
    ? `<tr>
        <th style="width:52%;text-align:left;">PARTICULARS</th>
        <th style="width:24%;text-align:center;">RATE / SLAB</th>
        <th style="width:24%;text-align:center;">AMOUNT (INR)</th>
      </tr>`
    : `<tr>
        <th style="width:${cols.length <= 2 ? 52 : 40}%;text-align:left;">PARTICULARS</th>
        ${cols.map((c) => `<th style="text-align:center;">${escapeHtml(c).replace(/\n/g, "<br/>")}</th>`).join("")}
      </tr>`;

  const breakdownBodyHtml = draft.breakdownRows
    .map((row) => {
      const st = rowStyleMeta(row.rowStyle);
      const showTopBorder =
        st.topBorder && (isSecurityGuard || row.particulars.trim().toLowerCase() !== "total");
      const topCss = showTopBorder ? "border-top:1.5px solid #1F497D;" : "";
      if (isSecurityGuard) {
        const clr = st.isSummary ? "#1F497D" : "#263A50";
        return `<tr style="background:${st.bg};">
          <td style="color:${clr};font-weight:${st.isSummary ? 700 : 400};${topCss}">${escapeHtml(row.particulars || "—")}</td>
          <td style="color:${clr};text-align:center;font-weight:${st.isSummary ? 700 : 400};${topCss}">${escapeHtml(row.rateOrSlab || "-")}</td>
          <td style="color:${clr};text-align:right;font-weight:700;${topCss}">${escapeHtml(row.amountText || "0.00")}</td>
        </tr>`;
      }
      const partClr = st.isSummary ? "#1F497D" : "#263A50";
      const valClr = st.isSummary ? "#D92E50" : "#263A50";
      return `<tr style="background:${st.bg};">
        <td style="color:${partClr};font-weight:${st.isSummary ? 700 : 400};${topCss}">${escapeHtml(row.particulars || "—")}</td>
        ${cols
          .map(
            (_, idx) =>
              `<td style="color:${valClr};text-align:center;font-weight:${st.isSummary ? 700 : 400};${topCss}">${escapeHtml(row.values?.[idx] ?? "-")}</td>`
          )
          .join("")}
      </tr>`;
    })
    .join("");

  const extraNotesHtml = isSecurityGuard
    ? ""
    : `${
        draft.quotedDailyRateNote
          ? `<div><b>QUOTED DAILY RATE:</b> ${escapeHtml(draft.quotedDailyRateNote)}</div>`
          : ""
      }${
        draft.monthlyBillingNote
          ? `<div><b>${escapeHtml(draft.monthlyBillingHeading || "MONTHLY BILLING (26 DAYS):")}</b><br/>${escapeHtml(draft.monthlyBillingNote)}</div>`
          : ""
      }`;

  const termsHtml = draft.terms
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => `<li>• ${escapeHtml(t.replace(/^•\s*/, ""))}</li>`)
    .join("");

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(draft.quotationNo || "ACS-Quotation")}</title>
  <style>
    @page { size: A4; margin: 10mm 14mm 12mm 14mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #263A50; background: #fff; font-size: 11px; }
    .hdr { display: grid; grid-template-columns: 28% 72%; align-items: center; padding-bottom: 6px; border-bottom: 2px solid #D92E50; }
    .hdr img { height: 64px; display: block; margin: 0 auto; }
    .hdr-right { text-align: center; font-family: Georgia, 'Times New Roman', serif; }
    .title { text-align: center; padding: 8px 0 4px; border-bottom: 1.5px solid #D92E50; }
    .t-blue { font-family: Georgia, 'Times New Roman', serif; font-size: 18px; font-weight: 700; color: #1F497D; line-height: 1.18; }
    .t-red { color: #D92E50; font-size: 13px; font-weight: 700; margin-top: 3px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    td, th { border: 1px solid #C4D3E0; padding: 5px 8px; vertical-align: middle; font-size: 10.5px; }
    td b { color: #1F497D; }
    th { background: #1F497D; color: #fff; font-weight: 700; padding: 6px 8px; }
    .sec { color: #2F6F98; font-size: 13px; font-weight: 700; margin: 10px 0 5px; }
    .notes div { margin-top: 3px; line-height: 1.4; }
    ul { list-style: none; padding: 0 0 0 8px; margin: 0; }
    li { margin-bottom: 2px; line-height: 1.38; font-size: 10.5px; }
    .sig { margin-top: 34px; text-align: right; }
    .ftr { margin-top: 22px; padding-top: 6px; border-top: 1px solid #E5ECF2; text-align: center; color: #6B8198; font-size: 9.5px; }
  </style>
</head>
<body>
  <div class="hdr">
    <div><img src="${logoAbsUrl}" alt="ACS Logo" /></div>
    <div class="hdr-right">
      <div style="font-size:18px;font-weight:700;color:#1F497D;">ADVANCE CORPORATE SECURITY</div>
      <div style="font-size:8.5px;font-weight:700;color:#65758A;">SECURITY &nbsp;|&nbsp; FACILITY MANAGEMENT &nbsp;|&nbsp; MANPOWER OUTSOURCING</div>
      <div style="font-size:9.5px;font-weight:700;color:#D92E50;">PSARA Licensed &nbsp;|&nbsp; ISO 9001:2015 Certified</div>
      <div style="font-size:9px;color:#1F497D;">+91 98312 50270 &nbsp;|&nbsp; +91 93399 88999 &nbsp;|&nbsp; www.advancecorporatesecurity.com</div>
    </div>
  </div>
  <div class="title">
    <div class="t-blue">${escapeHtml(draft.titleLine1 || "MANPOWER SUPPLY QUOTATION")}</div>
    <div class="t-blue">${escapeHtml(draft.titleLine2 || "QUOTATION")}</div>
    <div class="t-red">${escapeHtml(draft.servicesHeadline)}</div>
  </div>
  <table><tbody>${metaRowsHtml}</tbody></table>
  <div style="margin-top:12px;">
    <div style="color:#1F497D;font-size:12.5px;font-weight:700;">${escapeHtml(draft.salutation || "Dear Sir / Madam,")}</div>
    <p style="margin:4px 0 0;line-height:1.42;">${escapeHtml(draft.introText)}</p>
  </div>
  <div class="sec">COMMERCIAL RATE / COST BREAKDOWN</div>
  <table>
    <thead>${breakdownHeadHtml}</thead>
    <tbody>${breakdownBodyHtml}</tbody>
  </table>
  <div class="notes" style="margin-top:8px;">
    <div><b>GST:</b> ${escapeHtml(draft.gstNote)}</div>
    ${extraNotesHtml}
    <div><b>Included in the rate:</b> ${escapeHtml(draft.includedNote)}</div>
  </div>
  <div class="sec">BASIC TERMS</div>
  <ul>${termsHtml}</ul>
  <div style="margin-top:6px;">${escapeHtml(draft.closingText || "We look forward to your confirmation.")}</div>
  <div class="sig">
    <div style="color:#1F497D;font-weight:700;font-size:12px;">${escapeHtml(draft.signatoryOrg || "For ADVANCE CORPORATE SECURITY")}</div>
    <div style="margin-top:2px;">${escapeHtml(draft.signatoryLine || "Jai Gopal Roy | Proprietor / Authorized Signatory")}</div>
  </div>
  <div class="ftr">
    <div>Head Office: 29/23/A, Ghosh Para Road, Barrackpore, Kolkata - 700120</div>
    <div>www.advancecorporatesecurity.com | advancecorporatesecurityj@gmail.com</div>
  </div>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`;

  popup.document.open();
  popup.document.write(html);
  popup.document.close();
  return true;
}
