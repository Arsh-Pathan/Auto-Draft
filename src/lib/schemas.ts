import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";
import type { DocType } from "./constants";

/* ── Shared header / signatory metadata ── */
export const DocumentHeaderSchema = z.object({
  academicYear: z.string().default("A.Y. 2026-27"),
  semester: z.string().default("SEM-II"),
  date: z.string().default(""),
});

export const SignatoriesSchema = z.object({
  advisorName: z.string().default("Prof. Yugashree Pawar"),
  sdpHeadName: z.string().default("Dr. Vishvas Kalunge / Prof. Sandip Kale"),
  principalName: z.string().default("Dr. Abhijit Dandavate"),
  technicalLeadName: z.string().default("Mr. Arsh Pathan / Miss. Vedika Pathode"),
});

/* ── 1. Application Template ── */
export const ApplicationDataSchema = z.object({
  filename: z.string().describe("Suggested concise filename without extension, e.g. AIML_Application_Workshop_Permission"),
  recipientDesignation: z.string().describe("e.g., The Principal / Head of Department"),
  institutionName: z.string().describe("e.g., Dhole Patil College of Engineering"),
  cityState: z.string().describe("e.g., Pune, Maharashtra"),
  subject: z.string().describe("Brief formal subject line"),
  salutation: z.string().default("Respected Sir/Madam,"),
  openingParagraph: z.string().describe("Formal opening paragraph requesting approval/support on behalf of AI & ML Club"),
  detailsIntro: z.string().default("The key objectives and details of the proposed activity are outlined below:"),
  targetAudience: z.string(),
  expectedAttendance: z.string(),
  venue: z.string(),
  estimatedBudget: z.string(),
  closingParagraph: z.string().default("We kindly request you to grant us permission to organize this activity and provide the necessary facilities and support."),
  applicantName: z.string(),
  applicantDesignation: z.string().describe("e.g., Student Lead, AI & ML Club"),
  applicantDepartment: z.string().describe("e.g., Department of AI & ML, DPCOE"),
  includePhotoIndices: z.array(z.number()).optional().describe("0-based indices of uploaded photos worth including in the document (empty [] if none are relevant)"),
  suggestedCaptions: z.array(z.string()).optional().describe("Optional short captions for uploaded photos, in order"),
});

/* ── 2. Budget Utilization Template ── */
export const BudgetItemSchema = z.object({
  description: z.string(),
  utilization: z.number().describe("Actual amount spent in INR as a number"),
  receiptLink: z.string().describe("Link to receipt or invoice number"),
});

export const BudgetUtilizationDataSchema = z.object({
  filename: z.string().describe("Suggested concise filename without extension"),
  eventTitle: z.string(),
  eventDate: z.string(),
  executiveSummary: z.string(),
  items: z.array(BudgetItemSchema).min(1),
  digitalReceiptsFolder: z.string().default("[Insert Google Drive Link to Uploaded Bills / Invoices]"),
  verificationStatus: z.string().default("Pending"),
  participantReach: z.string(),
  financialEfficiency: z.string(),
  projectDeliverables: z.string(),
  includePhotoIndices: z.array(z.number()).optional().describe("0-based indices of uploaded photos worth including (empty [] if none are relevant)"),
  suggestedCaptions: z.array(z.string()).optional().describe("Optional short captions for uploaded photos, in order"),
});

/* ── 3. Closing Meeting Report Template ── */
export const AttendanceRowSchema = z.object({
  name: z.string(),
  designation: z.string(),
});

export const ClosingMeetingDataSchema = z.object({
  filename: z.string().describe("Suggested concise filename without extension"),
  dateOfMeeting: z.string(),
  eventTitle: z.string(),
  organizedBy: z.string().default("AI & ML Club"),
  eventDates: z.string(),
  venue: z.string(),
  facultyCoordinators: z.string(),
  studentCoordinators: z.string(),
  targetAudience: z.string(),
  briefDescription: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  totalDuration: z.string(),
  numberOfParticipants: z.string(),
  challengesFaced: z.array(z.string()).min(1),
  teamSuggestions: z.array(z.string()).min(1),
  managementSuggestions: z.array(z.string()).min(1),
  attendance: z.array(AttendanceRowSchema).default([]),
  includePhotoIndices: z.array(z.number()).optional().describe("0-based indices of uploaded photos worth including (empty [] if none are relevant)"),
  suggestedCaptions: z.array(z.string()).optional().describe("Optional short captions for uploaded photos, in order"),
});

