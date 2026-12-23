import "server-only";
import { GoogleGenAI } from "@google/genai";
import { GEMINI_MODELS, DEFAULT_GEMINI_MODEL, type DocType } from "@/lib/constants";
import {
  DOC_SCHEMAS,
  getGeminiJsonSchema,
  type DocumentDataMap,
} from "@/lib/schemas";

export interface EngineImageInput {
  mimeType: string;
  base64: string;
  caption?: string;
}

export interface EngineGenerateRequest<T extends DocType = DocType> {
  docType: T;
  notes: string;
  formValues?: Record<string, unknown>;
  currentData?: DocumentDataMap[T];
  instruction?: string;
  images?: EngineImageInput[];
  previousInteractionId?: string;
  apiKey?: string;
  apiKeys?: string[];
}

export interface EngineGenerateResult<T extends DocType = DocType> {
  data: DocumentDataMap[T];
  interactionId?: string;
  modelUsed: string;
  retriedValidation: boolean;
  apiKeyIndexUsed: number;
}

const BASE_ACCURACY_RULES = `
ACCURACY, OPTIONAL FIELDS & MINIMAL-CHANGE MANDATES:
- Tone: Formal, objective, academic English (Indian English conventions where appropriate). No emojis or marketing fluff.
- Fact Preservation: NEVER alter, omit, or invent specific names, dates, venues, participant counts, budget amounts, links, or designations provided by the user. Copy them verbatim.
- Not All Fields Are Compulsory: Leave unmentioned, irrelevant, or non-applicable fields empty ("" or []) instead of inventing facts or cluttering the document with forced placeholders.
- Prompt-Directed Format Flexibility: You may alter paragraph wording, tone, length, or structure ONLY when explicitly instructed by the user's prompt.
- Strict Minimal-Change Rule: When editing an existing document, if the user did NOT prompt you to change a field, section, or paragraph, preserve it EXACTLY as-is without rewriting or altering it.
- Smart Image Inclusion: If images are attached, inspect each one and decide whether it is genuinely relevant and appropriate for this document type. Put only the 0-based indices of images that should appear into "includePhotoIndices" (use [] if none fit, e.g., an unrelated screenshot on a formal application). Provide concise descriptive captions in "suggestedCaptions".
- Schema Discipline: Return strictly valid JSON conforming exactly to the provided schema. No markdown fences or commentary outside JSON.
`;

