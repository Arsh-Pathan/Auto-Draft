import {
  CLUB_NAME,
  COLLEGE_NAME,
  COLLEGE_SOCIETY,
  DEFAULT_SIGNATORIES,
  TEMPLATE_REGISTRY,
} from "@/lib/constants";
import type {
  ApplicationData,
  BudgetUtilizationData,
  ClosingMeetingData,
  DocumentPayload,
  FeedbackFormData,
  NoticeData,
  ProjectProposalData,
  ReportData,
  UploadedPhoto,
} from "@/lib/schemas";
import { escapeHtml, formatDateShort, formatINR } from "@/lib/utils";
import { DOCUMENT_CSS } from "./document.css";

type RenderOptions = {
  assetBaseUrl?: string;
};

function normalizeBase(url?: string): string {
  if (!url) return "http://localhost:3000/";
  return url.endsWith("/") ? url : `${url}/`;
}

function renderMasthead(payload: DocumentPayload, assetBaseUrl: string): string {
  const info = TEMPLATE_REGISTRY[payload.docType];
  const aySem = [payload.header.academicYear, payload.header.semester]
    .filter(Boolean)
    .join(", ");
  const dateDisplay = formatDateShort(payload.header.date);

  return `
  <table class="masthead">
    <colgroup>
      <col style="width: 23.5%" />
      <col style="width: 26.5%" />
      <col style="width: 25.8%" />
      <col style="width: 24.2%" />
    </colgroup>
    <tbody>
      <tr>
        <td class="logo-cell" rowspan="4">
          <img class="dpes-logo" src="${escapeHtml(assetBaseUrl)}template-assets/dpes-logo.png" alt="DPES Logo" />
        </td>
        <td colspan="2"><span class="masthead-society">${escapeHtml(COLLEGE_SOCIETY)}</span></td>
        <td class="logo-cell" rowspan="4">
          <img class="naac-logo" src="${escapeHtml(assetBaseUrl)}template-assets/naac-badge.jpg" alt="NAAC A+ Accredited" />
        </td>
      </tr>
      <tr>
        <td colspan="2"><span class="masthead-college">${escapeHtml(COLLEGE_NAME)}</span></td>
      </tr>
      <tr>
        <td class="masthead-meta">${escapeHtml(CLUB_NAME)}</td>
        <td class="masthead-meta">${escapeHtml(aySem)}</td>
      </tr>
      <tr>
        <td class="masthead-meta">${escapeHtml(info.mastheadLabel)}</td>
        <td class="masthead-meta">Date: ${escapeHtml(dateDisplay)}</td>
      </tr>
    </tbody>
  </table>`;
}

function renderThreeSignatures(
  left: { role: string; name: string },
  middle: { role: string; name: string },
  right: { role: string; name: string }
): string {
  return `
  <table class="signatures">
    <tbody>
      <tr>
        <td><span class="sig-role">${escapeHtml(left.role)}</span><span class="sig-name">${escapeHtml(left.name)}</span></td>
        <td><span class="sig-role">${escapeHtml(middle.role)}</span><span class="sig-name">${escapeHtml(middle.name)}</span></td>
        <td><span class="sig-role">${escapeHtml(right.role)}</span><span class="sig-name">${escapeHtml(right.name)}</span></td>
      </tr>
    </tbody>
  </table>`;
}

function renderTwoSignatures(
  left: { role: string; name: string },
  right: { role: string; name: string }
): string {
  return `
  <table class="signatures">
    <tbody>
      <tr>
        <td><span class="sig-role">${escapeHtml(left.role)}</span><span class="sig-name">${escapeHtml(left.name)}</span></td>
        <td><span class="sig-role">${escapeHtml(right.role)}</span><span class="sig-name">${escapeHtml(right.name)}</span></td>
      </tr>
    </tbody>
  </table>`;
}