/* ── 4. Feedback Form Template ── */
export const FeedbackCriteriaRowSchema = z.object({
  label: z.string(),
  selectedRating: z
    .enum(["", "Excellent", "Good", "Fair", "Satisfactory", "Poor"])
    .default(""),
});

export const FeedbackFormDataSchema = z.object({
  filename: z.string().describe("Suggested concise filename without extension"),
  formTitle: z.string().default("[Title of feedback form]."),
  scaleLabels: z
    .array(z.string())
    .default(["Excellent", "Good", "Fair", "Satisfactory", "Poor"]),
  criteria: z
    .array(FeedbackCriteriaRowSchema)
    .min(1)
    .default([
      { label: "Quality of session", selectedRating: "" },
      { label: "Content delivery", selectedRating: "" },
      { label: "Relevance in the current scenario", selectedRating: "" },
      { label: "Interaction of speaker", selectedRating: "" },
      { label: "Overall usefulness of the session", selectedRating: "" },
    ]),
  commentsPrompt: z
    .string()
    .default(
      "Please share any additional feedback, topics of interest, or suggestions for future workshops:"
    ),
  commentsText: z.string().default(""),
  includePhotoIndices: z.array(z.number()).optional().describe("0-based indices of uploaded photos worth including (empty [] if none are relevant)"),
  suggestedCaptions: z.array(z.string()).optional().describe("Optional short captions for uploaded photos, in order"),
});

/* ── 5. Notice Template ── */
export const NoticeDataSchema = z.object({
  filename: z.string().describe("Suggested concise filename without extension"),
  date: z.string(),
  audience: z.string().describe("e.g., All Students & Faculty Members"),
  subject: z.string(),
  bodyParagraphs: z.array(z.string()).min(1),
  includePhotoIndices: z.array(z.number()).optional().describe("0-based indices of uploaded photos worth including (empty [] if none are relevant)"),
  suggestedCaptions: z.array(z.string()).optional().describe("Optional short captions for uploaded photos, in order"),
});

/* ── 6. Project Proposal Template ── */
export const ProposalBudgetItemSchema = z.object({
  description: z.string(),
  quantity: z.string(),
  unitCost: z.string(),
  totalCost: z.string(),
});

export const ProposalMilestoneSchema = z.object({
  phase: z.string().describe("e.g., Day 1–7 (Phase 1)"),
  description: z.string(),
});

export const ProjectProposalDataSchema = z.object({
  filename: z.string().describe("Suggested concise filename without extension"),
  overview: z.string().default(
    "This document serves as a formal technical project proposal submitted by student members of the AI & ML Club at Dhole Patil College of Engineering, Pune. It outlines the system architecture, core engineering objectives, resource requirements, budget breakdown, and execution timeline for official review, evaluation, and endorsement by the faculty advisory board."
  ),
  projectTitle: z.string(),
  trackDomain: z.string(),
  technicalLeads: z.string(),
  coreTeamMembers: z.string(),
  proposedDuration: z.string(),
  facultyMentor: z.string(),
  conceptIdea: z.string(),
  problemStatementNovelty: z.string(),
  hardwareMicrocontrollers: z.string(),
  softwareFrameworks: z.string(),
  computeServices: z.string(),
  budgetItems: z.array(ProposalBudgetItemSchema).min(1),
  totalFinancialRequest: z.string(),
  sourcingStrategy: z.string(),
  labAccessRequests: z.string(),
  sprintCommitment: z.string().default(
    "The technical team commits to completing the core functional working prototype within the stipulated 30-day development window. The project will undergo mid-sprint review at Day 15 and final demonstration vetting by the AI & ML Club technical panel at Day 30."
  ),
  milestones: z.array(ProposalMilestoneSchema).min(1),
  architectureDiagramNote: z.string().default("System Architecture Diagram / Block Diagram"),
  circuitSchematicNote: z.string().default("Circuit Schematic / Electrical Wiring Diagram"),
  prototypeVisualsNote: z.string().default("Physical Prototype / 3D CAD Render"),
  architectureBlueprintsLink: z.string().default(""),
  demoVideoLink: z.string().default(""),
  academicPapersLink: z.string().default(""),
  librariesDatasheetsLink: z.string().default(""),
  conclusion: z.string(),
  includePhotoIndices: z.array(z.number()).optional().describe("0-based indices of uploaded photos worth including (empty [] if none are relevant)"),
  suggestedCaptions: z.array(z.string()).optional().describe("Optional short captions for uploaded photos, in order"),
});

