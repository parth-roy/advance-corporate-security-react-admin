import type {
  Candidate,
  CandidateDocuments,
  EmployeeRecord,
  UniformIssueRecord,
  UploadedDocumentFile,
} from "@/lib/acs-types";
import { formatINR } from "@/lib/acs-utils";
import { CANDIDATE_DOCUMENT_CHECKLIST, hasUploadedFile } from "@/lib/candidate-documents";
import { isPrivateDocumentUrl } from "@/lib/document-url";

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isImageDocument(file: Partial<UploadedDocumentFile>): boolean {
  const mime = (file.mimeType || "").toLowerCase();
  const name = (file.fileName || "").toLowerCase();
  const url = (file.fileUrl || "").toLowerCase();
  if (mime.startsWith("image/")) return true;
  if (url.startsWith("data:image/")) return true;
  return /\.(png|jpe?g|webp|gif|bmp)(\?|$)/i.test(name || url);
}

interface PrintableDocEntry {
  label: string;
  fileName: string;
  url: string;
  uploadedAt?: string;
  isImage: boolean;
}

async function resolveSignedUrl(
  rawUrl: string | undefined,
  apiRequest?: <T = unknown>(path: string, init?: RequestInit) => Promise<T>,
): Promise<string> {
  if (!rawUrl) return "";
  if (
    rawUrl.startsWith("data:") ||
    rawUrl.startsWith("blob:") ||
    rawUrl.includes("sig=") ||
    !isPrivateDocumentUrl(rawUrl) ||
    !apiRequest
  ) {
    return rawUrl;
  }
  try {
    const res = await apiRequest<{ signedUrl?: string }>("/api/admin/documents/sign", {
      method: "POST",
      body: JSON.stringify({ fileUrl: rawUrl }),
    });
    return res?.signedUrl || rawUrl;
  } catch {
    return rawUrl;
  }
}