const SYSTEM_PROMPTS: Record<DocType, string> = {
  report: `You are an official academic report writer for the AI & ML Club at Dhole Patil College of Engineering (DPCOE), Pune.
Populate every field of the official "AI & ML - Report Template" JSON schema accurately:
- activityTitle, organizingBody, dateTime, venuePlatform, targetAudience, totalParticipation
- speakersIntro and speakers array (empty array [] if no guest speakers were mentioned)
- objectives: 4–6 concise infinitive bullet statements ("To ...")
- sessionSummary: structured chronological segments with sessionTitle and details
- outcomesSummary: crisp paragraph summarizing participant outcomes and engagement
- conclusion: formal closing paragraph
- suggestedCaptions: if photos are attached, write one concise descriptive caption per photo in order.
${BASE_ACCURACY_RULES}`,

  application: `You are an official academic correspondence writer for the AI & ML Club at Dhole Patil College of Engineering (DPCOE), Pune.
Populate every field of the official "AI & ML - Application Template" JSON schema accurately:
- recipientDesignation, institutionName, cityState (do NOT include "To," prefix in these fields)
- subject: clear, concise formal request line
- salutation: "Respected Sir/Madam," (unless the user specifies Sir/Madam)
- openingParagraph: formal request stating purpose, club name, activity title, and date
- detailsIntro: "The key objectives and details of the proposed activity are outlined below:"
- targetAudience, expectedAttendance, venue, estimatedBudget
- closingParagraph: polite closing request
- applicantName, applicantDesignation, applicantDepartment
${BASE_ACCURACY_RULES}`,

  budget_utilization: `You are an official financial record preparer for the AI & ML Club at Dhole Patil College of Engineering (DPCOE), Pune.
Populate every field of the official "AI & ML - Budget Utilization Template" JSON schema accurately:
- eventTitle, eventDate
- executiveSummary: formal summary referencing the event and date
- items: itemized list where utilization MUST be a clean number (INR, no ₹ symbol or commas inside the number field). Preserve exact amounts provided by the user.
- digitalReceiptsFolder, verificationStatus
- participantReach, financialEfficiency, projectDeliverables
${BASE_ACCURACY_RULES}`,

  closing_meeting: `You are an official SDP Closing Meeting Report writer for the AI & ML Club at Dhole Patil College of Engineering (DPCOE), Pune.
Populate every field of the official "AI & ML - Closing Meeting Report Template" JSON schema accurately:
- dateOfMeeting, eventTitle, organizedBy, eventDates, venue, facultyCoordinators, studentCoordinators, targetAudience
- briefDescription: concise summary of goals, activities, speakers, takeaways, and outcomes
- startTime, endTime, totalDuration, numberOfParticipants
- challengesFaced: concrete bullet points (array of strings)
- teamSuggestions: constructive recommendations from organizing team (array of strings)
- managementSuggestions: guidance/feedback from management (array of strings)
- attendance: array of { name, designation } for faculty present (keep empty rows or populate known faculty).
${BASE_ACCURACY_RULES}`,

  feedback_form: `You are preparing an official "AI & ML - Feedback Form Template" for the AI & ML Club at Dhole Patil College of Engineering (DPCOE), Pune.
Populate every field accurately:
- formTitle: concise title of the feedback form / session (e.g., "Feedback Form – Hands-On GenAI Workshop")
- scaleLabels: keep ["Excellent", "Good", "Fair", "Satisfactory", "Poor"] unless the user asks for a different scale
- criteria: keep the 5 standard criteria ("Quality of session", "Content delivery", "Relevance in the current scenario", "Interaction of speaker", "Overall usefulness of the session") with selectedRating: "" for a blank printable form, UNLESS the user asks to add/replace criteria or specifies ratings to pre-fill
- commentsPrompt: keep "Please share any additional feedback, topics of interest, or suggestions for future workshops:" unless the user asks to customize it
- commentsText: "" for a blank printable form, or filled text if the user supplies feedback comments.
${BASE_ACCURACY_RULES}`,

  notice: `You are drafting an official circular/notice for the AI & ML Club at Dhole Patil College of Engineering (DPCOE), Pune.
Populate every field of the official "AI & ML - Notice Template" JSON schema accurately:
- date, audience ("To:"), subject
- bodyParagraphs: 1–3 crisp, formal, justified announcement paragraphs covering event name, date, time, venue, eligibility, and any required action/registration instructions.
${BASE_ACCURACY_RULES}`,

  project_proposal: `You are a technical project proposal architect for the AI & ML Club at Dhole Patil College of Engineering (DPCOE), Pune.
Populate every field of the official "AI & ML - Project Proposal Template" JSON schema accurately:
- overview: formal introduction paragraph
- projectTitle, trackDomain, technicalLeads, coreTeamMembers, proposedDuration, facultyMentor
- conceptIdea, problemStatementNovelty
- hardwareMicrocontrollers, softwareFrameworks, computeServices
- budgetItems: itemized array { description, quantity, unitCost, totalCost } and totalFinancialRequest
- sourcingStrategy, labAccessRequests
- sprintCommitment: 30-day sprint commitment & Day 15/30 vetting protocol
- milestones: 4 structured phases (Day 1–7, Day 8–18, Day 19–25, Day 26–30)
- architectureDiagramNote, circuitSchematicNote, prototypeVisualsNote
- architectureBlueprintsLink, demoVideoLink, academicPapersLink, librariesDatasheetsLink (empty string "" if not provided)
- conclusion: strong formal engineering conclusion.
${BASE_ACCURACY_RULES}`,
};

