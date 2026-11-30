import type { QuotationRateRow, QuotationRecord } from "@/lib/acs-types";

export interface MonthlyQuotationDraft {
  id?: string;
  quotationType: "MONTHLY" | "PER_PARTY";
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
  mobile: string;
  email: string;
  workType: string;
  dutyBasis: string;
  salutation: string;
  introText: string;
  rateItems: QuotationRateRow[];
  gstNote: string;
  includedNote: string;
  terms: string[];
  closingText: string;
  signatoryOrg: string;
  signatoryLine: string;
  status: "DRAFT" | "SENT" | "ACCEPTED" | "REJECTED";
  notes: string;
}

export function formatQuotationDateLabel(isoDate: string): string {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return isoDate;
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const monthName = months[Number(m[2]) - 1] ?? "January";
  return `${Number(m[3])} ${monthName} ${Number(m[1])}`;
}

export function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Prints the exact A4 Word-replica Quotation layout in a clean print window
 * so "Save as PDF" matches the exported .docx 1-to-1.
 */
export function printMonthlyQuotationPdf(q: MonthlyQuotationDraft | QuotationRecord): void {
  const win = window.open("", "_blank", "width=920,height=1040");
  if (!win) return;

  const logoSrc = `${window.location.origin}/images/acs-quotation-logo.png`;
  const rateRowsHtml = (q.rateItems.length > 0
    ? q.rateItems
    : [
        {
          serviceName: "Security Guard",
          dutyLine1: "12 hours/day",
          dutyLine2: "30 days/month",
          monthlyRateText: "₹14,200 per person/month",
        },
      ]
  )
    .map(
      (r) => `
      <tr>
        <td style="width:33%; font-size:10.5pt; color:#293B50;">${escapeHtml(r.serviceName)}</td>
        <td style="width:30%; font-size:9.5pt; color:#293B50; line-height:1.35;">
          ${escapeHtml(r.dutyLine1)}
          ${r.dutyLine2?.trim() ? `<br/>${escapeHtml(r.dutyLine2.trim())}` : ""}
        </td>
        <td style="width:37%; font-size:9.5pt; font-weight:700; color:#293B50;">${escapeHtml(r.monthlyRateText)}</td>
      </tr>`,
    )
    .join("");

  const termsHtml = (q.terms || [])
    .filter((t) => t.trim())
    .map(
      (t) => `<p class="term">• ${escapeHtml(t.trim().replace(/^•\s*/, ""))}</p>`,
    )
    .join("");

  win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(q.quotationNo || "ACS Monthly Quotation")}</title>
  <style>
    @page { size: A4; margin: 10mm 14mm 12mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      font-family: Arial, Helvetica, sans-serif;
      color: #293B50;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .page {
      width: 100%;
      max-width: 182mm;
      margin: 0 auto;
      min-height: 270mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .hdr-table { width: 100%; border-collapse: collapse; margin-bottom: 6px; }
    .hdr-logo { width: 25%; text-align: center; vertical-align: middle; padding: 0; }
    .hdr-logo img { width: 128px; height: auto; object-fit: contain; }
    .hdr-org { width: 75%; text-align: right; vertical-align: middle; padding: 0; font-family: "Times New Roman", Times, serif; }
    .org-title { font-size: 15pt; font-weight: 700; color: #1C4475; letter-spacing: 0.3px; margin: 0 0 2px; }
    .org-sub { font-size: 7.5pt; font-weight: 700; color: #5C6F82; margin: 0 0 2px; }
    .org-lic { font-size: 8pt; font-weight: 700; color: #C83B50; margin: 0 0 2px; }
    .org-contact { font-size: 7.5pt; color: #1C4475; margin: 0; }
    .rule-thick { border: 0; border-top: 2px solid #C83B50; margin: 6px 0 8px; }
    .rule-thin { border: 0; border-top: 1.5px solid #C83B50; margin: 6px 0 10px; }
    .title-1 { font-family: "Times New Roman", Times, serif; font-size: 16pt; font-weight: 700; color: #1C4475; text-align: center; margin: 0; }
    .title-2 { font-family: "Times New Roman", Times, serif; font-size: 15pt; font-weight: 700; color: #1C4475; text-align: center; margin: 2px 0; }
    .title-services { font-size: 14pt; font-weight: 700; color: #C83B50; text-align: center; margin: 2px 0 4px; }
    .info-table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    .info-table td { border: 1px solid #D4DEE8; padding: 5px 7px; font-size: 9pt; vertical-align: middle; }
    .info-row-a td { background: #EAF1F7; }
    .info-row-b td { background: #F4F7FA; }
    .info-lbl { font-weight: 700; color: #1C4475; margin-right: 6px; }
    .salutation { font-size: 11.5pt; font-weight: 700; color: #1C4475; margin: 10px 0 4px; }
    .intro { font-size: 10pt; color: #293B50; line-height: 1.4; margin: 0 0 10px; }
    .sec-hd { font-size: 12pt; font-weight: 700; color: #214F7F; margin: 6px 0 8px; }
    .rate-table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
    .rate-table th { background: #1C4475; color: #FFFFFF; font-size: 10pt; font-weight: 700; text-align: left; padding: 6px 8px; border: 1px solid #1C4475; border-left-color: #FFFFFF; border-right-color: #FFFFFF; }
    .rate-table th:first-child { border-left-color: #1C4475; }
    .rate-table th:last-child { border-right-color: #1C4475; }
    .rate-table td { border: 1px solid #D4DEE8; padding: 7px 8px; vertical-align: middle; }
    .note-line { font-size: 10pt; margin: 4px 0; color: #293B50; }
    .note-line strong { color: #1C4475; }
    .terms-hd { font-size: 11pt; font-weight: 700; color: #214F7F; margin: 10px 0 5px; }
    .term { font-size: 9.5pt; color: #293B50; margin: 2px 0; line-height: 1.38; padding-left: 2px; }
    .closing { font-size: 10pt; color: #293B50; margin: 8px 0 0; }
    .signatory { text-align: right; margin-top: 38px; }
    .sig-org { font-size: 12pt; font-weight: 700; color: #1C4475; margin: 0 0 3px; }
    .sig-name { font-size: 11pt; color: #293B50; margin: 0; }
    .footer { text-align: center; font-size: 8pt; color: #5C6F82; line-height: 1.4; margin-top: 16px; padding-top: 6px; }
  </style>
</head>
<body>
  <div class="page">
    <div>
      <table class="hdr-table">
        <tr>
          <td class="hdr-logo"><img src="${logoSrc}" alt="ACS Logo" /></td>
          <td class="hdr-org">
            <p class="org-title">ADVANCE CORPORATE SECURITY</p>
            <p class="org-sub">SECURITY &nbsp;|&nbsp; FACILITY MANAGEMENT &nbsp;|&nbsp; MANPOWER OUTSOURCING</p>
            <p class="org-lic">PSARA Licensed &nbsp;|&nbsp; ISO 9001:2015 Certified</p>
            <p class="org-contact">+91 98312 50270 &nbsp;|&nbsp; +91 93399 88999 &nbsp;|&nbsp; www.advancecorporatesecurity.com</p>
          </td>
        </tr>
      </table>
      <hr class="rule-thick" />
      <p class="title-1">${escapeHtml(q.titleLine1)}</p>
      <p class="title-2">${escapeHtml(q.titleLine2)}</p>
      <p class="title-services">${escapeHtml(q.servicesHeadline)}</p>
      <hr class="rule-thin" />

      <table class="info-table">
        <tr class="info-row-a">
          <td style="width:50%"><span class="info-lbl">QUOTATION NO.</span>${escapeHtml(q.quotationNo)}</td>
          <td style="width:50%"><span class="info-lbl">DATE</span>${escapeHtml(q.dateLabel)}</td>
        </tr>
        <tr class="info-row-b">
          <td><span class="info-lbl">TO</span>${escapeHtml(q.toName || "—")}</td>
          <td><span class="info-lbl">SITE</span>${escapeHtml(q.siteName || "—")}</td>
        </tr>
        <tr class="info-row-a">
          <td colspan="2"><span class="info-lbl">ADDRESS</span>${escapeHtml(q.address || "—")}</td>
        </tr>
        <tr class="info-row-b">
          <td><span class="info-lbl">MOBILE</span>${escapeHtml(q.mobile || "—")}</td>
          <td><span class="info-lbl">EMAIL</span>${escapeHtml(q.email || "—")}</td>
        </tr>
        <tr class="info-row-a">
          <td><span class="info-lbl">WORK TYPE</span>${escapeHtml(q.workType || "—")}</td>
          <td><span class="info-lbl">DUTY BASIS</span>${escapeHtml(q.dutyBasis || "—")}</td>
        </tr>
      </table>

      <p class="salutation">${escapeHtml(q.salutation)}</p>
      <p class="intro">${escapeHtml(q.introText)}</p>

      <p class="sec-hd">COMMERCIAL RATE</p>
      <table class="rate-table">
        <thead>
          <tr>
            <th>Service / Particulars</th>
            <th>Duty Basis</th>
            <th>Monthly Rate</th>
          </tr>
        </thead>
        <tbody>${rateRowsHtml}</tbody>
      </table>

      <p class="note-line"><strong>GST:</strong> ${escapeHtml(q.gstNote)}</p>
      <p class="note-line"><strong>Included in the rate:</strong> ${escapeHtml(q.includedNote)}</p>

      <p class="terms-hd">BASIC TERMS</p>
      ${termsHtml}
      <p class="closing">${escapeHtml(q.closingText)}</p>
    </div>

    <div>
      <div class="signatory">
        <p class="sig-org">${escapeHtml(q.signatoryOrg)}</p>
        <p class="sig-name">${escapeHtml(q.signatoryLine)}</p>
      </div>
      <div class="footer">
        Head Office: 29/23/A, Ghosh Para Road, Barrackpore, Kolkata - 700120<br/>
        www.advancecorporatesecurity.com | advancedcorporatesecurityj@gmail.com
      </div>
    </div>
  </div>
</body>
</html>`);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
}

/**
 * Live interactive on-screen exact A4 replica matching the Word (.docx) document.
 */
export function MonthlyQuotationPreview({ quotation }: { quotation: MonthlyQuotationDraft | QuotationRecord }) {
  const rates = quotation.rateItems;
  const terms = quotation.terms.filter((t) => t.trim().length > 0);

  return (
    <div
      className="mx-auto w-full max-w-[794px] rounded-lg border border-slate-200 bg-white p-6 text-[#293B50] shadow-sm sm:p-8"
      style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
    >
      {/* Top Letterhead Table */}
      <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
        <div className="flex w-full shrink-0 justify-center sm:w-1/4">
          <img
            src="/images/acs-quotation-logo.png"
            alt="Advance Corporate Security"
            className="h-20 w-auto object-contain"
          />
        </div>
        <div
          className="w-full text-center sm:w-3/4 sm:text-right"
          style={{ fontFamily: '"Times New Roman", Times, serif' }}
        >
          <p className="text-[19px] leading-tight font-bold tracking-wide text-[#1C4475]">
            ADVANCE CORPORATE SECURITY
          </p>
          <p className="mt-0.5 text-[10px] font-bold tracking-wide text-[#5C6F82]">
            SECURITY &nbsp;|&nbsp; FACILITY MANAGEMENT &nbsp;|&nbsp; MANPOWER OUTSOURCING
          </p>
          <p className="mt-0.5 text-[10.5px] font-bold text-[#C83B50]">
            PSARA Licensed &nbsp;|&nbsp; ISO 9001:2015 Certified
          </p>
          <p className="mt-0.5 text-[10px] text-[#1C4475]">
            +91 98312 50270 &nbsp;|&nbsp; +91 93399 88999 &nbsp;|&nbsp; www.advancecorporatesecurity.com
          </p>
        </div>
      </div>

      <hr className="my-2.5 border-0 border-t-2 border-[#C83B50]" />

      {/* Title Banner */}
      <div className="py-1 text-center">
        <h2
          className="text-[21px] leading-snug font-bold text-[#1C4475]"
          style={{ fontFamily: '"Times New Roman", Times, serif' }}
        >
          {quotation.titleLine1 || "MANPOWER SUPPLY QUOTATION"}
        </h2>
        <p
          className="text-[19px] leading-snug font-bold text-[#1C4475]"
          style={{ fontFamily: '"Times New Roman", Times, serif' }}
        >
          {quotation.titleLine2 || "QUOTATION"}
        </p>
        <p className="mt-0.5 text-[18px] leading-snug font-bold text-[#C83B50]">
          {quotation.servicesHeadline || "SECURITY GUARD  |  SECURITY SUPERVISOR"}
        </p>
      </div>

      <hr className="mt-2 mb-3.5 border-0 border-t-[1.5px] border-[#C83B50]" />

      {/* 5-Row Client Info Grid */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[12px]">
          <tbody>
            <tr className="bg-[#EAF1F7]">
              <td className="w-1/2 border border-[#D4DEE8] px-2.5 py-1.5">
                <span className="mr-1.5 font-bold text-[#1C4475]">QUOTATION NO.</span>
                <span className="text-[#293B50]">{quotation.quotationNo || "—"}</span>
              </td>
              <td className="w-1/2 border border-[#D4DEE8] px-2.5 py-1.5">
                <span className="mr-1.5 font-bold text-[#1C4475]">DATE</span>
                <span className="text-[#293B50]">{quotation.dateLabel || "—"}</span>
              </td>
            </tr>
            <tr className="bg-[#F4F7FA]">
              <td className="border border-[#D4DEE8] px-2.5 py-1.5">
                <span className="mr-1.5 font-bold text-[#1C4475]">TO</span>
                <span className="text-[#293B50]">{quotation.toName || "—"}</span>
              </td>
              <td className="border border-[#D4DEE8] px-2.5 py-1.5">
                <span className="mr-1.5 font-bold text-[#1C4475]">SITE</span>
                <span className="text-[#293B50]">{quotation.siteName || "—"}</span>
              </td>
            </tr>
            <tr className="bg-[#EAF1F7]">
              <td colSpan={2} className="border border-[#D4DEE8] px-2.5 py-1.5">
                <span className="mr-1.5 font-bold text-[#1C4475]">ADDRESS</span>
                <span className="text-[#293B50]">{quotation.address || "—"}</span>
              </td>
            </tr>
            <tr className="bg-[#F4F7FA]">
              <td className="border border-[#D4DEE8] px-2.5 py-1.5">
                <span className="mr-1.5 font-bold text-[#1C4475]">MOBILE</span>
                <span className="text-[#293B50]">{quotation.mobile || "—"}</span>
              </td>
              <td className="border border-[#D4DEE8] px-2.5 py-1.5">
                <span className="mr-1.5 font-bold text-[#1C4475]">EMAIL</span>
                <span className="text-[#293B50]">{quotation.email || "—"}</span>
              </td>
            </tr>
            <tr className="bg-[#EAF1F7]">
              <td className="border border-[#D4DEE8] px-2.5 py-1.5">
                <span className="mr-1.5 font-bold text-[#1C4475]">WORK TYPE</span>
                <span className="text-[#293B50]">{quotation.workType || "—"}</span>
              </td>
              <td className="border border-[#D4DEE8] px-2.5 py-1.5">
                <span className="mr-1.5 font-bold text-[#1C4475]">DUTY BASIS</span>
                <span className="text-[#293B50]">{quotation.dutyBasis || "—"}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Salutation & Intro */}
      <div className="mt-4 space-y-1.5">
        <p className="text-[15px] font-bold text-[#1C4475]">{quotation.salutation}</p>
        <p className="text-[13px] leading-relaxed text-[#293B50]">{quotation.introText}</p>
      </div>

      {/* Commercial Rate Table */}
      <div className="mt-3.5">
        <h3 className="mb-2 text-[16px] font-bold text-[#214F7F]">COMMERCIAL RATE</h3>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-[#1C4475] text-left text-[13px] font-bold text-white">
                <th className="w-[33%] border border-[#1C4475] border-r-white px-2.5 py-2">
                  Service / Particulars
                </th>
                <th className="w-[30%] border border-[#1C4475] border-x-white px-2.5 py-2">
                  Duty Basis
                </th>
                <th className="w-[37%] border border-[#1C4475] border-l-white px-2.5 py-2">
                  Monthly Rate
                </th>
              </tr>
            </thead>
            <tbody>
              {rates.length === 0 ? (
                <tr>
                  <td colSpan={3} className="border border-[#D4DEE8] px-3 py-4 text-center text-xs text-slate-400">
                    Add at least one commercial service rate row in the editor.
                  </td>
                </tr>
              ) : (
                rates.map((r, i) => (
                  <tr key={i}>
                    <td className="border border-[#D4DEE8] px-2.5 py-2 text-[14px] text-[#293B50]">
                      {r.serviceName}
                    </td>
                    <td className="border border-[#D4DEE8] px-2.5 py-2 text-[12.5px] leading-snug text-[#293B50]">
                      <div>{r.dutyLine1}</div>
                      {r.dutyLine2?.trim() && <div>{r.dutyLine2}</div>}
                    </td>
                    <td className="border border-[#D4DEE8] px-2.5 py-2 text-[12.5px] font-bold text-[#293B50]">
                      {r.monthlyRateText}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* GST & Inclusion Notes */}
      <div className="mt-3 space-y-1 text-[13px] text-[#293B50]">
        <p>
          <strong className="text-[#1C4475]">GST:</strong> {quotation.gstNote}
        </p>
        <p>
          <strong className="text-[#1C4475]">Included in the rate:</strong> {quotation.includedNote}
        </p>
      </div>

      {/* Basic Terms */}
      <div className="mt-3.5 space-y-1">
        <h4 className="text-[14.5px] font-bold text-[#214F7F]">BASIC TERMS</h4>
        {terms.map((t, idx) => (
          <p key={idx} className="text-[12.5px] leading-snug text-[#293B50]">
            • {t.trim().replace(/^•\s*/, "")}
          </p>
        ))}
        <p className="pt-2 text-[13px] text-[#293B50]">{quotation.closingText}</p>
      </div>

      {/* Signatory & Footer */}
      <div className="mt-12 text-right">
        <p className="text-[16px] font-bold text-[#1C4475]">{quotation.signatoryOrg}</p>
        <p className="mt-0.5 text-[14.5px] text-[#293B50]">{quotation.signatoryLine}</p>
      </div>

      <div className="mt-8 border-t border-slate-100 pt-3 text-center text-[10.5px] leading-relaxed text-[#5C6F82]">
        <p>Head Office: 29/23/A, Ghosh Para Road, Barrackpore, Kolkata - 700120</p>
        <p>www.advancecorporatesecurity.com | advancedcorporatesecurityj@gmail.com</p>
      </div>
    </div>
  );
}