function renderApplication(d: ApplicationData): string {
  return `
    <h1 class="doc-title">APPLICATION</h1>

    <div class="addr-block">
      <strong>To,</strong><br/>
      ${escapeHtml(d.recipientDesignation)}${d.recipientDesignation ? ",<br/>" : ""}
      ${escapeHtml(d.institutionName)}${d.institutionName ? ",<br/>" : ""}
      ${escapeHtml(d.cityState)}${d.cityState && !d.cityState.endsWith(".") ? "." : ""}
    </div>

    <p class="left subject-line"><strong>Subject:</strong> ${escapeHtml(d.subject)}</p>

    <p class="left" style="margin-bottom: 10pt;">${escapeHtml(d.salutation)}</p>

    <p>${escapeHtml(d.openingParagraph)}</p>

    <p style="margin-top: 8pt;">${escapeHtml(d.detailsIntro)}</p>

    <ul class="clean-list">
      <li><strong>Target Audience:</strong> ${escapeHtml(d.targetAudience)}</li>
      <li><strong>Expected Attendance:</strong> ${escapeHtml(d.expectedAttendance)}</li>
      <li><strong>Venue:</strong> ${escapeHtml(d.venue)}</li>
      <li><strong>Estimated Budget:</strong> ${escapeHtml(d.estimatedBudget)}</li>
    </ul>

    <p style="margin-top: 10pt;">${escapeHtml(d.closingParagraph)}</p>

    <div class="signoff-block">
      <p class="left" style="margin-bottom: 16pt;">Thanking you.</p>
      <p class="left" style="margin-bottom: 22pt;">Yours sincerely,</p>
      <p class="left" style="margin-bottom: 1pt;"><strong>${escapeHtml(d.applicantName || "[Applicant Name / Coordinator Name]")}</strong></p>
      <p class="left" style="margin-bottom: 1pt;">${escapeHtml(d.applicantDesignation)}</p>
      <p class="left">${escapeHtml(d.applicantDepartment)}</p>
    </div>
  `;
}

function renderBudgetUtilization(
  d: BudgetUtilizationData,
  sig: DocumentPayload["signatories"]
): string {
  const total = d.items.reduce((sum, item) => sum + (Number(item.utilization) || 0), 0);
  const rows = d.items
    .map(
      (item, idx) => `
      <tr>
        <td class="center">${idx + 1}</td>
        <td>${escapeHtml(item.description)}</td>
        <td class="right">${escapeHtml(formatINR(item.utilization))}</td>
        <td>${
          item.receiptLink?.startsWith("http")
            ? `<a class="doc-link" href="${escapeHtml(item.receiptLink)}" target="_blank">${escapeHtml(item.receiptLink)}</a>`
            : escapeHtml(item.receiptLink)
        }</td>
      </tr>`
    )
    .join("");

  return `
    <h1 class="doc-title">BUDGET UTILIZATION &amp; EXPENSE RECORD</h1>

    <h2 class="section-heading">Executive Summary</h2>
    <p>${escapeHtml(d.executiveSummary)}</p>

    <h2 class="section-heading">Budget Breakdown &amp; Utilization</h2>
    <table class="data-table">
      <colgroup>
        <col style="width: 8%" />
        <col style="width: 44%" />
        <col style="width: 20%" />
        <col style="width: 28%" />
      </colgroup>
      <thead>
        <tr>
          <th class="center">Sr.</th>
          <th>Item / Expense Description</th>
          <th class="right">Utilization (₹)</th>
          <th>Bill / Receipt Link</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
        <tr class="total-row">
          <td colspan="3" class="right">Total Expenditure</td>
          <td class="right">₹ ${escapeHtml(formatINR(total))}</td>
        </tr>
      </tbody>
    </table>

    <h2 class="section-heading">Bill &amp; Receipt Documentation</h2>
    <p>All physical receipts have been submitted to the department office. Digital copies, invoices, and payment references are archived in the drive folder below for audit compliance:</p>
    <ul class="clean-list">
      <li><strong>Digital Receipts Folder:</strong> ${
        d.digitalReceiptsFolder?.startsWith("http")
          ? `<a class="doc-link" href="${escapeHtml(d.digitalReceiptsFolder)}" target="_blank">${escapeHtml(d.digitalReceiptsFolder)}</a>`
          : escapeHtml(d.digitalReceiptsFolder)
      }</li>
      <li><strong>Verification Status:</strong> ${escapeHtml(d.verificationStatus)}</li>
    </ul>

    <h2 class="section-heading">Key Outcomes &amp; Event Summary</h2>
    <ul class="clean-list">
      <li><strong>Participant Reach:</strong> ${escapeHtml(d.participantReach)}</li>
      <li><strong>Financial Efficiency:</strong> ${escapeHtml(d.financialEfficiency)}</li>
      <li><strong>Project Deliverables:</strong> ${escapeHtml(d.projectDeliverables)}</li>
    </ul>

    ${renderTwoSignatures(
      { role: DEFAULT_SIGNATORIES.advisorRole, name: sig.advisorName },
      { role: DEFAULT_SIGNATORIES.sdpHeadRole, name: sig.sdpHeadName }
    )}
  `;
}

