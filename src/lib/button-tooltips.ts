import * as React from "react";

const KNOWN_BUTTON_DESCRIPTIONS: Record<string, string> = {
  "add employee": "Open the application & KYC form in Recruitment Pipeline to add a new employee before deploying to a site",
  "deploy": "Assign this candidate to a site and move them into the active Employee Directory",
  "directory": "Jump to the Employee Directory tab to view or edit deployed staff",
  "reset filters": "Clear all active search queries, site, status, and date filters",
  "generate salary": "Mark pending rows in this legacy Salary Sheet register as Processed",
  "generate payroll run": "Compute monthly wages, EPF, ESIC, PT, uniform EMIs & advances from site attendance",
  "open payroll runs": "Switch to Payroll Runs to auto-generate salary sheets from monthly attendance",
  "export payroll": "Download the currently filtered salary sheet as a CSV file",
  "export bank advice": "Download NEFT / bank payout sheet for all payable (non-held) staff",
  "review run": "Mark this draft payroll run as reviewed before locking",
  "lock run": "Lock final wages and sync Payslips, Statutory Compliance, and EMI/Advance balances",
  "issue uniform": "Assign uniform items to an employee and update inventory stock",
  "mark returned": "Record returned uniform items and restore available inventory stock",
  "save & add issue": "Record uniform batch issue and optional salary EMI recovery plan",
  "mark present": "Quick-mark selected staff as Present (P) for the active date",
  "assign reliever": "Log a reliever / replacement guard duty at this site from another site",
  "muster approval": "Upload signed muster sheet scan and verify or lock attendance for billing",
  "record advance": "Record a staff salary advance and optionally generate a payment voucher",
  "issue voucher": "Generate an official Cash, Cheque, Bank Transfer, or UPI payment voucher",
  "print": "Open printable voucher / receipt / payslip preview",
  "generate invoice": "Compute client bill with GST / RCM / service charge from rules or site muster",
  "record receipt": "Log client payment received against this invoice and update receivable balance",
  "add deduction": "Record TDS, penalty, or client deduction against this invoice",
  "new monthly quotation": "Create a new Monthly Supply Quotation using the official ACS Word template",
  "new per day basis quotation": "Create a new multi-role Per Day Basis Quotation with statutory breakdown",
  "new security guard quotation": "Create a new Only For Security Guard Quotation with Bonus & Round Off breakdown",
  "add role": "Add another manpower category column (e.g., Guard, Supervisor, Housekeeping) to this quotation",
  "add column": "Add another editable manpower category column (e.g., Guard, Supervisor, Housekeeping)",
  "add field": "Add a custom field to the top client & metadata grid on this quotation",
  "reset fields": "Restore the standard default top client & metadata fields for this quotation format",
  "print sheet": "Print the clean Blank Monthly Master Roll Sheet (no site or employee names)",
  "download / save pdf": "Open PDF save/print dialog for the Blank Monthly Master Roll Sheet",
  "recalculate breakdown & round off": "Auto-compute ESI, EPF, Bonus, Sub Total, Admin Charge, and Round Off from wage and slabs",
  "recalculate per-day table & notes": "Auto-compute ESI, EPF, Admin, Reliever, 12-Hr Per Day & 26-Day Monthly totals across all role columns",
  "save quotation": "Save this quotation in the ACS database so it can be edited, duplicated, or exported anytime",
  "download word": "Generate and download an editable Microsoft Word (.docx) replica preserving ACS formatting",
  "export pdf": "Open print-ready A4 replica view to save or print as PDF",
  "print / pdf": "Print clean Site Monthly Register table & heading only (Portrait or Landscape PDF)",
  "blank format pdf": "Print blank Site & Month Muster Register format with empty rows for offline use",
  "print dossier": "Print full industry-grade Personnel Dossier, KYC data & all saved documents",
  "camera": "Capture live passport photo directly from laptop webcam or mobile camera",
  "manual entry": "Enter Previous ESI No, PF/UAN No, or employer details manually",
  "view terms & conditions": "Open the full 17-point Company Rules & Regulations document",
  "cancel": "Close without saving changes",
  "close": "Close this panel",
  "done": "Finish and close this panel",
  "save": "Save and apply your changes",
  "prev": "Go to previous page",
  "next": "Go to next page",
};

function extractTextFromNode(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractTextFromNode).join(" ");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractTextFromNode(node.props?.children);
  }
  return "";
}

export function resolveButtonTooltip(options: {
  tooltip?: string | undefined;
  title?: string | undefined;
  ariaLabel?: string | undefined;
  children?: React.ReactNode;
}): string | undefined {
  const explicit = (options.tooltip || options.title || "").trim();
  if (explicit) return explicit;

  const aria = (options.ariaLabel || "").trim();
  if (aria) {
    const lowerAria = aria.toLowerCase();
    if (lowerAria.startsWith("view ")) {
      return `${aria} — inspect full profile, uniforms, attendance, payroll & documents`;
    }
    if (lowerAria.startsWith("edit ")) return `${aria} — modify details`;
    if (lowerAria.startsWith("delete ") || lowerAria.startsWith("remove ")) {
      return `${aria} — remove or mark as left`;
    }
    if (lowerAria.startsWith("deploy ")) {
      return `${aria} — assign site & move to active Employee Directory`;
    }
    return aria;
  }

  const label = extractTextFromNode(options.children).replace(/\s+/g, " ").trim();
  if (!label) return undefined;

  const normalized = label.toLowerCase().replace(/[→←•]+/g, "").trim();
  if (KNOWN_BUTTON_DESCRIPTIONS[normalized]) {
    return KNOWN_BUTTON_DESCRIPTIONS[normalized];
  }

  if (/^(add|create|new)\b/i.test(label)) return `${label} — create a new record`;
  if (/^(view|inspect|preview)\b/i.test(label)) return `${label} — inspect full details`;
  if (/^(edit|update)\b/i.test(label)) return `${label} — modify details`;
  if (/^(delete|remove)\b/i.test(label)) return `${label} — remove this record`;
  if (/^(export|download)\b/i.test(label)) return `${label} — download file`;
  if (/^(upload)\b/i.test(label)) return `${label} — upload file to private storage`;
  if (/^(print)\b/i.test(label)) return `${label} — open print preview`;

  return label;
}
