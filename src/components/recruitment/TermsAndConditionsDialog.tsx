import { CheckCircle2, FileText, Printer } from "lucide-react";
import { AcsLogo } from "@/components/acs/AcsLogo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ACS_TERMS_CLOSING,
  ACS_TERMS_PART_1,
  ACS_TERMS_PART_2,
  ACS_TERMS_SUBTITLE,
  ACS_TERMS_TITLE,
} from "@/lib/company-terms";

interface TermsAndConditionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accepted: boolean;
  onAccept: () => void;
  applicantName?: string;
}

function escapeHtml(text: string): string {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function printCompanyTermsPdf(applicantName?: string) {
  if (typeof window === "undefined") return;
  const popup = window.open("", "_blank", "width=850,height=1050");
  if (!popup) return;

  const part1Html = ACS_TERMS_PART_1.map((line) => `<p>${escapeHtml(line)}</p>`).join("");
  const part2Html = ACS_TERMS_PART_2.map((line) => `<p>${escapeHtml(line)}</p>`).join("");

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(ACS_TERMS_TITLE)} — Advance Corporate Security</title>
  <style>
    @page { size: A4; margin: 14mm 16mm; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: 11.5px; line-height: 1.5; color: #1e293b; margin: 0; }
    .hdr { border-bottom: 2px solid #1F497D; padding-bottom: 8px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-end; }
    h1 { margin: 0; font-size: 16px; color: #1F497D; text-transform: uppercase; letter-spacing: 0.04em; }
    h2 { margin: 0 0 10px; font-size: 13px; color: #0f172a; text-decoration: underline; }
    p { margin: 0 0 7px; text-align: justify; }
    .sig-break { margin: 14px 0; text-align: right; font-weight: 600; color: #334155; }
    .closing { margin-top: 14px; font-weight: 600; font-style: italic; }
    .sign-row { margin-top: 28px; display: flex; justify-content: space-between; font-size: 11px; }
  </style>
</head>
<body>
  <div class="hdr">
    <div>
      <h1>Advance Corporate Security</h1>
      <div style="font-size:10.5px;color:#475569;">Personnel Appointment Rules &amp; Regulations</div>
    </div>
    <div style="font-size:10.5px;color:#475569;">${applicantName ? `Applicant: ${escapeHtml(applicantName)}` : ""}</div>
  </div>
  <h2>${escapeHtml(ACS_TERMS_TITLE)}</h2>
  <p style="font-weight:700;">${escapeHtml(ACS_TERMS_SUBTITLE)}</p>
  ${part1Html}
  <div class="sig-break">(Signature) ________________________</div>
  ${part2Html}
  <p class="closing">${escapeHtml(ACS_TERMS_CLOSING)}</p>
  <div class="sign-row">
    <div>Date: _________________</div>
    <div>Applicant Signature: _________________________</div>
  </div>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`;

  popup.document.open();
  popup.document.write(html);
  popup.document.close();
}

export function TermsAndConditionsDialog({
  open,
  onOpenChange,
  accepted,
  onAccept,
  applicantName,
}: TermsAndConditionsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
            <AcsLogo />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => printCompanyTermsPdf(applicantName)}
            >
              <Printer className="size-3.5" />
              Print / Save PDF
            </Button>
          </div>
          <DialogTitle className="mt-2 flex items-center gap-2 text-lg text-foreground">
            <FileText className="size-4 text-primary" />
            {ACS_TERMS_TITLE}
          </DialogTitle>
          <DialogDescription className="font-semibold text-foreground">
            {ACS_TERMS_SUBTITLE}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4 text-xs leading-relaxed text-foreground sm:text-[13px]">
          {ACS_TERMS_PART_1.map((rule, idx) => (
            <p key={idx}>{rule}</p>
          ))}

          <div className="my-3 border-y border-dashed border-border py-2 text-right font-semibold text-muted-foreground">
            (Signature)
          </div>

          {ACS_TERMS_PART_2.map((rule, idx) => (
            <p key={idx}>{rule}</p>
          ))}

          <p className="pt-2 font-semibold italic text-primary">
            {ACS_TERMS_CLOSING}
          </p>
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            type="button"
            onClick={() => {
              onAccept();
              onOpenChange(false);
            }}
            className="gap-1.5"
          >
            <CheckCircle2 className="size-4" />
            {accepted ? "Accepted — Done" : "Accept & Close"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