export async function printEmployeeDossier({
  employee,
  linkedCandidate: initialCandidate,
  storeCandidates = [],
  uniformIssues: initialIssues,
  storeUniformIssues = [],
  apiRequest,
}: {
  employee: EmployeeRecord;
  linkedCandidate?: Candidate | null;
  storeCandidates?: Candidate[];
  uniformIssues?: UniformIssueRecord[];
  storeUniformIssues?: UniformIssueRecord[];
  apiRequest?: <T = unknown>(path: string, init?: RequestInit) => Promise<T>;
}): Promise<boolean> {
  if (typeof window === "undefined") return false;
  // Open popup synchronously inside user click gesture so browsers never block it
  const popup = window.open("", "_blank", "width=960,height=1150");
  if (!popup) return false;

  popup.document.open();
  popup.document.write(
    `<!doctype html><html><body style="font-family:Arial,sans-serif;padding:40px;color:#334155;">Loading ${escapeHtml(employee.fullName)} dossier &amp; signed documents...</body></html>`,
  );
  popup.document.close();

  let candidate =
    initialCandidate ??
    (employee.candidateId ? storeCandidates.find((c) => c.id === employee.candidateId) : undefined) ??
    null;

  if (!candidate && employee.candidateId && apiRequest) {
    try {
      const fetched = await apiRequest<Candidate>(`/api/admin/candidates/${employee.candidateId}`);
      if (fetched?.id) candidate = fetched;
    } catch {
      // Fall back to employee fields if candidate lookup fails
    }
  }

  let uniforms = initialIssues ?? [];
  if (!initialIssues) {
    if (apiRequest && employee.empCode) {
      try {
        const fetchedIssues = await apiRequest<UniformIssueRecord[]>(
          `/api/admin/uniform-issues?search=${encodeURIComponent(employee.empCode)}&limit=40`,
        );
        if (Array.isArray(fetchedIssues)) uniforms = fetchedIssues;
      } catch {
        // fallback below
      }
    }
    if (uniforms.length === 0) {
      uniforms = storeUniformIssues.filter(
        (u) =>
          u.employeeObjectId === employee.id ||
          (employee.empCode && u.employeeId?.toUpperCase() === employee.empCode.toUpperCase()),
      );
    }
  }

  const mergedDocs: CandidateDocuments = {
    ...(candidate?.documents ?? {}),
    ...(employee.documents ?? {}),
  };

  const rawEntries: { label: string; file: UploadedDocumentFile }[] = [];
  for (const meta of CANDIDATE_DOCUMENT_CHECKLIST) {
    if (meta.key === "academicQualification") {
      const acad = mergedDocs.academicQualification;
      if (acad) {
        for (const lvl of ["10th", "12th", "Graduation", "Masters"] as const) {
          const f = acad[lvl];
          if (hasUploadedFile(f)) rawEntries.push({ label: `${meta.label} (${lvl})`, file: f! });
        }
      }
    } else if (meta.key === "previousEsiPf") {
      const pf = mergedDocs.previousEsiPf;
      if (hasUploadedFile(pf) && pf?.fileUrl) {
        rawEntries.push({
          label: meta.label,
          file: {
            fileName: pf.fileName || "Previous ESI / PF",
            fileUrl: pf.fileUrl,
            ...(pf.mimeType ? { mimeType: pf.mimeType } : {}),
            ...(pf.uploadedAt ? { uploadedAt: pf.uploadedAt } : {}),
          },
        });
      }
    } else {
      const simple = mergedDocs[meta.key as keyof Omit<CandidateDocuments, "academicQualification" | "previousEsiPf">];
      if (hasUploadedFile(simple)) {
        rawEntries.push({ label: meta.label, file: simple! });
      }
    }
  }
  if (hasUploadedFile(mergedDocs.signature)) {
    rawEntries.push({ label: "Applicant Signature (Uploaded)", file: mergedDocs.signature! });
  }

  const signedEntries: PrintableDocEntry[] = await Promise.all(
    rawEntries.map(async (entry) => {
      const url = await resolveSignedUrl(entry.file.fileUrl, apiRequest);
      return {
        label: entry.label,
        fileName: entry.file.fileName,
        url,
        ...(entry.file.uploadedAt ? { uploadedAt: entry.file.uploadedAt } : {}),
        isImage: isImageDocument(entry.file),
      };
    }),
  );

  const colorPhoto = signedEntries.find((d) => d.label === "Color Photo" && d.isImage);
  const signatureImg = signedEntries.find((d) => d.label === "Applicant Signature (Uploaded)" && d.isImage);
  const galleryDocs = signedEntries.filter(
    (d) => d.label !== "Color Photo" && d.label !== "Applicant Signature (Uploaded)",
  );

  const genderVal = employee.gender || candidate?.gender || "—";
  const maritalVal = employee.maritalStatus || candidate?.maritalStatus || "—";
  const qualVal = employee.highestQualification || candidate?.highestQualification || "—";
  const dobVal = employee.dateOfBirth || candidate?.dateOfBirth || "—";
  const fatherVal = employee.fatherOrHusbandName || candidate?.fatherOrHusbandName || "—";
  const permAddr = employee.permanentAddress || candidate?.permanentAddress || "—";
  const presAddr = employee.presentAddress || candidate?.presentAddress || "—";
  const familyRows =
    (employee.familyMembers && employee.familyMembers.length > 0
      ? employee.familyMembers
      : candidate?.familyMembers) ?? [];
  const termsAcceptedVal = Boolean(employee.termsAccepted ?? candidate?.termsAccepted);
  const signatureNameVal = employee.applicantSignature || candidate?.applicantSignature || employee.fullName;

  const prevEsi = mergedDocs.previousEsiPf?.esiNumber || "—";
  const prevPf = mergedDocs.previousEsiPf?.pfNumber || "—";
  const prevEsiRemarks = mergedDocs.previousEsiPf?.remarks || "";

  const printedOn = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const checklistSummaryRows = CANDIDATE_DOCUMENT_CHECKLIST.map((meta) => {
    if (meta.key === "academicQualification") {
      const count = (["10th", "12th", "Graduation", "Masters"] as const).filter((lvl) =>
        hasUploadedFile(mergedDocs.academicQualification?.[lvl]),
      ).length;
      return `<tr><td>${escapeHtml(meta.label)}</td><td>${count > 0 ? `${count} certificate(s)` : "—"}</td><td>${count > 0 ? '<span class="ok">ATTACHED</span>' : '<span class="pend">PENDING</span>'}</td></tr>`;
    }
    if (meta.key === "previousEsiPf") {
      const pf = mergedDocs.previousEsiPf;
      const hasFile = hasUploadedFile(pf);
      const hasManual = Boolean(pf?.esiNumber || pf?.pfNumber || pf?.remarks);
      const detail = [pf?.fileName, pf?.esiNumber ? `ESI: ${pf.esiNumber}` : "", pf?.pfNumber ? `PF: ${pf.pfNumber}` : ""]
        .filter(Boolean)
        .join(" | ");
      return `<tr><td>${escapeHtml(meta.label)}</td><td>${escapeHtml(detail || "—")}</td><td>${hasFile || hasManual ? '<span class="ok">RECORDED</span>' : '<span class="opt">OPTIONAL</span>'}</td></tr>`;
    }
    const f = mergedDocs[meta.key as keyof Omit<CandidateDocuments, "academicQualification" | "previousEsiPf">];
    const ok = hasUploadedFile(f);
    return `<tr><td>${escapeHtml(meta.label)}</td><td>${escapeHtml(ok ? f!.fileName : "—")}</td><td>${ok ? '<span class="ok">ATTACHED</span>' : meta.required ? '<span class="pend">PENDING</span>' : '<span class="opt">OPTIONAL</span>'}</td></tr>`;
  }).join("");

  const galleryHtml =
    galleryDocs.length > 0
      ? `<div class="page-break"></div>
        <div class="section-title">Saved KYC &amp; Supporting Document Copies (${galleryDocs.length})</div>
        <div class="doc-grid">
          ${galleryDocs
            .map((doc) =>
              doc.isImage
                ? `<div class="doc-card">
                    <div class="doc-hdr"><b>${escapeHtml(doc.label)}</b><span>${escapeHtml(doc.fileName)}</span></div>
                    <img src="${escapeHtml(doc.url)}" alt="${escapeHtml(doc.label)}" />
                  </div>`
                : `<div class="doc-card doc-pdf">
                    <div class="doc-hdr"><b>${escapeHtml(doc.label)}</b><span>PDF / Document File</span></div>
                    <p style="margin:8px 0 4px;">File: <b>${escapeHtml(doc.fileName)}</b></p>
                    <p style="margin:0;word-break:break-all;font-size:9.5px;color:#475569;">Stored Document Reference Attached (<a href="${escapeHtml(doc.url)}" target="_blank">Open File</a>)</p>
                  </div>`,
            )
            .join("")}
        </div>`
      : "";

  const familyHtml =
    familyRows.length > 0
      ? `<div class="section-title">4. Family / Dependent Particulars</div>
        <table>
          <thead><tr><th>Name</th><th>Relationship</th><th>Date of Birth</th></tr></thead>
          <tbody>${familyRows
            .map(
              (f) =>
                `<tr><td>${escapeHtml(f.name || "—")}</td><td>${escapeHtml(f.relation || "—")}</td><td>${escapeHtml(f.dateOfBirth || "—")}</td></tr>`,
            )
            .join("")}</tbody>
        </table>`
      : "";

  const uniformHtml =
    uniforms.length > 0
      ? `<div class="section-title">Issued Uniforms &amp; Kit Record</div>
        <table>
          <thead><tr><th>Issue Date</th><th>Item Issued</th><th>Quantity</th><th>Amount / Status</th></tr></thead>
          <tbody>${uniforms
            .map((u) => {
              const itemText = `${u.itemName}${u.size ? ` (${u.size})` : ""}`;
              return `<tr><td>${escapeHtml(u.issueDate || "—")}</td><td>${escapeHtml(itemText)}</td><td>${escapeHtml(u.quantity)}</td><td>${escapeHtml(formatINR(u.totalAmount || 0))} · ${escapeHtml(u.status || "—")}</td></tr>`;
            })
            .join("")}</tbody>
        </table>`
      : "";

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(employee.empCode)} — ${escapeHtml(employee.fullName)} | Personnel Dossier</title>
  <style>
    @page { size: A4; margin: 10mm 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #1e293b; font-size: 10.5px; line-height: 1.4; }
    .letterhead { display: flex; justify-content: space-between; align-items: center; border-bottom: 2.5px solid #1F497D; padding-bottom: 8px; margin-bottom: 12px; }
    .lh-left h1 { margin: 0; font-size: 16px; color: #1F497D; letter-spacing: 0.03em; }
    .lh-left p { margin: 2px 0 0; font-size: 10px; color: #475569; }
    .lh-right { text-align: right; font-size: 10px; }
    .hero { display: flex; justify-content: space-between; gap: 14px; border: 1px solid #cbd5e1; background: #f8fafc; padding: 10px 12px; border-radius: 6px; margin-bottom: 12px; }
    .hero-meta h2 { margin: 0 0 4px; font-size: 15px; color: #0f172a; }
    .badges { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 6px; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 9.5px; font-weight: 700; background: #e0f2fe; color: #0369a1; }
    .badge-status { background: #dcfce7; color: #15803d; }
    .photo-box { width: 92px; height: 110px; border: 1px solid #94a3b8; background: #fff; display: flex; align-items: center; justify-content: center; overflow: hidden; flex-shrink: 0; }
    .photo-box img { width: 100%; height: 100%; object-fit: cover; }
    .section-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #1F497D; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; margin: 12px 0 6px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 6px; }
    th, td { border: 1px solid #cbd5e1; padding: 4.5px 7px; text-align: left; vertical-align: top; font-size: 10px; }
    th { background: #f1f5f9; color: #0f172a; font-weight: 700; }
    .lbl { width: 18%; font-weight: 700; background: #f8fafc; color: #334155; }
    .val { width: 32%; color: #0f172a; }
    .ok { color: #15803d; font-weight: 700; }
    .pend { color: #b91c1c; font-weight: 700; }
    .opt { color: #64748b; }
    .sig-section { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; border: 1px solid #cbd5e1; padding: 10px 12px; margin-top: 10px; page-break-inside: avoid; }
    .sig-box { text-align: right; min-width: 190px; }
    .sig-box img { max-height: 46px; max-width: 170px; display: block; margin-left: auto; margin-bottom: 3px; object-fit: contain; }
    .page-break { page-break-before: always; }
    .doc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .doc-card { border: 1px solid #94a3b8; border-radius: 4px; padding: 6px; background: #fff; page-break-inside: avoid; }
    .doc-hdr { display: flex; justify-content: space-between; gap: 6px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 6px; font-size: 9.5px; }
    .doc-hdr span { color: #64748b; truncate: true; max-width: 55%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .doc-card img { width: 100%; max-height: 245px; object-fit: contain; display: block; }
  </style>
</head>
<body>
  <div class="letterhead">
    <div class="lh-left">
      <h1>ADVANCE CORPORATE SECURITY</h1>
      <p>Head Office: 29/23/A, Ghosh Para Road, Barrackpore, Kolkata - 700120 · PSARA Licensed &amp; ISO 9001:2015</p>
    </div>
    <div class="lh-right">
      <div><b>PERSONNEL DOSSIER &amp; KYC RECORD</b></div>
      <div>Printed: ${escapeHtml(printedOn)}</div>
    </div>
  </div>

  <div class="hero">
    <div class="hero-meta">
      <h2>${escapeHtml(employee.fullName)}</h2>
      <div class="badges">
        <span class="badge">${escapeHtml(employee.empCode)}</span>
        ${employee.legacyEmpCode ? `<span class="badge">Legacy #${escapeHtml(employee.legacyEmpCode)}</span>` : ""}
        <span class="badge badge-status">${escapeHtml(employee.status)}</span>
      </div>
      <div><b>Designation:</b> ${escapeHtml(employee.designation)} &nbsp;|&nbsp; <b>Primary Site:</b> ${escapeHtml(employee.siteName || "—")}${employee.subUnit ? ` (${escapeHtml(employee.subUnit)})` : ""}</div>
      <div><b>Mobile:</b> ${escapeHtml(employee.mobile || "—")} &nbsp;|&nbsp; <b>Date of Joining:</b> ${escapeHtml(employee.dateOfJoining || "—")}</div>
    </div>
    <div class="photo-box">
      ${
        colorPhoto
          ? `<img src="${escapeHtml(colorPhoto.url)}" alt="Employee Photo" />`
          : `<span style="font-size:9px;color:#94a3b8;text-align:center;padding:4px;">No Color Photo</span>`
      }
    </div>
  </div>

  <div class="section-title">1. Personal, Identity &amp; Address Particulars</div>
  <table>
    <tbody>
      <tr>
        <td class="lbl">Father / Husband</td><td class="val">${escapeHtml(fatherVal)}</td>
        <td class="lbl">Date of Birth</td><td class="val">${escapeHtml(dobVal)}</td>
      </tr>
      <tr>
        <td class="lbl">Gender</td><td class="val">${escapeHtml(genderVal)}</td>
        <td class="lbl">Marital Status</td><td class="val">${escapeHtml(maritalVal)}</td>
      </tr>
      <tr>
        <td class="lbl">Qualification</td><td class="val">${escapeHtml(qualVal)}</td>
        <td class="lbl">Email</td><td class="val">${escapeHtml(employee.email || "—")}</td>
      </tr>
      <tr>
        <td class="lbl">Service Category</td><td class="val">${escapeHtml(employee.serviceCategory || candidate?.serviceCategory || "—")}</td>
        <td class="lbl">Nominee Name</td><td class="val">${escapeHtml(employee.nomineeName || candidate?.nomineeName || "—")}</td>
      </tr>
      ${
        candidate?.height || candidate?.weight || candidate?.chest || candidate?.identificationMark
          ? `<tr>
              <td class="lbl">Physical Specs</td><td class="val">Ht: ${escapeHtml(candidate?.height || "—")} · Wt: ${escapeHtml(candidate?.weight || "—")} · Chest: ${escapeHtml(candidate?.chest || "—")}</td>
              <td class="lbl">Identification Mark</td><td class="val">${escapeHtml(candidate?.identificationMark || "—")}</td>
            </tr>`
          : ""
      }
      <tr>
        <td class="lbl">Present Address</td><td colspan="3">${escapeHtml(presAddr)}</td>
      </tr>
      <tr>
        <td class="lbl">Permanent Address</td><td colspan="3">${escapeHtml(permAddr)}</td>
      </tr>
    </tbody>
  </table>

  <div class="section-title">2. Compensation, Banking, Statutory &amp; ID Custody</div>
  <table>
    <tbody>
      <tr>
        <td class="lbl">Wage Rate &amp; Basis</td><td class="val">${escapeHtml(formatINR(employee.baseRate || 0))} (${employee.rateType === "DAILY" ? "Per Day" : "Monthly"})</td>
        <td class="lbl">Payment Mode</td><td class="val">${escapeHtml(employee.bankDetails?.preferredPaymentMode || "BANK_TRANSFER")}</td>
      </tr>
      <tr>
        <td class="lbl">Bank Name &amp; Branch</td><td class="val">${escapeHtml(employee.bankDetails?.bankName || "—")}${employee.bankDetails?.branchName ? ` (${escapeHtml(employee.bankDetails.branchName)})` : ""}</td>
        <td class="lbl">Account / IFSC</td><td class="val">${escapeHtml(employee.bankDetails?.accountNumber || "—")} / ${escapeHtml(employee.bankDetails?.ifscCode || "—")}</td>
      </tr>
      <tr>
        <td class="lbl">ESI Holder / No.</td><td class="val">${escapeHtml(employee.statutory?.esiHolder || "—")} · ${escapeHtml(employee.statutory?.esiNumber || "—")}</td>
        <td class="lbl">PF / UAN Number</td><td class="val">${escapeHtml(employee.statutory?.pfUan || "—")}</td>
      </tr>
      <tr>
        <td class="lbl">Prev. ESI / PF (Manual)</td><td class="val">ESI: ${escapeHtml(prevEsi)} · PF: ${escapeHtml(prevPf)}${prevEsiRemarks ? ` (${escapeHtml(prevEsiRemarks)})` : ""}</td>
        <td class="lbl">Original ID Custody</td><td class="val">${employee.originalIdCustody?.inCustody ? `Held — ${escapeHtml(employee.originalIdCustody.documentType || "Document")} (${escapeHtml(employee.originalIdCustody.referenceNo || "—")})` : "Not Held"}</td>
      </tr>
    </tbody>
  </table>

  ${familyHtml}
  ${uniformHtml}

  <div class="section-title">3. Saved Document Checklist Summary</div>
  <table>
    <thead><tr><th>Document Type</th><th>File Name / Reference</th><th>Status</th></tr></thead>
    <tbody>${checklistSummaryRows}</tbody>
  </table>

  <div class="sig-section">
    <div style="font-size:9.5px;color:#334155;">
      <div><b>Declaration Accepted:</b> ${candidate?.declarationAccepted === false ? "No" : "Yes"}${candidate?.declarationPlace ? ` (${escapeHtml(candidate.declarationPlace)})` : ""}${candidate?.declarationDate ? ` on ${escapeHtml(candidate.declarationDate)}` : ""}</div>
      <div><b>Company Terms &amp; Conditions (17 Rules):</b> ${termsAcceptedVal ? '<span class="ok">Accepted &amp; Verified</span>' : "Pending Confirmation"}</div>
    </div>
    <div class="sig-box">
      ${signatureImg ? `<img src="${escapeHtml(signatureImg.url)}" alt="Applicant Signature" />` : ""}
      <div style="border-top:1px solid #64748b;padding-top:3px;font-weight:700;">${escapeHtml(signatureNameVal)}</div>
      <div style="font-size:9px;color:#64748b;">Employee / Applicant Signature</div>
    </div>
  </div>

  ${galleryHtml}

  <script>
    (function() {
      var imgs = Array.prototype.slice.call(document.images || []);
      var done = 0;
      function triggerPrint() {
        setTimeout(function() { window.print(); }, 250);
      }
      if (imgs.length === 0) {
        window.onload = triggerPrint;
        return;
      }
      imgs.forEach(function(img) {
        if (img.complete) {
          done += 1;
          if (done >= imgs.length) triggerPrint();
        } else {
          var cb = function() {
            done += 1;
            if (done >= imgs.length) triggerPrint();
          };
          img.addEventListener("load", cb);
          img.addEventListener("error", cb);
        }
      });
      setTimeout(triggerPrint, 3000);
    })();
  </script>
</body>
</html>`;

  popup.document.open();
  popup.document.write(html);
  popup.document.close();
  return true;
}
