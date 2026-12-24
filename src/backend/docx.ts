import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import JSZip from "jszip";
import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  PageOrientation,
  Paragraph,
  ShadingType,
  TabStopType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";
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
} from "@/lib/schemas";
import { formatDateShort, formatINR } from "@/lib/utils";
import { scaleToMaxWidth, type ProcessedImage } from "@/services/imagePipeline";

const FONT = "Arial";
const CONTENT_W = 9029; // A4 (11909 twips) - 2 x 1-inch margins (1440 twips each)
const THIN_BORDER = { style: BorderStyle.SINGLE, size: 8, color: "000000" };

const ALL_BORDERS = {
  top: THIN_BORDER,
  bottom: THIN_BORDER,
  left: THIN_BORDER,
  right: THIN_BORDER,
};

function dxa(pct: number): number {
  return Math.round((CONTENT_W * pct) / 100);
}

function p(
  text: string,
  opts: {
    bold?: boolean;
    size?: number;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    before?: number;
    after?: number;
    color?: string;
    keepNext?: boolean;
  } = {}
): Paragraph {
  return new Paragraph({
    alignment: opts.align ?? AlignmentType.JUSTIFIED,
    keepNext: opts.keepNext,
    spacing: { before: opts.before ?? 0, after: opts.after ?? 120, line: 276 },
    children: [
      new TextRun({
        text,
        bold: opts.bold,
        font: FONT,
        size: opts.size ?? 22, // 11pt exact template default
        color: opts.color,
      }),
    ],
  });
}

function heading(text: string): Paragraph {
  return p(text, {
    bold: true,
    size: 22, // 11pt bold exact template heading size
    align: AlignmentType.LEFT,
    before: 240,
    after: 100,
    keepNext: true,
  });
}

function title(text: string): Paragraph {
  return p(text, {
    bold: true,
    size: 24, // 12pt bold exact template title size
    align: AlignmentType.CENTER,
    before: 120,
    after: 240,
    keepNext: true,
  });
}

function bullet(label: string | null, text: string, level = 0): Paragraph {
  const children: TextRun[] = [];
  if (label) {
    children.push(new TextRun({ text: label, bold: true, font: FONT, size: 22 }));
  }
  children.push(new TextRun({ text, font: FONT, size: 22 }));
  return new Paragraph({
    bullet: { level },
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 80, line: 276 },
    children,
  });
}

function cell(
  text: string,
  opts: {
    width?: number;
    bold?: boolean;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    shade?: boolean;
    colSpan?: number;
    rowSpan?: number;
    minHeight?: number;
  } = {}
): TableCell {
  return new TableCell({
    width: opts.width ? { size: dxa(opts.width), type: WidthType.DXA } : undefined,
    columnSpan: opts.colSpan,
    rowSpan: opts.rowSpan,
    verticalAlign: VerticalAlign.CENTER,
    borders: ALL_BORDERS,
    margins: { top: 80, bottom: 80, left: 100, right: 100 },
    shading: opts.shade ? { type: ShadingType.CLEAR, fill: "F3F4F6" } : undefined,
    children: [
      new Paragraph({
        alignment: opts.align ?? AlignmentType.LEFT,
        spacing: {
          before: opts.minHeight ? opts.minHeight / 2 : 0,
          after: opts.minHeight ? opts.minHeight / 2 : 0,
        },
        children: [
          new TextRun({
            text,
            bold: opts.bold,
            font: FONT,
            size: 20,
          }),
        ],
      }),
    ],
  });
}