function renderClosingMeeting(d: ClosingMeetingData): string {
  const attendanceRows =
    d.attendance && d.attendance.length > 0 ? d.attendance : [];
  const paddedRows = [...attendanceRows];
  while (paddedRows.length < 5) {
    paddedRows.push({ name: "", designation: "" });
  }

  return `
    <h1 class="doc-title">CLOSING MEETING REPORT</h1>

    <div style="margin-bottom: 12pt; line-height: 1.55;">
      <p class="left" style="margin-bottom: 3pt;"><strong>Date of Meeting:</strong> ${escapeHtml(formatDateShort(d.dateOfMeeting))}</p>
      <p class="left" style="margin-bottom: 3pt;"><strong>Event Title:</strong> ${escapeHtml(d.eventTitle)}</p>
      <p class="left" style="margin-bottom: 3pt;"><strong>Organized By:</strong> ${escapeHtml(d.organizedBy)}</p>
      <p class="left" style="margin-bottom: 3pt;"><strong>Event Date(s):</strong> ${escapeHtml(d.eventDates)}</p>
      <p class="left" style="margin-bottom: 3pt;"><strong>Venue / Platform:</strong> ${escapeHtml(d.venue)}</p>
      <p class="left" style="margin-bottom: 3pt;"><strong>Faculty Coordinator(s):</strong> ${escapeHtml(d.facultyCoordinators)}</p>
      <p class="left" style="margin-bottom: 3pt;"><strong>Student Coordinator(s):</strong> ${escapeHtml(d.studentCoordinators)}</p>
      <p class="left" style="margin-bottom: 3pt;"><strong>Target Audience / Domain:</strong> ${escapeHtml(d.targetAudience)}</p>
    </div>

    <h2 class="section-heading">Brief description of the event</h2>
    <p>${escapeHtml(d.briefDescription)}</p>

    <h2 class="section-heading">Event Summary</h2>
    <p class="left" style="margin-bottom: 2pt;">Starting Time of Event: ${escapeHtml(d.startTime)}</p>
    <p class="left" style="margin-bottom: 2pt;">End Time of Event: ${escapeHtml(d.endTime)}</p>
    <p class="left" style="margin-bottom: 2pt;">Total Duration of Event: ${escapeHtml(d.totalDuration)}</p>
    <p class="left" style="margin-bottom: 8pt;">Number of participants: ${escapeHtml(d.numberOfParticipants)}</p>

    <h2 class="section-heading">Challenges Faced During Conduction</h2>
    <ul class="clean-list">
      ${d.challengesFaced.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}
    </ul>

    <h2 class="section-heading">Suggestions &amp; Recommendations from organizing team members</h2>
    <ul class="clean-list">
      ${d.teamSuggestions.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
    </ul>

    <h2 class="section-heading">Suggestions &amp; Recommendations from Management</h2>
    <ul class="clean-list">
      ${d.managementSuggestions.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
    </ul>

    <h2 class="section-heading">Closing Meeting Attendance</h2>
    <table class="data-table attendance-table">
      <colgroup>
        <col style="width: 10%" />
        <col style="width: 40%" />
        <col style="width: 28%" />
        <col style="width: 22%" />
      </colgroup>
      <thead>
        <tr>
          <th class="center">Sr. No</th>
          <th>Name of Faculty</th>
          <th>Designation</th>
          <th class="center">Sign</th>
        </tr>
      </thead>
      <tbody>
        ${paddedRows
          .map(
            (r, idx) => `
          <tr>
            <td class="center">${idx + 1}</td>
            <td>${escapeHtml(r.name)}</td>
            <td>${escapeHtml(r.designation)}</td>
            <td></td>
          </tr>`
          )
          .join("")}
      </tbody>
    </table>
  `;
}

