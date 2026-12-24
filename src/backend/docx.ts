import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import createReport from "docx-templates";
import { DEFAULT_SIGNATORIES, TEMPLATE_REGISTRY } from "@/lib/constants";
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
import type { ProcessedImage } from "@/services/imagePipeline";

const UNDERLINE_BLANK =
  "_________________________________________________________________________________";

function imageToTemplateObj(img: ProcessedImage | undefined, maxWidthCm = 7.2, maxHeightCm = 5.0) {
  if (!img) return undefined;
  const aspect = img.width > 0 && img.height > 0 ? img.height / img.width : 0.75;
  let width = maxWidthCm;
  let height = width * aspect;
  if (height > maxHeightCm) {
    height = maxHeightCm;
    width = height / aspect;
  }
  const ext: ".png" | ".jpg" | ".gif" =
    img.mime === "image/png" ? ".png" : img.mime === "image/gif" ? ".gif" : ".jpg";

  return {
    width: Number(width.toFixed(2)),
    height: Number(height.toFixed(2)),
    data: img.buffer,
    extension: ext,
  };
}

function buildViewModel(
  payload: DocumentPayload,
  images: ProcessedImage[]
): Record<string, unknown> {
  const headerAySem = [payload.header?.academicYear, payload.header?.semester]
    .filter(Boolean)
    .join(", ");
  const headerDate = formatDateShort(payload.header?.date);

  const advisorName = payload.signatories?.advisorName || DEFAULT_SIGNATORIES.advisorName;
  const sdpHeadName = payload.signatories?.sdpHeadName || DEFAULT_SIGNATORIES.sdpHeadName;
  const principalName = payload.signatories?.principalName || DEFAULT_SIGNATORIES.principalName;
  const technicalLeadName =
    payload.signatories?.technicalLeadName || DEFAULT_SIGNATORIES.technicalLeadName;

  const base = {
    headerAySem,
    headerDate,
    advisorName,
    sdpHeadName,
    principalName,
    technicalLeadName,
  };

  switch (payload.docType) {
    case "application": {
      const d = payload.data as ApplicationData;
      const city = d.cityState
        ? d.cityState.endsWith(".")
          ? d.cityState
          : `${d.cityState}.`
        : "";
      return {
        ...base,
        recipientDesignation: d.recipientDesignation
          ? d.recipientDesignation.endsWith(",")
            ? d.recipientDesignation
            : `${d.recipientDesignation},`
          : "",
        institutionName: d.institutionName
          ? d.institutionName.endsWith(",")
            ? d.institutionName
            : `${d.institutionName},`
          : "",
        cityState: city,
        subject: d.subject || "",
        salutation: d.salutation || "Respected Sir/Madam,",
        openingParagraph: d.openingParagraph || "",
        detailsIntro: d.detailsIntro || "",
        targetAudience: d.targetAudience || "",
        expectedAttendance: d.expectedAttendance || "",
        venue: d.venue || "",
        estimatedBudget: d.estimatedBudget || "",
        closingParagraph: d.closingParagraph || "",
        applicantName: d.applicantName || "",
        applicantDesignation: d.applicantDesignation || "",
        applicantDepartment: d.applicantDepartment || "",
      };
    }

    case "budget_utilization": {
      const d = payload.data as BudgetUtilizationData;
      const items = (d.items && d.items.length > 0
        ? d.items
        : [{ description: "", utilization: 0, receiptLink: "" }]
      ).map((item, idx) => ({
        sr: String(idx + 1),
        description: item.description || "",
        utilizationFormatted: formatINR(item.utilization),
        receiptLink: item.receiptLink || "",
      }));
      const total = (d.items || []).reduce((sum, item) => sum + (Number(item.utilization) || 0), 0);
      return {
        ...base,
        executiveSummary: d.executiveSummary || "",
        items,
        totalExpenditureFormatted: formatINR(total),
        digitalReceiptsFolder: d.digitalReceiptsFolder || "",
        verificationStatus: d.verificationStatus || "",
        participantReach: d.participantReach || "",
        financialEfficiency: d.financialEfficiency || "",
        projectDeliverables: d.projectDeliverables || "",
      };
    }

    case "closing_meeting": {
      const d = payload.data as ClosingMeetingData;
      const padded = [...(d.attendance || [])];
      while (padded.length < 5) {
        padded.push({ name: "", designation: "" });
      }
      const bullets = (arr?: string[]) =>
        (arr || [])
          .filter((x) => x && x.trim())
          .map((x) => `• ${x.trim()}`)
          .join("\n");

      return {
        ...base,
        dateOfMeeting: formatDateShort(d.dateOfMeeting),
        eventTitle: d.eventTitle || "",
        organizedBy: d.organizedBy || "",
        eventDates: d.eventDates || "",
        venue: d.venue || "",
        facultyCoordinators: d.facultyCoordinators || "",
        studentCoordinators: d.studentCoordinators || "",
        targetAudience: d.targetAudience || "",
        briefDescription: d.briefDescription || "",
        startTime: d.startTime || "",
        endTime: d.endTime || "",
        totalDuration: d.totalDuration || "",
        numberOfParticipants: d.numberOfParticipants || "",
        challengesText: bullets(d.challengesFaced),
        teamSuggestionsText: bullets(d.teamSuggestions),
        managementSuggestionsText: bullets(d.managementSuggestions),
        attendance: padded.map((row, idx) => ({
          sr: String(idx + 1),
          name: row.name || "",
          designation: row.designation || "",
        })),
      };
    }

    case "feedback_form": {
      const d = payload.data as FeedbackFormData;
      const scales =
        d.scaleLabels && d.scaleLabels.length >= 5
          ? d.scaleLabels
          : ["Excellent", "Good", "Fair", "Satisfactory", "Poor"];
      const criteria = (d.criteria && d.criteria.length > 0
        ? d.criteria
        : [{ label: "", selectedRating: "" as const }]
      ).map((row, idx) => ({
        sr: String(idx + 1),
        label: row.label || "",
        c1: row.selectedRating === scales[0] ? "✓" : "",
        c2: row.selectedRating === scales[1] ? "✓" : "",
        c3: row.selectedRating === scales[2] ? "✓" : "",
        c4: row.selectedRating === scales[3] ? "✓" : "",
        c5: row.selectedRating === scales[4] ? "✓" : "",
      }));
      const hasComments = Boolean(d.commentsText && d.commentsText.trim());
      return {
        ...base,
        formTitle: d.formTitle || "",
        criteria,
        commentsPrompt: d.commentsPrompt || "",
        commentsLine1: hasComments ? d.commentsText.trim() : UNDERLINE_BLANK,
        commentsLine2: hasComments ? "" : UNDERLINE_BLANK,
        commentsLine3: hasComments ? "" : UNDERLINE_BLANK,
      };
    }

    case "notice": {
      const d = payload.data as NoticeData;
      const bodyParagraphs = (d.bodyParagraphs || []).filter((p) => p && p.trim());
      return {
        ...base,
        noticeDate: formatDateShort(d.date),
        audience: d.audience || "",
        subject: d.subject || "",
        bodyParagraphs: bodyParagraphs.length > 0 ? bodyParagraphs : [""],
        bodyText: bodyParagraphs.join("\n\n"),
      };
    }

    case "project_proposal": {
      const d = payload.data as ProjectProposalData;
      const budgetItems = (d.budgetItems && d.budgetItems.length > 0
        ? d.budgetItems
        : [{ description: "", quantity: "", unitCost: "", totalCost: "" }]
      ).map((b) => ({
        description: b.description || "",
        quantity: b.quantity || "",
        unitCost: b.unitCost || "",
        totalCost: b.totalCost || "",
      }));
      const milestones = (d.milestones && d.milestones.length > 0
        ? d.milestones
        : [{ phase: "Phase 1", description: "" }]
      ).map((m) => ({
        phase: m.phase || "",
        description: m.description || "",
      }));
      return {
        ...base,
        overview: d.overview || "",
        projectTitle: d.projectTitle || "",
        trackDomain: d.trackDomain || "",
        technicalLeads: d.technicalLeads || "",
        coreTeamMembers: d.coreTeamMembers || "",
        proposedDuration: d.proposedDuration || "",
        facultyMentor: d.facultyMentor || "",
        conceptIdea: d.conceptIdea || "",
        problemStatementNovelty: d.problemStatementNovelty || "",
        hardwareMicrocontrollers: d.hardwareMicrocontrollers || "",
        softwareFrameworks: d.softwareFrameworks || "",
        computeServices: d.computeServices || "",
        budgetItems,
        totalFinancialRequest: d.totalFinancialRequest || "",
        sourcingStrategy: d.sourcingStrategy || "",
        labAccessRequests: d.labAccessRequests || "",
        sprintCommitment: d.sprintCommitment || "",
        milestones,
        architectureDiagramNote: d.architectureDiagramNote || "",
        circuitSchematicNote: d.circuitSchematicNote || "",
        prototypeVisualsNote: d.prototypeVisualsNote || "",
        architectureBlueprintsLink: d.architectureBlueprintsLink || "Not provided",
        demoVideoLink: d.demoVideoLink || "Not provided",
        academicPapersLink: d.academicPapersLink || "Not provided",
        librariesDatasheetsLink: d.librariesDatasheetsLink || "Not provided",
        conclusion: d.conclusion || "",
      };
    }

    case "report": {
      const d = payload.data as ReportData;
      const captions = (payload.photos || []).map((ph) => ph.caption || "");
      const speakers = (d.speakers || []).map((s) => ({
        name: s.name || "",
        detail: `${s.designationAffiliation || ""}${s.topic ? ` – ${s.topic}` : ""}`,
      }));
      const objectives = (d.objectives || []).filter((o) => o && o.trim());
      const sessionSummary = (d.sessionSummary || []).map((seg) => ({
        sessionTitle: seg.sessionTitle || "",
        details: seg.details || "",
      }));
      return {
        ...base,
        activityTitle: d.activityTitle || "",
        organizingBody: d.organizingBody || "",
        dateTime: d.dateTime || "",
        venuePlatform: d.venuePlatform || "",
        targetAudience: d.targetAudience || "",
        totalParticipation: d.totalParticipation || "",
        speakersIntro:
          speakers.length > 0
            ? d.speakersIntro || "Details of invited resource persons, guest speakers, trainers, or event leads:"
            : d.speakersIntro || "Internal faculty / club-led session.",
        speakers,
        objectives,
        sessionSummary,
        outcomesSummary: d.outcomesSummary || "",
        conclusion: d.conclusion || "",
        hasPhoto1: Boolean(images[0]),
        hasPhoto2: Boolean(images[1]),
        hasPhoto3: Boolean(images[2]),
        hasPhoto4: Boolean(images[3]),
        photo1: () => imageToTemplateObj(images[0]),
        photo2: () => imageToTemplateObj(images[1]),
        photo3: () => imageToTemplateObj(images[2]),
        photo4: () => imageToTemplateObj(images[3]),
        photo1Caption: captions[0] ? `\n${captions[0]}` : "",
        photo2Caption: captions[1] ? `\n${captions[1]}` : "",
        photo3Caption: captions[2] ? `\n${captions[2]}` : "",
        photo4Caption: captions[3] ? `\n${captions[3]}` : "",
      };
    }
  }
}

export async function buildDocx(
  payload: DocumentPayload,
  images: ProcessedImage[] = []
): Promise<Buffer> {
  const info = TEMPLATE_REGISTRY[payload.docType];
  const templatePath = join(process.cwd(), "templates", "tagged", info.templateFile);
  const template = await readFile(templatePath);
  const data = buildViewModel(payload, images);

  const report = await createReport({
    template,
    data,
    cmdDelimiter: ["{{", "}}"],
    processLineBreaks: true,
    noSandbox: true,
    failFast: false,
  });

  return Buffer.from(report);
}