async function buildMasthead(payload: DocumentPayload): Promise<Table> {
  const info = TEMPLATE_REGISTRY[payload.docType];
  const aySem = [payload.header.academicYear, payload.header.semester]
    .filter(Boolean)
    .join(", ");
  const dateDisplay = formatDateShort(payload.header.date);

  let dpesBuf: Buffer | null = null;
  let naacBuf: Buffer | null = null;
  try {
    dpesBuf = await readFile(join(process.cwd(), "public", "template-assets", "dpes-logo.png"));
  } catch { /* ignore */ }
  try {
    naacBuf = await readFile(join(process.cwd(), "public", "template-assets", "naac-badge.jpg"));
  } catch { /* ignore */ }

  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [dxa(23), dxa(27), dxa(26), dxa(24)],
    borders: ALL_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: dxa(23), type: WidthType.DXA },
            rowSpan: 4,
            verticalAlign: VerticalAlign.CENTER,
            borders: ALL_BORDERS,
            margins: { top: 60, bottom: 60, left: 60, right: 60 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: dpesBuf
                  ? [
                      new ImageRun({
                        data: dpesBuf,
                        transformation: { width: 96, height: 78 },
                        type: "png",
                      }),
                    ]
                  : [new TextRun({ text: "DPES", bold: true, font: FONT })],
              }),
            ],
          }),
          new TableCell({
            width: { size: dxa(53), type: WidthType.DXA },
            columnSpan: 2,
            verticalAlign: VerticalAlign.CENTER,
            borders: ALL_BORDERS,
            margins: { top: 60, bottom: 60, left: 80, right: 80 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: COLLEGE_SOCIETY,
                    bold: true,
                    color: "CC4125",
                    font: FONT,
                    size: 19,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: dxa(24), type: WidthType.DXA },
            rowSpan: 4,
            verticalAlign: VerticalAlign.CENTER,
            borders: ALL_BORDERS,
            margins: { top: 60, bottom: 60, left: 60, right: 60 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: naacBuf
                  ? [
                      new ImageRun({
                        data: naacBuf,
                        transformation: { width: 96, height: 68 },
                        type: "jpg",
                      }),
                    ]
                  : [new TextRun({ text: "NAAC A+", bold: true, font: FONT })],
              }),
            ],
          }),
        ],
      }),
      new TableRow({
        children: [
          new TableCell({
            columnSpan: 2,
            verticalAlign: VerticalAlign.CENTER,
            borders: ALL_BORDERS,
            margins: { top: 60, bottom: 60, left: 80, right: 80 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: COLLEGE_NAME,
                    bold: true,
                    font: FONT,
                    size: 18,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      new TableRow({
        children: [
          cell(CLUB_NAME, { width: 27, align: AlignmentType.CENTER }),
          cell(aySem, { width: 26, align: AlignmentType.CENTER }),
        ],
      }),
      new TableRow({
        children: [
          cell(info.mastheadLabel, { width: 27, align: AlignmentType.CENTER }),
          cell(`Date: ${dateDisplay}`, { width: 26, align: AlignmentType.CENTER }),
        ],
      }),
    ],
  });
}

function buildSignatures(
  items: Array<{ role: string; name: string }>,
  sizePt = 10
): Paragraph[] {
  const halfPt = sizePt * 2;
  // Pure tab-stopped paragraphs — NO table element, so ZERO boxes or dotted gridlines in Word!
  if (items.length === 2) {
    const tabStops = [
      { type: TabStopType.CENTER, position: Math.round(CONTENT_W * 0.25) },
      { type: TabStopType.CENTER, position: Math.round(CONTENT_W * 0.75) },
    ];
    return [
      new Paragraph({ spacing: { before: 1200, after: 400 }, children: [] }),
      new Paragraph({
        alignment: AlignmentType.LEFT,
        tabStops,
        spacing: { after: 40, line: 276 },
        children: [
          new TextRun({ text: `\t${items[0].role}\t${items[1].role}`, bold: true, font: FONT, size: halfPt }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.LEFT,
        tabStops,
        spacing: { after: 0, line: 276 },
        children: [
          new TextRun({ text: `\t${items[0].name}\t${items[1].name}`, font: FONT, size: halfPt }),
        ],
      }),
    ];
  }

  // 3-signature layout (Left, Center, Right across exact printable width)
  const tabStops = [
    { type: TabStopType.CENTER, position: Math.round(CONTENT_W * 0.5) },
    { type: TabStopType.RIGHT, position: CONTENT_W },
  ];
  return [
    new Paragraph({ spacing: { before: 1200, after: 400 }, children: [] }),
    new Paragraph({
      alignment: AlignmentType.LEFT,
      tabStops,
      spacing: { after: 40, line: 276 },
      children: [
        new TextRun({
          text: `${items[0].role}\t${items[1].role}\t${items[2].role}`,
          bold: true,
          font: FONT,
          size: halfPt,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.LEFT,
      tabStops,
      spacing: { after: 0, line: 276 },
      children: [
        new TextRun({
          text: `${items[0].name}\t${items[1].name}\t${items[2].name}`,
          font: FONT,
          size: halfPt,
        }),
      ],
    }),
  ];
}

function buildApplication(d: ApplicationData): (Paragraph | Table)[] {
  return [
    title("APPLICATION"),
    p("To,", { bold: true, align: AlignmentType.LEFT, after: 40 }),
    p(`${d.recipientDesignation}${d.recipientDesignation ? "," : ""}`, { align: AlignmentType.LEFT, after: 20 }),
    p(`${d.institutionName}${d.institutionName ? "," : ""}`, { align: AlignmentType.LEFT, after: 20 }),
    p(`${d.cityState}${d.cityState && !d.cityState.endsWith(".") ? "." : ""}`, { align: AlignmentType.LEFT, after: 180 }),
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { after: 180 },
      children: [
        new TextRun({ text: "Subject: ", bold: true, font: FONT, size: 21 }),
        new TextRun({ text: d.subject, font: FONT, size: 21 }),
      ],
    }),
    p(d.salutation, { align: AlignmentType.LEFT, after: 140 }),
    p(d.openingParagraph, { after: 140 }),
    p(d.detailsIntro, { after: 80 }),
    bullet("Target Audience: ", d.targetAudience),
    bullet("Expected Attendance: ", d.expectedAttendance),
    bullet("Venue: ", d.venue),
    bullet("Estimated Budget: ", d.estimatedBudget),
    p(d.closingParagraph, { before: 140, after: 200 }),
    p("Thanking you.", { align: AlignmentType.LEFT, after: 220 }),
    p("Yours sincerely,", { align: AlignmentType.LEFT, after: 320 }),
    p(d.applicantName || "[Applicant Name / Coordinator Name]", { bold: true, align: AlignmentType.LEFT, after: 20 }),
    p(d.applicantDesignation, { align: AlignmentType.LEFT, after: 20 }),
    p(d.applicantDepartment, { align: AlignmentType.LEFT, after: 0 }),
  ];
}

function buildBudgetUtilization(
  d: BudgetUtilizationData,
  sig: DocumentPayload["signatories"]
): (Paragraph | Table)[] {
  const total = d.items.reduce((sum, item) => sum + (Number(item.utilization) || 0), 0);

  return [
    title("BUDGET UTILIZATION & EXPENSE RECORD"),
    heading("Executive Summary"),
    p(d.executiveSummary),
    heading("Budget Breakdown & Utilization"),
    new Table({
      width: { size: CONTENT_W, type: WidthType.DXA },
      borders: ALL_BORDERS,
      rows: [
        new TableRow({
          children: [
            cell("Sr.", { width: 8, bold: true, align: AlignmentType.CENTER, shade: true }),
            cell("Item / Expense Description", { width: 44, bold: true, shade: true }),
            cell("Utilization (₹)", { width: 20, bold: true, align: AlignmentType.RIGHT, shade: true }),
            cell("Bill / Receipt Link", { width: 28, bold: true, shade: true }),
          ],
        }),
        ...d.items.map(
          (item, i) =>
            new TableRow({
              children: [
                cell(String(i + 1), { width: 8, align: AlignmentType.CENTER }),
                cell(item.description, { width: 44 }),
                cell(formatINR(item.utilization), { width: 20, align: AlignmentType.RIGHT }),
                cell(item.receiptLink, { width: 28 }),
              ],
            })
        ),
        new TableRow({
          children: [
            cell("Total Expenditure", { colSpan: 3, bold: true, align: AlignmentType.RIGHT, shade: true }),
            cell(`₹ ${formatINR(total)}`, { bold: true, align: AlignmentType.RIGHT, shade: true }),
          ],
        }),
      ],
    }),
    heading("Bill & Receipt Documentation"),
    p(
      "All physical receipts have been submitted to the department office. Digital copies, invoices, and payment references are archived in the drive folder below for audit compliance:"
    ),
    bullet("Digital Receipts Folder: ", d.digitalReceiptsFolder),
    bullet("Verification Status: ", d.verificationStatus),
    heading("Key Outcomes & Event Summary"),
    bullet("Participant Reach: ", d.participantReach),
    bullet("Financial Efficiency: ", d.financialEfficiency),
    bullet("Project Deliverables: ", d.projectDeliverables),
    ...buildSignatures([
      { role: DEFAULT_SIGNATORIES.advisorRole, name: sig.advisorName },
      { role: DEFAULT_SIGNATORIES.sdpHeadRole, name: sig.sdpHeadName },
    ]),
  ];
}

function kvLine(label: string, value: string): Paragraph {
  return new Paragraph({
    spacing: { after: 50, line: 276 },
    children: [
      new TextRun({ text: `${label} `, bold: true, font: FONT, size: 21 }),
      new TextRun({ text: value, font: FONT, size: 21 }),
    ],
  });
}

function buildClosingMeeting(d: ClosingMeetingData): (Paragraph | Table)[] {
  const rows = [...(d.attendance || [])];
  while (rows.length < 5) rows.push({ name: "", designation: "" });

  return [
    title("CLOSING MEETING REPORT"),
    kvLine("Date of Meeting:", formatDateShort(d.dateOfMeeting)),
    kvLine("Event Title:", d.eventTitle),
    kvLine("Organized By:", d.organizedBy),
    kvLine("Event Date(s):", d.eventDates),
    kvLine("Venue / Platform:", d.venue),
    kvLine("Faculty Coordinator(s):", d.facultyCoordinators),
    kvLine("Student Coordinator(s):", d.studentCoordinators),
    kvLine("Target Audience / Domain:", d.targetAudience),
    heading("Brief description of the event"),
    p(d.briefDescription),
    heading("Event Summary"),
    p(`Starting Time of Event: ${d.startTime}`, { align: AlignmentType.LEFT, after: 30 }),
    p(`End Time of Event: ${d.endTime}`, { align: AlignmentType.LEFT, after: 30 }),
    p(`Total Duration of Event: ${d.totalDuration}`, { align: AlignmentType.LEFT, after: 30 }),
    p(`Number of participants: ${d.numberOfParticipants}`, { align: AlignmentType.LEFT, after: 80 }),
    heading("Challenges Faced During Conduction"),
    ...d.challengesFaced.map((c) => bullet(null, c)),
    heading("Suggestions & Recommendations from organizing team members"),
    ...d.teamSuggestions.map((s) => bullet(null, s)),
    heading("Suggestions & Recommendations from Management"),
    ...d.managementSuggestions.map((s) => bullet(null, s)),
    heading("Closing Meeting Attendance"),
    new Table({
      width: { size: CONTENT_W, type: WidthType.DXA },
      borders: ALL_BORDERS,
      rows: [
        new TableRow({
          children: [
            cell("Sr. No", { width: 10, bold: true, align: AlignmentType.CENTER, shade: true }),
            cell("Name of Faculty", { width: 40, bold: true, shade: true }),
            cell("Designation", { width: 28, bold: true, shade: true }),
            cell("Sign", { width: 22, bold: true, align: AlignmentType.CENTER, shade: true }),
          ],
        }),
        ...rows.map(
          (r, i) =>
            new TableRow({
              children: [
                cell(String(i + 1), { width: 10, align: AlignmentType.CENTER, minHeight: 160 }),
                cell(r.name, { width: 40, minHeight: 160 }),
                cell(r.designation, { width: 28, minHeight: 160 }),
                cell("", { width: 22, minHeight: 160 }),
              ],
            })
        ),
      ],
    }),
  ];
}

function buildFeedbackForm(d: FeedbackFormData): (Paragraph | Table)[] {
  const scales =
    d.scaleLabels && d.scaleLabels.length > 0
      ? d.scaleLabels
      : ["Excellent", "Good", "Fair", "Satisfactory", "Poor"];
  const criteria = d.criteria || [];
  const scaleWidth = Math.floor(58 / scales.length);

  const blocks: (Paragraph | Table)[] = [
    title("FEEDBACK FORM"),
  ];

  if (d.formTitle) {
    blocks.push(
      p(d.formTitle, { align: AlignmentType.CENTER, size: 22, after: 280 })
    );
  }

  blocks.push(
    new Table({
      width: { size: CONTENT_W, type: WidthType.DXA },
      borders: ALL_BORDERS,
      rows: [
        new TableRow({
          children: [
            cell("", { width: 7, bold: true, align: AlignmentType.CENTER, shade: true }),
            cell("", { width: 35, bold: true, shade: true }),
            ...scales.map((label) =>
              cell(label, {
                width: scaleWidth,
                bold: true,
                align: AlignmentType.CENTER,
                shade: true,
              })
            ),
          ],
        }),
        ...criteria.map(
          (row, idx) =>
            new TableRow({
              children: [
                cell(String(idx + 1), {
                  width: 7,
                  align: AlignmentType.CENTER,
                  minHeight: 200,
                }),
                cell(row.label, { width: 35, minHeight: 200 }),
                ...scales.map((label) =>
                  cell(
                    row.selectedRating && row.selectedRating === label ? "✓" : "",
                    {
                      width: scaleWidth,
                      bold: true,
                      align: AlignmentType.CENTER,
                      minHeight: 200,
                    }
                  )
                ),
              ],
            })
        ),
      ],
    }),
    heading("Comments & Suggestions"),
    p(d.commentsPrompt, { align: AlignmentType.LEFT, after: 160 })
  );

  if (d.commentsText?.trim()) {
    blocks.push(p(d.commentsText, { align: AlignmentType.LEFT, after: 200 }));
  } else {
    for (let i = 0; i < 3; i++) {
      blocks.push(
        new Paragraph({
          spacing: { before: 240, after: 80 },
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
          },
          children: [new TextRun({ text: "", font: FONT, size: 21 })],
        })
      );
    }
  }

  return blocks;
}

function buildNotice(
  d: NoticeData,
  sig: DocumentPayload["signatories"]
): (Paragraph | Table)[] {
  return [
    title("NOTICE"),
    kvLine("Date:", formatDateShort(d.date)),
    kvLine("To:", d.audience),
    kvLine("Subject:", d.subject),
    new Paragraph({ spacing: { after: 280 }, children: [] }),
    ...d.bodyParagraphs.map((para) => p(para, { after: 160 })),
    new Paragraph({ spacing: { after: 600 }, children: [] }),
    ...buildSignatures([
      { role: DEFAULT_SIGNATORIES.advisorRole, name: sig.advisorName },
      { role: DEFAULT_SIGNATORIES.sdpHeadRole, name: sig.sdpHeadName },
      { role: DEFAULT_SIGNATORIES.principalRole, name: sig.principalName },
    ]),
  ];
}

function buildProjectProposal(
  d: ProjectProposalData,
  sig: DocumentPayload["signatories"]
): (Paragraph | Table)[] {
  return [
    title("Project Proposal"),
    heading("Overview"),
    p(d.overview),
    heading("1. Executive Summary & Project Classification"),
    bullet("Project Title: ", d.projectTitle),
    bullet("Track / Domain: ", d.trackDomain),
    bullet("Technical Lead(s): ", d.technicalLeads),
    bullet("Core Team Members: ", d.coreTeamMembers),
    bullet("Proposed Duration: ", d.proposedDuration),
    bullet("Faculty Mentor / Guide: ", d.facultyMentor),
    heading("2. Technical Concept & System Architecture"),
    bullet("Concept Idea: ", d.conceptIdea),
    bullet("Problem Statement & Novelty: ", d.problemStatementNovelty),
    bullet("Tech Stack & Implementation Strategy: ", ""),
    bullet("Hardware / Microcontrollers: ", d.hardwareMicrocontrollers, 1),
    bullet("Software / Frameworks: ", d.softwareFrameworks, 1),
    bullet("Compute & Services: ", d.computeServices, 1),
    heading("3. Resource Requirements & Financial Budget"),
    p(
      "The itemized budgetary breakdown and component requirements for physical hardware, electronic modules, and software services are detailed below:"
    ),
    new Table({
      width: { size: CONTENT_W, type: WidthType.DXA },
      borders: ALL_BORDERS,
      rows: [
        new TableRow({
          children: [
            cell("Component / Resource Description", { width: 48, bold: true, shade: true }),
            cell("Quantity", { width: 14, bold: true, align: AlignmentType.CENTER, shade: true }),
            cell("Est. Unit Cost (₹)", { width: 19, bold: true, align: AlignmentType.RIGHT, shade: true }),
            cell("Total Cost (₹)", { width: 19, bold: true, align: AlignmentType.RIGHT, shade: true }),
          ],
        }),
        ...d.budgetItems.map(
          (b) =>
            new TableRow({
              children: [
                cell(b.description, { width: 48 }),
                cell(b.quantity, { width: 14, align: AlignmentType.CENTER }),
                cell(b.unitCost, { width: 19, align: AlignmentType.RIGHT }),
                cell(b.totalCost, { width: 19, align: AlignmentType.RIGHT }),
              ],
            })
        ),
        new TableRow({
          children: [
            cell("Total Project Financial Request", { width: 48, bold: true, shade: true }),
            cell("Estimated Total Budget:", { colSpan: 2, bold: true, align: AlignmentType.RIGHT, shade: true }),
            cell(d.totalFinancialRequest, { width: 19, bold: true, align: AlignmentType.RIGHT, shade: true }),
          ],
        }),
      ],
    }),
    new Paragraph({ spacing: { after: 80 }, children: [] }),
    bullet("Hardware / Software Sourcing Strategy: ", d.sourcingStrategy),
    bullet("Laboratory Access & Service Requests: ", d.labAccessRequests),
    heading("4. Project Timeline & Delivery Commitments"),
    bullet("30-Day Sprint Commitment & Vetting Protocol: ", d.sprintCommitment),
    bullet("Key Milestones: ", ""),
    ...d.milestones.map((m) => bullet(`${m.phase}: `, m.description, 1)),
    heading("5. Visual Diagrams & System Schematics"),
    bullet("System Architecture Diagram: ", d.architectureDiagramNote),
    bullet("Circuit Schematic & Wiring Diagram: ", d.circuitSchematicNote),
    bullet("Physical Prototype / CAD Visuals: ", d.prototypeVisualsNote),
    heading("6. References & External Resources"),
    bullet("System Architecture & Visual Blueprints: ", d.architectureBlueprintsLink || "Not provided"),
    bullet("Demonstration & Proof-of-Concept Videos: ", d.demoVideoLink || "Not provided"),
    bullet("Academic Papers & Technical Literature: ", d.academicPapersLink || "Not provided"),
    bullet("Software Libraries & Datasheets: ", d.librariesDatasheetsLink || "Not provided"),
    p(d.conclusion, { before: 140 }),
    ...buildSignatures(
      [
        { role: DEFAULT_SIGNATORIES.technicalLeadRole, name: sig.technicalLeadName },
        { role: DEFAULT_SIGNATORIES.advisorRole, name: sig.advisorName },
        { role: DEFAULT_SIGNATORIES.sdpHeadRole, name: sig.sdpHeadName },
      ],
      9 // Exact 9pt signature font size in Project Proposal template
    ),
  ];
}

function buildPhotoCell(
  img: ProcessedImage | undefined,
  caption: string | undefined,
  index: number
): TableCell {
  if (!img) {
    return new TableCell({
      width: { size: dxa(50), type: WidthType.DXA },
      borders: ALL_BORDERS,
      verticalAlign: VerticalAlign.CENTER,
      margins: { top: 480, bottom: 480, left: 100, right: 100 },
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({ text: `Photo ${index + 1}`, bold: true, font: FONT, size: 20, color: "64748B" }),
          ],
        }),
      ],
    });
  }
  const { width, height } = scaleToMaxWidth(img.width, img.height, 210);
  const children: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new ImageRun({
          data: img.buffer,
          transformation: { width, height },
          type: img.mime === "image/png" ? "png" : "jpg",
        } as ConstructorParameters<typeof ImageRun>[0]),
      ],
    }),
  ];
  if (caption) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 40 },
        children: [new TextRun({ text: caption, font: FONT, size: 17, color: "334155" })],
      })
    );
  }
  return new TableCell({
    width: { size: dxa(50), type: WidthType.DXA },
    borders: ALL_BORDERS,
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 80, bottom: 80, left: 80, right: 80 },
    children,
  });
}