function renderFeedbackForm(d: FeedbackFormData): string {
  const scales =
    d.scaleLabels && d.scaleLabels.length > 0
      ? d.scaleLabels
      : ["Excellent", "Good", "Fair", "Satisfactory", "Poor"];
  const criteria = d.criteria || [];

  const commentsArea = d.commentsText?.trim()
    ? `<p style="margin-top: 8pt; padding: 8pt 10pt; border: 1px solid #cbd5e1; background: #f8fafc; white-space: pre-wrap;">${escapeHtml(d.commentsText)}</p>`
    : `<div style="margin-top: 18pt;">
        <div style="border-bottom: 1px solid #000; height: 24pt;"></div>
        <div style="border-bottom: 1px solid #000; height: 24pt;"></div>
        <div style="border-bottom: 1px solid #000; height: 24pt;"></div>
      </div>`;

  return `
    <h1 class="doc-title">FEEDBACK FORM</h1>
    ${d.formTitle ? `<p class="center" style="margin-bottom: 18pt; font-size: 11pt;">${escapeHtml(d.formTitle)}</p>` : ""}

    <table class="data-table feedback-table">
      <thead>
        <tr>
          <th class="center" style="width: 7%;"></th>
          <th style="width: 35%;"></th>
          ${scales
            .map(
              (label) =>
                `<th class="center" style="width: ${(58 / scales.length).toFixed(1)}%; font-size: 9.5pt;">${escapeHtml(label)}</th>`
            )
            .join("")}
        </tr>
      </thead>
      <tbody>
        ${criteria
          .map(
            (row, idx) => `
          <tr>
            <td class="center" style="height: 36pt;">${idx + 1}</td>
            <td style="height: 36pt;">${escapeHtml(row.label)}</td>
            ${scales
              .map(
                (label) =>
                  `<td class="center" style="height: 36pt; font-size: 13pt; font-weight: 700;">${
                    row.selectedRating && row.selectedRating === label ? "✓" : ""
                  }</td>`
              )
              .join("")}
          </tr>`
          )
          .join("")}
      </tbody>
    </table>

    <h2 class="section-heading" style="margin-top: 24pt;">Comments &amp; Suggestions</h2>
    <p class="left" style="margin-bottom: 4pt;">${escapeHtml(d.commentsPrompt)}</p>
    ${commentsArea}
  `;
}

function renderNotice(
  d: NoticeData,
  sig: DocumentPayload["signatories"]
): string {
  return `
    <h1 class="doc-title">NOTICE</h1>

    <div style="margin: 14pt 0 22pt; line-height: 1.65;">
      <p class="left" style="margin-bottom: 4pt;"><strong>Date:</strong> ${escapeHtml(formatDateShort(d.date))}</p>
      <p class="left" style="margin-bottom: 4pt;"><strong>To:</strong> ${escapeHtml(d.audience)}</p>
      <p class="left" style="margin-bottom: 4pt;"><strong>Subject:</strong> ${escapeHtml(d.subject)}</p>
    </div>

    <div style="min-height: 220px; margin-bottom: 36pt;">
      ${d.bodyParagraphs.map((p) => `<p style="margin-bottom: 10pt;">${escapeHtml(p)}</p>`).join("")}
    </div>

    ${renderThreeSignatures(
      { role: DEFAULT_SIGNATORIES.advisorRole, name: sig.advisorName },
      { role: DEFAULT_SIGNATORIES.sdpHeadRole, name: sig.sdpHeadName },
      { role: DEFAULT_SIGNATORIES.principalRole, name: sig.principalName }
    )}
  `;
}

function renderLinkValue(url: string, fallback = "Not provided"): string {
  if (!url || !url.trim()) return escapeHtml(fallback);
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return `<a class="doc-link" href="${escapeHtml(url)}" target="_blank">${escapeHtml(url)}</a>`;
  }
  return escapeHtml(url);
}