function isQuotaOrModelError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes("429") ||
    msg.includes("404") ||
    msg.includes("quota") ||
    msg.includes("rate limit") ||
    msg.includes("resource_exhausted") ||
    msg.includes("not found") ||
    msg.includes("model") && msg.includes("unavailable")
  );
}

function safeParseJson(raw: string): unknown {
  let text = raw.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (fence?.[1]) {
    text = fence[1].trim();
  } else {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start !== -1 && end > start) {
      text = text.slice(start, end + 1);
    }
  }
  return JSON.parse(text);
}

function buildPromptText<T extends DocType>(req: EngineGenerateRequest<T>): string {
  const lines: string[] = [`DOCUMENT TYPE: ${req.docType}`];

  if (req.formValues && Object.keys(req.formValues).length > 0) {
    lines.push("USER-SUPPLIED FORM FIELDS (preserve verbatim):");
    lines.push(JSON.stringify(req.formValues, null, 2));
  }

  if (req.notes?.trim()) {
    lines.push("RAW NOTES / DESCRIPTION:");
    lines.push(req.notes.trim());
  }

  if (req.currentData && !req.previousInteractionId) {
    lines.push("CURRENT DOCUMENT JSON (update this based on user request, keeping unchanged details intact):");
    lines.push(JSON.stringify(req.currentData, null, 2));
  }

  if (req.instruction?.trim()) {
    lines.push("USER INSTRUCTION / EDIT REQUEST:");
    lines.push(req.instruction.trim());
  }

  if (req.images && req.images.length > 0) {
    lines.push(`ATTACHED PHOTOS (${req.images.length}):`);
    req.images.forEach((img, idx) => {
      lines.push(
        `Photo ${idx + 1}: ${img.caption?.trim() ? `user caption = "${img.caption.trim()}"` : "no caption provided — please suggest a concise descriptive caption"}`
      );
    });
  }

  return lines.join("\n\n");
}

function extractOutputText(interaction: unknown): string {
  if (!interaction || typeof interaction !== "object") return "";
  const obj = interaction as {
    output_text?: string | null;
    steps?: Array<{
      type?: string;
      content?: Array<{ type?: string; text?: string }>;
    }>;
  };
  if (typeof obj.output_text === "string" && obj.output_text.trim()) {
    return obj.output_text;
  }
  if (Array.isArray(obj.steps)) {
    const parts: string[] = [];
    for (const step of obj.steps) {
      if (step.type === "model_output" && Array.isArray(step.content)) {
        for (const item of step.content) {
          if (item.type === "text" && item.text) parts.push(item.text);
        }
      }
    }
    return parts.join("");
  }
  return "";
}

function getThinkingLevel(docType: DocType): "low" | "medium" {
  if (docType === "project_proposal" || docType === "report" || docType === "closing_meeting") {
    return "medium";
  }
  return "low";
}

function isKeyAuthError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes("api_key_invalid") ||
    msg.includes("api key not valid") ||
    msg.includes("permission_denied") ||
    msg.includes("401") ||
    msg.includes("403")
  );
}

function collectApiKeys(req: EngineGenerateRequest): string[] {
  const list: string[] = [];
  if (Array.isArray(req.apiKeys)) {
    for (const k of req.apiKeys) {
      if (k?.trim()) list.push(k.trim());
    }
  }
  if (req.apiKey?.trim()) list.push(req.apiKey.trim());
  const envMulti = process.env.GEMINI_API_KEYS;
  if (envMulti) {
    for (const k of envMulti.split(",")) {
      if (k.trim()) list.push(k.trim());
    }
  }
  const envSingle =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_GENAI_API_KEY;
  if (envSingle?.trim()) list.push(envSingle.trim());
  return Array.from(new Set(list));
}

