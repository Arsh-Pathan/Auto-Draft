import { CLUB_NAME } from "./constants";
import { formatDateFile } from "./formatDate";

export function sanitizeFilenamePart(text: string): string {
  return text
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "_");
}

export function reportFilename(
  date: string,
  ext: "pdf" | "docx",
  options?: {
    title?: string;
    docType?: string;
    generatedFilename?: string;
  }
): string {
  if (options?.generatedFilename && options.generatedFilename.trim().length > 0) {
    const cleanGen = sanitizeFilenamePart(options.generatedFilename);
    if (cleanGen) {
      return `${cleanGen}.${ext}`;
    }
  }

  let prefix = CLUB_NAME.replace(/\s+/g, "_");
  if (options?.docType === "application") {
    prefix = `${prefix}_Application`;
  } else if (options?.docType === "closing_meeting") {
    prefix = `${prefix}_Closing_Meeting`;
  } else if (options?.docType === "project_proposal") {
    prefix = `${prefix}_Project_Proposal`;
  } else {
    prefix = `${prefix}_Report`;
  }

  let titlePart = "";
  if (options?.title && options.title.trim().length > 0) {
    const cleanTitle = sanitizeFilenamePart(options.title).substring(0, 50);
    if (cleanTitle) {
      titlePart = `_${cleanTitle}`;
    }
  }

  const formattedDate = formatDateFile(date);
  const datePart = formattedDate ? `_${formattedDate}` : "";

  return `${prefix}${titlePart}${datePart}.${ext}`;
}

export function rfc5987(value: string): string {
  return encodeURIComponent(value)
    .replace(/['()]/g, escape)
    .replace(/\*/g, "%2A");
}