function renderProjectProposal(
  d: ProjectProposalData,
  sig: DocumentPayload["signatories"],
  photos: UploadedPhoto[]
): string {
  const budgetRows = d.budgetItems
    .map(
      (b) => `
      <tr>
        <td>${escapeHtml(b.description)}</td>
        <td class="center">${escapeHtml(b.quantity)}</td>
        <td class="right">${escapeHtml(b.unitCost)}</td>
        <td class="right">${escapeHtml(b.totalCost)}</td>
      </tr>`
    )
    .join("");

  const photoHtml =
    photos.length > 0
      ? `<table class="photo-grid"><tbody>
          <tr>
            ${photos
              .slice(0, 2)
              .map(
                (p) =>
                  `<td><img src="${p.dataUrl}" alt="${escapeHtml(p.caption)}" /><div class="photo-caption">${escapeHtml(p.caption)}</div></td>`
              )
              .join("")}
          </tr>
        </tbody></table>`
      : "";

  return `
    <h1 class="doc-title normal-case">Project Proposal</h1>

    <h2 class="section-heading">Overview</h2>
    <p>${escapeHtml(d.overview)}</p>

    <h2 class="section-heading">1. Executive Summary &amp; Project Classification</h2>
    <ul class="clean-list">
      <li><strong>Project Title:</strong> ${escapeHtml(d.projectTitle)}</li>
      <li><strong>Track / Domain:</strong> ${escapeHtml(d.trackDomain)}</li>
      <li><strong>Technical Lead(s):</strong> ${escapeHtml(d.technicalLeads)}</li>
      <li><strong>Core Team Members:</strong> ${escapeHtml(d.coreTeamMembers)}</li>
      <li><strong>Proposed Duration:</strong> ${escapeHtml(d.proposedDuration)}</li>
      <li><strong>Faculty Mentor / Guide:</strong> ${escapeHtml(d.facultyMentor)}</li>
    </ul>

    <h2 class="section-heading">2. Technical Concept &amp; System Architecture</h2>
    <ul class="clean-list">
      <li><strong>Concept Idea:</strong> ${escapeHtml(d.conceptIdea)}</li>
      <li><strong>Problem Statement &amp; Novelty:</strong> ${escapeHtml(d.problemStatementNovelty)}</li>
      <li><strong>Tech Stack &amp; Implementation Strategy:</strong>
        <ul class="clean-list" style="margin-top: 3pt;">
          <li><strong>Hardware / Microcontrollers:</strong> ${escapeHtml(d.hardwareMicrocontrollers)}</li>
          <li><strong>Software / Frameworks:</strong> ${escapeHtml(d.softwareFrameworks)}</li>
          <li><strong>Compute &amp; Services:</strong> ${escapeHtml(d.computeServices)}</li>
        </ul>
      </li>
    </ul>

    <h2 class="section-heading">3. Resource Requirements &amp; Financial Budget</h2>
    <p>The itemized budgetary breakdown and component requirements for physical hardware, electronic modules, and software services are detailed below:</p>
    <table class="data-table">
      <colgroup>
        <col style="width: 48%" />
        <col style="width: 14%" />
        <col style="width: 19%" />
        <col style="width: 19%" />
      </colgroup>
      <thead>
        <tr>
          <th>Component / Resource Description</th>
          <th class="center">Quantity</th>
          <th class="right">Est. Unit Cost (₹)</th>
          <th class="right">Total Cost (₹)</th>
        </tr>
      </thead>
      <tbody>
        ${budgetRows}
        <tr class="total-row">
          <td>Total Project Financial Request</td>
          <td colspan="2" class="right">Estimated Total Budget:</td>
          <td class="right">${escapeHtml(d.totalFinancialRequest)}</td>
        </tr>
      </tbody>
    </table>
    <ul class="clean-list">
      <li><strong>Hardware / Software Sourcing Strategy:</strong> ${escapeHtml(d.sourcingStrategy)}</li>
      <li><strong>Laboratory Access &amp; Service Requests:</strong> ${escapeHtml(d.labAccessRequests)}</li>
    </ul>

    <h2 class="section-heading">4. Project Timeline &amp; Delivery Commitments</h2>
    <ul class="clean-list">
      <li><strong>30-Day Sprint Commitment &amp; Vetting Protocol:</strong> ${escapeHtml(d.sprintCommitment)}</li>
      <li><strong>Key Milestones:</strong>
        <ul class="clean-list" style="margin-top: 3pt;">
          ${d.milestones.map((m) => `<li><strong>${escapeHtml(m.phase)}:</strong> ${escapeHtml(m.description)}</li>`).join("")}
        </ul>
      </li>
    </ul>

    <h2 class="section-heading">5. Visual Diagrams &amp; System Schematics</h2>
    <ul class="clean-list">
      <li><strong>System Architecture Diagram:</strong> ${escapeHtml(d.architectureDiagramNote)}</li>
      <li><strong>Circuit Schematic &amp; Wiring Diagram:</strong> ${escapeHtml(d.circuitSchematicNote)}</li>
      <li><strong>Physical Prototype / CAD Visuals:</strong> ${escapeHtml(d.prototypeVisualsNote)}</li>
    </ul>
    ${photoHtml}

    <h2 class="section-heading">6. References &amp; External Resources</h2>
    <ul class="clean-list">
      <li><strong>System Architecture &amp; Visual Blueprints:</strong> ${renderLinkValue(d.architectureBlueprintsLink)}</li>
      <li><strong>Demonstration &amp; Proof-of-Concept Videos:</strong> ${renderLinkValue(d.demoVideoLink)}</li>
      <li><strong>Academic Papers &amp; Technical Literature:</strong> ${renderLinkValue(d.academicPapersLink)}</li>
      <li><strong>Software Libraries &amp; Datasheets:</strong> ${renderLinkValue(d.librariesDatasheetsLink)}</li>
    </ul>

    <p style="margin-top: 12pt;">${escapeHtml(d.conclusion)}</p>

    ${renderThreeSignatures(
      { role: DEFAULT_SIGNATORIES.technicalLeadRole, name: sig.technicalLeadName },
      { role: DEFAULT_SIGNATORIES.advisorRole, name: sig.advisorName },
      { role: DEFAULT_SIGNATORIES.sdpHeadRole, name: sig.sdpHeadName }
    )}
  `;
}