function buildReport(
  d: ReportData,
  sig: DocumentPayload["signatories"],
  images: ProcessedImage[],
  captions: string[]
): (Paragraph | Table)[] {
  return [
    title("REPORT"),
    heading("1. Event Overview & Key Details"),
    bullet("Activity / Event Title: ", d.activityTitle),
    bullet("Organizing Body / Committee: ", d.organizingBody),
    bullet("Date & Time: ", d.dateTime),
    bullet("Venue / Platform: ", d.venuePlatform),
    bullet("Target Audience / Beneficiaries: ", d.targetAudience),
    bullet("Total Participation: ", d.totalParticipation),
    heading("2. Resource Persons / Guest Speakers"),
    p(d.speakersIntro, { align: AlignmentType.LEFT, after: 60 }),
    ...(d.speakers && d.speakers.length > 0
      ? d.speakers.map((s) =>
          bullet(`${s.name}: `, `${s.designationAffiliation}${s.topic ? ` – ${s.topic}` : ""}`)
        )
      : [p("Internal faculty / club-led session.", { align: AlignmentType.LEFT, color: "475569" })]),
    heading("3. Objectives of the Event"),
    ...d.objectives.map((o) => bullet(null, o)),
    heading("4. Detailed Session Summary"),
    ...d.sessionSummary.map((s) => bullet(`${s.sessionTitle}: `, s.details)),
    heading("5. Participant Outcomes & Feedback"),
    p(d.outcomesSummary, { align: AlignmentType.CENTER, after: 120 }),
    new Table({
      width: { size: CONTENT_W, type: WidthType.DXA },
      borders: ALL_BORDERS,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            buildPhotoCell(images[0], captions[0], 0),
            buildPhotoCell(images[1], captions[1], 1),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            buildPhotoCell(images[2], captions[2], 2),
            buildPhotoCell(images[3], captions[3], 3),
          ],
        }),
      ],
    }),
    heading("7. Conclusion"),
    p(d.conclusion),
    ...buildSignatures([
      { role: DEFAULT_SIGNATORIES.advisorRole, name: sig.advisorName },
      { role: DEFAULT_SIGNATORIES.sdpHeadRole, name: sig.sdpHeadName },
      { role: DEFAULT_SIGNATORIES.principalRole, name: sig.principalName },
    ]),
  ];
}