/* ── 7. Report Template ── */
export const SpeakerSchema = z.object({
  name: z.string(),
  designationAffiliation: z.string(),
  topic: z.string(),
});

export const SessionSegmentSchema = z.object({
  sessionTitle: z.string(),
  details: z.string(),
});

export const ReportDataSchema = z.object({
  filename: z.string().describe("Suggested concise filename without extension"),
  activityTitle: z.string(),
  organizingBody: z.string().default("AI & ML Club, DPCOE"),
  dateTime: z.string(),
  venuePlatform: z.string(),
  targetAudience: z.string(),
  totalParticipation: z.string(),
  speakersIntro: z.string().default("Details of invited resource persons, guest speakers, trainers, or event leads:"),
  speakers: z.array(SpeakerSchema).default([]),
  objectives: z.array(z.string()).min(1),
  sessionSummary: z.array(SessionSegmentSchema).min(1),
  outcomesSummary: z.string(),
  conclusion: z.string(),
  includePhotoIndices: z.array(z.number()).optional().describe("0-based indices of uploaded photos worth including (empty [] if none are relevant)"),
  suggestedCaptions: z.array(z.string()).default([]).describe("Optional short captions for uploaded photos, in order"),
});

/* ── Schema Registry ── */
export type ApplicationData = z.infer<typeof ApplicationDataSchema>;
export type BudgetUtilizationData = z.infer<typeof BudgetUtilizationDataSchema>;
export type ClosingMeetingData = z.infer<typeof ClosingMeetingDataSchema>;
export type FeedbackFormData = z.infer<typeof FeedbackFormDataSchema>;
export type NoticeData = z.infer<typeof NoticeDataSchema>;
export type ProjectProposalData = z.infer<typeof ProjectProposalDataSchema>;
export type ReportData = z.infer<typeof ReportDataSchema>;

export type DocumentDataMap = {
  application: ApplicationData;
  budget_utilization: BudgetUtilizationData;
  closing_meeting: ClosingMeetingData;
  feedback_form: FeedbackFormData;
  notice: NoticeData;
  project_proposal: ProjectProposalData;
  report: ReportData;
};

export type AnyDocumentData = DocumentDataMap[DocType];

export const DOC_SCHEMAS: Record<DocType, z.ZodTypeAny> = {
  application: ApplicationDataSchema,
  budget_utilization: BudgetUtilizationDataSchema,
  closing_meeting: ClosingMeetingDataSchema,
  feedback_form: FeedbackFormDataSchema,
  notice: NoticeDataSchema,
  project_proposal: ProjectProposalDataSchema,
  report: ReportDataSchema,
};

export function getGeminiJsonSchema(docType: DocType): Record<string, unknown> {
  const zodSchema = DOC_SCHEMAS[docType];
  const raw = zodToJsonSchema(zodSchema, { target: "openApi3" }) as Record<string, unknown>;
  delete raw.$schema;
  return raw;
}

export interface UploadedPhoto {
  id: string;
  name: string;
  mime: string;
  dataUrl: string;
  caption: string;
}

export interface DocumentPayload<T extends DocType = DocType> {
  docType: T;
  header: z.infer<typeof DocumentHeaderSchema>;
  signatories: z.infer<typeof SignatoriesSchema>;
  data: DocumentDataMap[T];
  photos?: UploadedPhoto[];
}