function renderReport(
  d: ReportData,
  sig: DocumentPayload["signatories"],
  photos: UploadedPhoto[]
): string {
  const cell = (idx: number) => {
    const p = photos[idx];
    if (!p) return `<td><span class="photo-placeholder">Photo ${idx + 1}</span></td>`;
    return `<td>
      <img src="${p.dataUrl}" alt="${escapeHtml(p.caption || `Photo ${idx + 1}`)}" />
      ${p.caption ? `<div class="photo-caption">${escapeHtml(p.caption)}</div>` : ""}
    </td>`;
  };

  return `
    <h1 class="doc-title">REPORT</h1>

    <h2 class="section-heading">1. Event Overview &amp; Key Details</h2>
    <ul class="clean-list">
      <li><strong>Activity / Event Title:</strong> ${escapeHtml(d.activityTitle)}</li>
      <li><strong>Organizing Body / Committee:</strong> ${escapeHtml(d.organizingBody)}</li>
      <li><strong>Date &amp; Time:</strong> ${escapeHtml(d.dateTime)}</li>
      <li><strong>Venue / Platform:</strong> ${escapeHtml(d.venuePlatform)}</li>
      <li><strong>Target Audience / Beneficiaries:</strong> ${escapeHtml(d.targetAudience)}</li>
      <li><strong>Total Participation:</strong> ${escapeHtml(d.totalParticipation)}</li>
    </ul>

    <h2 class="section-heading">2. Resource Persons / Guest Speakers</h2>
    <p class="left">${escapeHtml(d.speakersIntro)}</p>
    ${
      d.speakers && d.speakers.length > 0
        ? `<ul class="clean-list">
            ${d.speakers
              .map(
                (s) =>
                  `<li><strong>${escapeHtml(s.name)}:</strong> ${escapeHtml(s.designationAffiliation)}${
                    s.topic ? ` – ${escapeHtml(s.topic)}` : ""
                  }</li>`
              )
              .join("")}
          </ul>`
        : `<p class="left" style="color:#475569;font-style:italic;">Internal faculty / club-led session.</p>`
    }

    <h2 class="section-heading">3. Objectives of the Event</h2>
    <ul class="clean-list">
      ${d.objectives.map((o) => `<li>${escapeHtml(o)}</li>`).join("")}
    </ul>

    <h2 class="section-heading">4. Detailed Session Summary</h2>
    <ul class="clean-list">
      ${d.sessionSummary
        .map(
          (s) =>
            `<li><strong>${escapeHtml(s.sessionTitle)}:</strong> ${escapeHtml(s.details)}</li>`
        )
        .join("")}
    </ul>

    <h2 class="section-heading">5. Participant Outcomes &amp; Feedback</h2>
    <p class="center" style="margin-bottom: 8pt;">${escapeHtml(d.outcomesSummary)}</p>

    <table class="photo-grid">
      <tbody>
        <tr>${cell(0)}${cell(1)}</tr>
        <tr>${cell(2)}${cell(3)}</tr>
      </tbody>
    </table>

    <h2 class="section-heading">7. Conclusion</h2>
    <p>${escapeHtml(d.conclusion)}</p>

    ${renderThreeSignatures(
      { role: DEFAULT_SIGNATORIES.advisorRole, name: sig.advisorName },
      { role: DEFAULT_SIGNATORIES.sdpHeadRole, name: sig.sdpHeadName },
      { role: DEFAULT_SIGNATORIES.principalRole, name: sig.principalName }
    )}
  `;
}