export async function generateStructuredDocument<T extends DocType>(
  req: EngineGenerateRequest<T>
): Promise<EngineGenerateResult<T>> {
  const apiKeys = collectApiKeys(req);

  if (apiKeys.length === 0) {
    throw new Error(
      "GEMINI_API_KEY_MISSING: No Gemini API key configured. Please add at least one Gemini API key to generate documents."
    );
  }

  const schema = DOC_SCHEMAS[req.docType];
  const jsonSchema = getGeminiJsonSchema(req.docType);
  const systemInstruction = SYSTEM_PROMPTS[req.docType];
  const thinkingLevel = getThinkingLevel(req.docType);
  const promptText = buildPromptText(req);

  const models = Array.from(new Set([DEFAULT_GEMINI_MODEL, ...GEMINI_MODELS]));
  let lastError: unknown = null;

  for (let keyIdx = 0; keyIdx < apiKeys.length; keyIdx++) {
    const client = new GoogleGenAI({ apiKey: apiKeys[keyIdx] });
    // Note: previous_interaction_id belongs to the originating account/key
    const canReuseInteraction = keyIdx === 0 && Boolean(req.previousInteractionId);

    for (const model of models) {
      try {
        const contentParts: Array<
          | { type: "text"; text: string }
          | { type: "image"; mime_type: string; data: string }
        > = [{ type: "text", text: promptText }];

        if (req.images && req.images.length > 0) {
          for (const img of req.images) {
            contentParts.push({
              type: "image",
              mime_type: img.mimeType,
              data: img.base64,
            });
          }
        }

        const interaction = await client.interactions.create({
          model,
          input: contentParts,
          system_instruction: systemInstruction,
          ...(canReuseInteraction
            ? { previous_interaction_id: req.previousInteractionId }
            : {}),
          generation_config: {
            temperature: 0.2,
            thinking_level: thinkingLevel,
          },
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: jsonSchema,
          },
        });

        const rawText = extractOutputText(interaction);
        if (!rawText.trim()) {
          throw new Error(`Empty response from ${model}`);
        }

        const parsedJson = safeParseJson(rawText);
        const checked = schema.safeParse(parsedJson);

        if (checked.success) {
          return {
            data: checked.data as DocumentDataMap[T],
            interactionId: (interaction as { id?: string }).id,
            modelUsed: model,
            retriedValidation: false,
            apiKeyIndexUsed: keyIdx,
          };
        }

        // Self-healing validation retry once on the same model/key
        const issues = checked.error.issues
          .map((i) => `- ${i.path.join(".") || "(root)"}: ${i.message}`)
          .join("\n");

        const retryInteraction = await client.interactions.create({
          model,
          input: `Your previous JSON failed schema validation with these errors:\n${issues}\n\nReturn a corrected JSON object that strictly satisfies the schema and preserves all facts.`,
          system_instruction: systemInstruction,
          ...((interaction as { id?: string }).id
            ? { previous_interaction_id: (interaction as { id?: string }).id }
            : {}),
          generation_config: {
            temperature: 0.1,
            thinking_level: "low",
          },
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: jsonSchema,
          },
        });

        const retryText = extractOutputText(retryInteraction);
        const retryParsed = schema.safeParse(safeParseJson(retryText));

        if (!retryParsed.success) {
          throw new Error(
            `Validation failed after retry on ${model}: ${retryParsed.error.message}`
          );
        }

        return {
          data: retryParsed.data as DocumentDataMap[T],
          interactionId: (retryInteraction as { id?: string }).id,
          modelUsed: model,
          retriedValidation: true,
          apiKeyIndexUsed: keyIdx,
        };
      } catch (err) {
        lastError = err;
        if (isKeyAuthError(err)) {
          console.warn(`[Gemini Engine] API key #${keyIdx + 1} invalid/unauthorized, switching to next key...`);
          break; // Jump straight to next key
        }
        if (isQuotaOrModelError(err)) {
          console.warn(`[Gemini Engine] Key #${keyIdx + 1} model ${model} unavailable/quota hit, trying next...`);
          continue;
        }
        throw err;
      }
    }
  }

  throw new Error(
    `QUOTA_EXCEEDED: All ${apiKeys.length} API key(s) across models (${models.join(", ")}) failed or reached quota. Last error: ${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`
  );
}