function buildOptionalPhotoSection(
  images: ProcessedImage[],
  captions: string[]
): (Paragraph | Table)[] {
  if (!images || images.length === 0) return [];
  const slice = images.slice(0, 4);
  const rows: TableRow[] = [];
  for (let i = 0; i < slice.length; i += 2) {
    const cells: TableCell[] = [buildPhotoCell(slice[i], captions[i], i)];
    if (slice[i + 1]) {
      cells.push(buildPhotoCell(slice[i + 1], captions[i + 1], i + 1));
    }
    rows.push(new TableRow({ cantSplit: true, children: cells }));
  }
  return [
    heading("Attached Images / Supporting Media"),
    new Table({
      width: { size: CONTENT_W, type: WidthType.DXA },
      borders: ALL_BORDERS,
      rows,
    }),
  ];
}

export async function buildDocx(
  payload: DocumentPayload,
  images: ProcessedImage[] = []
): Promise<Buffer> {
  const masthead = await buildMasthead(payload);
  const captions = (payload.photos || []).map((ph) => ph.caption);

  let body: (Paragraph | Table)[] = [];
  switch (payload.docType) {
    case "application":
      body = [
        ...buildApplication(payload.data as ApplicationData),
        ...buildOptionalPhotoSection(images, captions),
      ];
      break;
    case "budget_utilization":
      body = [
        ...buildBudgetUtilization(payload.data as BudgetUtilizationData, payload.signatories),
        ...buildOptionalPhotoSection(images, captions),
      ];
      break;
    case "closing_meeting":
      body = [
        ...buildClosingMeeting(payload.data as ClosingMeetingData),
        ...buildOptionalPhotoSection(images, captions),
      ];
      break;
    case "feedback_form":
      body = [
        ...buildFeedbackForm(payload.data as FeedbackFormData),
        ...buildOptionalPhotoSection(images, captions),
      ];
      break;
    case "notice":
      body = [
        ...buildNotice(payload.data as NoticeData, payload.signatories),
        ...buildOptionalPhotoSection(images, captions),
      ];
      break;
    case "project_proposal":
      body = [
        ...buildProjectProposal(payload.data as ProjectProposalData, payload.signatories),
        ...buildOptionalPhotoSection(images, captions),
      ];
      break;
    case "report":
      body = buildReport(payload.data as ReportData, payload.signatories, images, captions);
      break;
  }

  const doc = new Document({
    creator: "AutoDraft - AI & ML Club, DPCOE",
    title: TEMPLATE_REGISTRY[payload.docType].titleText,
    styles: {
      default: {
        document: {
          run: { font: FONT, size: 22 }, // 11pt exact default
          paragraph: { spacing: { line: 276 } },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              orientation: PageOrientation.PORTRAIT,
              width: 11909,
              height: 16834,
            },
            margin: {
              top: 1440,
              bottom: 1440,
              left: 1440,
              right: 1440,
              header: 720,
              footer: 720,
            },
          },
        },
        children: [
          masthead,
          new Paragraph({ spacing: { after: 140 }, children: [] }),
          ...body,
        ],
      },
    ],
  });

  const rawBuf = Buffer.from(await Packer.toBuffer(doc));

  // Ensure every <wp:docPr id="..."> is unique (Microsoft Word flags duplicate IDs as unreadable content)
  try {
    const zip = await JSZip.loadAsync(rawBuf);
    const docXmlFile = zip.file("word/document.xml");
    if (docXmlFile) {
      const xml = await docXmlFile.async("string");
      let seq = 0;
      const fixedXml = xml.replace(/<wp:docPr\b([^>]*?)id="\d+"/g, (_m, pre) => {
        seq += 1;
        return `<wp:docPr${pre}id="${seq}"`;
      });
      if (seq > 0) {
        zip.file("word/document.xml", fixedXml);
        return Buffer.from(await zip.generateAsync({ type: "nodebuffer" }));
      }
    }
  } catch {
    // Return raw buffer if post-processing fails
  }
  return rawBuf;
}