function renderOptionalPhotos(photos: UploadedPhoto[]): string {
  if (!photos || photos.length === 0) return "";
  const cells = photos.slice(0, 4).map(
    (p, idx) => `<td>
      <img src="${p.dataUrl}" alt="${escapeHtml(p.caption || `Attachment ${idx + 1}`)}" />
      ${p.caption ? `<div class="photo-caption">${escapeHtml(p.caption)}</div>` : ""}
    </td>`
  );
  const rows: string[] = [];
  for (let i = 0; i < cells.length; i += 2) {
    rows.push(`<tr>${cells[i]}${cells[i + 1] ?? ""}</tr>`);
  }
  return `
    <h2 class="section-heading" style="margin-top: 16pt;">Attached Images / Supporting Media</h2>
    <table class="photo-grid">
      <tbody>${rows.join("")}</tbody>
    </table>
  `;
}

export function renderDocumentHtml(
  payload: DocumentPayload,
  options: RenderOptions = {}
): string {
  const baseUrl = normalizeBase(options.assetBaseUrl);
  const info = TEMPLATE_REGISTRY[payload.docType];
  const photos = payload.photos || [];

  let bodyHtml = "";
  switch (payload.docType) {
    case "application":
      bodyHtml = renderApplication(payload.data as ApplicationData) + renderOptionalPhotos(photos);
      break;
    case "budget_utilization":
      bodyHtml =
        renderBudgetUtilization(payload.data as BudgetUtilizationData, payload.signatories) +
        renderOptionalPhotos(photos);
      break;
    case "closing_meeting":
      bodyHtml =
        renderClosingMeeting(payload.data as ClosingMeetingData) + renderOptionalPhotos(photos);
      break;
    case "feedback_form":
      bodyHtml =
        renderFeedbackForm(payload.data as FeedbackFormData) + renderOptionalPhotos(photos);
      break;
    case "notice":
      bodyHtml =
        renderNotice(payload.data as NoticeData, payload.signatories) + renderOptionalPhotos(photos);
      break;
    case "project_proposal":
      bodyHtml = renderProjectProposal(
        payload.data as ProjectProposalData,
        payload.signatories,
        photos
      );
      break;
    case "report":
      bodyHtml = renderReport(payload.data as ReportData, payload.signatories, photos);
      break;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(info.titleText)} - ${escapeHtml(CLUB_NAME)}</title>
  <base href="${escapeHtml(baseUrl)}" />
  <style>${DOCUMENT_CSS}</style>
</head>
<body>
  <main class="sheet">
    ${renderMasthead(payload, baseUrl)}
    ${bodyHtml}
  </main>
</body>
</html>`;
}
