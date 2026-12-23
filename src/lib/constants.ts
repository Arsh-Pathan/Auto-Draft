export const COLLEGE_SOCIETY = "DHOLE PATIL EDUCATION SOCIETY’s";
export const COLLEGE_NAME = "DHOLE PATIL COLLEGE OF ENGINEERING";
export const CLUB_NAME = "AI & ML CLUB";
export const CLUB_DISPLAY_NAME = "AI & ML Club";

export const DEFAULT_ACADEMIC_YEAR = "A.Y. 2026-27";
export const DEFAULT_SEMESTER = "SEM-II";

export const DEFAULT_SIGNATORIES = {
  advisorRole: "Club Advisor",
  advisorName: "Prof. Yugashree Pawar",
  sdpHeadRole: "SDP Head",
  sdpHeadName: "Dr. Vishvas Kalunge / Prof. Sandip Kale",
  principalRole: "Principal",
  principalName: "Dr. Abhijit Dandavate",
  technicalLeadRole: "Technical Lead",
  technicalLeadName: "Mr. Arsh Pathan / Miss. Vedika Pathode",
} as const;

export const GEMINI_MODELS = [
  "gemini-helium",
  "gemini-4-hydrogen",
  "gemini-4-neon",
  "gemini-3.5-flash-lite",
] as const;

export const DEFAULT_GEMINI_MODEL =
  process.env.GEMINI_MODEL || GEMINI_MODELS[0];

export type DocType =
  | "report"
  | "application"
  | "budget_utilization"
  | "closing_meeting"
  | "feedback_form"
  | "notice"
  | "project_proposal";

export interface TemplateInfo {
  id: DocType;
  label: string;
  mastheadLabel: string;
  titleText: string;
  templateFile: string;
  description: string;
  supportsPhotos: boolean;
  photoHint?: string;
  accent: string;
}

export const TEMPLATE_REGISTRY: Record<DocType, TemplateInfo> = {
  report: {
    id: "report",
    label: "Activity Report",
    mastheadLabel: "REPORT",
    titleText: "REPORT",
    templateFile: "AI & ML - Report Template.docx",
    description:
      "Official event report with overview, guest speakers, objectives, session summary, 2×2 photo gallery, conclusion, and 3 signatories.",
    supportsPhotos: true,
    photoHint: "Up to 4 event photographs arranged in the official 2×2 gallery grid.",
    accent: "blue",
  },
  application: {
    id: "application",
    label: "Application",
    mastheadLabel: "APPLICATION",
    titleText: "APPLICATION",
    templateFile: "AI & ML - Application Template.docx",
    description:
      "Formal permission/request letter addressed to authorities with recipient block, subject, bulleted activity details, and applicant signature.",
    supportsPhotos: true,
    photoHint: "Optional — Gemini decides whether to include relevant images or omit them.",
    accent: "indigo",
  },
  budget_utilization: {
    id: "budget_utilization",
    label: "Budget Utilization",
    mastheadLabel: "BUDGET UTILIZATION RECORD",
    titleText: "BUDGET UTILIZATION & EXPENSE RECORD",
    templateFile: "AI & ML - Budget Utilization Template.docx",
    description:
      "Itemized expense breakdown table with auto-calculated totals, receipt links, verification status, key outcomes, and 2 signatories.",
    supportsPhotos: true,
    photoHint: "Optional — e.g. bills/receipts or event snapshots; Gemini decides which to include.",
    accent: "emerald",
  },
  closing_meeting: {
    id: "closing_meeting",
    label: "Closing Meeting Report",
    mastheadLabel: "CLOSING MEETING REPORT",
    titleText: "CLOSING MEETING REPORT",
    templateFile: "AI & ML - Closing Meeting Report Template.docx",
    description:
      "Post-event closing meeting report with timing summary, challenges, team & management recommendations, and faculty attendance table.",
    supportsPhotos: true,
    photoHint: "Optional — Gemini decides whether to include relevant images or omit them.",
    accent: "teal",
  },
  feedback_form: {
    id: "feedback_form",
    label: "Feedback Form",
    mastheadLabel: "FEEDBACK FORM",
    titleText: "FEEDBACK FORM",
    templateFile: "AI & ML - Feedback Form Template.docx",
    description:
      "Printable participant feedback collection sheet with overview and 15-row response table (or pre-filled participant responses).",
    supportsPhotos: true,
    photoHint: "Optional — Gemini decides whether to include relevant images or omit them.",
    accent: "amber",
  },
  notice: {
    id: "notice",
    label: "Official Notice",
    mastheadLabel: "NOTICE",
    titleText: "NOTICE",
    templateFile: "AI & ML - Notice Template.docx",
    description:
      "Official circular/notice with Date, To, Subject, justified announcement body, and 3 institutional signatories.",
    supportsPhotos: true,
    photoHint: "Optional — e.g. event poster or banner; Gemini decides whether to include it.",
    accent: "rose",
  },
  project_proposal: {
    id: "project_proposal",
    label: "Project Proposal",
    mastheadLabel: "PROJECT PROPOSAL",
    titleText: "Project Proposal",
    templateFile: "AI & ML - Project Proposal Template.docx",
    description:
      "Comprehensive technical proposal covering classification, architecture, budget table, 30-day milestones, visual diagrams, and references.",
    supportsPhotos: true,
    photoHint: "Optional — architecture diagrams, schematics, or prototype photos; Gemini decides which to include.",
    accent: "violet",
  },
};

export const TEMPLATE_LIST: TemplateInfo[] = [
  TEMPLATE_REGISTRY.report,
  TEMPLATE_REGISTRY.application,
  TEMPLATE_REGISTRY.notice,
  TEMPLATE_REGISTRY.project_proposal,
  TEMPLATE_REGISTRY.closing_meeting,
  TEMPLATE_REGISTRY.budget_utilization,
  TEMPLATE_REGISTRY.feedback_form,
];
