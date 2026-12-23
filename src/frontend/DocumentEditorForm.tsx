"use client";
import React from "react";
import { Plus, Trash2 } from "lucide-react";
import type {
  AnyDocumentData,
  ApplicationData,
  BudgetUtilizationData,
  ClosingMeetingData,
  DocumentPayload,
  FeedbackFormData,
  NoticeData,
  ProjectProposalData,
  ReportData,
} from "@/lib/schemas";
import { formatINR } from "@/lib/utils";

type Props = {
  payload: DocumentPayload;
  onHeaderChange: (patch: Partial<DocumentPayload["header"]>) => void;
  onSignatoriesChange: (patch: Partial<DocumentPayload["signatories"]>) => void;
  onDataChange: (next: AnyDocumentData) => void;
};

const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20";
const labelCls = "block text-[11px] font-semibold uppercase tracking-wide text-slate-600 mb-1";

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={inputCls}
      />
    </div>
  );
}

function Area({
  label,
  value,
  onChange,
  rows = 3,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      <textarea
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={inputCls}
      />
    </div>
  );
}

function StringListEditor({
  label,
  items,
  onChange,
  placeholder,
}: {
  label: string;
  items: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className={labelCls}>{label}</label>
        <button
          type="button"
          onClick={() => onChange([...items, ""])}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800"
        >
          <Plus className="h-3 w-3" /> Add Item
        </button>
      </div>
      {items.map((item, i) => (
        <div key={i} className="flex gap-2 items-start">
          <textarea
            rows={2}
            value={item}
            placeholder={placeholder}
            onChange={(e) => {
              const next = [...items];
              next[i] = e.target.value;
              onChange(next);
            }}
            className={inputCls}
          />
          <button
            type="button"
            onClick={() => onChange(items.filter((_, idx) => idx !== i))}
            className="p-2 text-slate-400 hover:text-red-600 shrink-0"
            title="Remove"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function DocumentEditorForm({
  payload,
  onHeaderChange,
  onSignatoriesChange,
  onDataChange,
}: Props) {
  const { docType, header, signatories, data } = payload;

  return (
    <div className="space-y-5">
      {/* Masthead Header Controls */}
      <fieldset className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-xs">
        <legend className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
          Masthead Header
        </legend>
        <div className="grid grid-cols-3 gap-2.5">
          <Field
            label="Academic Year"
            value={header.academicYear}
            onChange={(v) => onHeaderChange({ academicYear: v })}
          />
          <Field
            label="Semester"
            value={header.semester}
            onChange={(v) => onHeaderChange({ semester: v })}
          />
          <Field
            label="Date"
            type="date"
            value={header.date}
            onChange={(v) => onHeaderChange({ date: v })}
          />
        </div>
      </fieldset>

      {/* Template-Specific Body Form */}
      <fieldset className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3.5 shadow-xs">
        <legend className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
          Document Content
        </legend>

        {docType === "application" && (() => {
          const d = data as ApplicationData;
          const set = (patch: Partial<ApplicationData>) => onDataChange({ ...d, ...patch });
          return (
            <>
              <Field label="Subject" value={d.subject} onChange={(v) => set({ subject: v })} />
              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Recipient Designation" value={d.recipientDesignation} onChange={(v) => set({ recipientDesignation: v })} />
                <Field label="Institution" value={d.institutionName} onChange={(v) => set({ institutionName: v })} />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Field label="City, State" value={d.cityState} onChange={(v) => set({ cityState: v })} />
                <Field label="Salutation" value={d.salutation} onChange={(v) => set({ salutation: v })} />
              </div>
              <Area label="Opening Paragraph" value={d.openingParagraph} onChange={(v) => set({ openingParagraph: v })} rows={4} />
              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Target Audience" value={d.targetAudience} onChange={(v) => set({ targetAudience: v })} />
                <Field label="Expected Attendance" value={d.expectedAttendance} onChange={(v) => set({ expectedAttendance: v })} />
                <Field label="Venue" value={d.venue} onChange={(v) => set({ venue: v })} />
                <Field label="Estimated Budget" value={d.estimatedBudget} onChange={(v) => set({ estimatedBudget: v })} />
              </div>
              <Area label="Closing Paragraph" value={d.closingParagraph} onChange={(v) => set({ closingParagraph: v })} rows={2} />
              <div className="grid grid-cols-3 gap-2.5">
                <Field label="Applicant Name" value={d.applicantName} onChange={(v) => set({ applicantName: v })} />
                <Field label="Designation" value={d.applicantDesignation} onChange={(v) => set({ applicantDesignation: v })} />
                <Field label="Department" value={d.applicantDepartment} onChange={(v) => set({ applicantDepartment: v })} />
              </div>
            </>
          );
        })()}

        {docType === "budget_utilization" && (() => {
          const d = data as BudgetUtilizationData;
          const set = (patch: Partial<BudgetUtilizationData>) => onDataChange({ ...d, ...patch });
          const total = d.items.reduce((s, i) => s + (Number(i.utilization) || 0), 0);
          return (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Event Title" value={d.eventTitle} onChange={(v) => set({ eventTitle: v })} />
                <Field label="Event Date" type="date" value={d.eventDate} onChange={(v) => set({ eventDate: v })} />
              </div>
              <Area label="Executive Summary" value={d.executiveSummary} onChange={(v) => set({ executiveSummary: v })} rows={3} />
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className={labelCls}>Expense Line Items (Total: ₹ {formatINR(total)})</label>
                  <button
                    type="button"
                    onClick={() => set({ items: [...d.items, { description: "", utilization: 0, receiptLink: "" }] })}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600"
                  >
                    <Plus className="h-3 w-3" /> Add Row
                  </button>
                </div>
                {d.items.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                    <input
                      className={`${inputCls} col-span-5`}
                      placeholder="Description"
                      value={item.description}
                      onChange={(e) => {
                        const next = [...d.items];
                        next[idx] = { ...item, description: e.target.value };
                        set({ items: next });
                      }}
                    />
                    <input
                      type="number"
                      step="0.01"
                      className={`${inputCls} col-span-3`}
                      placeholder="₹"
                      value={item.utilization}
                      onChange={(e) => {
                        const next = [...d.items];
                        next[idx] = { ...item, utilization: Number(e.target.value) || 0 };
                        set({ items: next });
                      }}
                    />
                    <input
                      className={`${inputCls} col-span-3`}
                      placeholder="Link / Inv #"
                      value={item.receiptLink}
                      onChange={(e) => {
                        const next = [...d.items];
                        next[idx] = { ...item, receiptLink: e.target.value };
                        set({ items: next });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => set({ items: d.items.filter((_, i) => i !== idx) })}
                      className="col-span-1 flex justify-center text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Digital Receipts Folder" value={d.digitalReceiptsFolder} onChange={(v) => set({ digitalReceiptsFolder: v })} />
                <Field label="Verification Status" value={d.verificationStatus} onChange={(v) => set({ verificationStatus: v })} />
              </div>
              <Area label="Participant Reach" value={d.participantReach} onChange={(v) => set({ participantReach: v })} rows={2} />
              <Area label="Financial Efficiency" value={d.financialEfficiency} onChange={(v) => set({ financialEfficiency: v })} rows={2} />
              <Area label="Project Deliverables" value={d.projectDeliverables} onChange={(v) => set({ projectDeliverables: v })} rows={2} />
            </>
          );
        })()}

        {docType === "closing_meeting" && (() => {
          const d = data as ClosingMeetingData;
          const set = (patch: Partial<ClosingMeetingData>) => onDataChange({ ...d, ...patch });
          return (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Date of Meeting" type="date" value={d.dateOfMeeting} onChange={(v) => set({ dateOfMeeting: v })} />
                <Field label="Event Date(s)" value={d.eventDates} onChange={(v) => set({ eventDates: v })} />
              </div>
              <Field label="Event Title" value={d.eventTitle} onChange={(v) => set({ eventTitle: v })} />
              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Organized By" value={d.organizedBy} onChange={(v) => set({ organizedBy: v })} />
                <Field label="Venue / Platform" value={d.venue} onChange={(v) => set({ venue: v })} />
                <Field label="Faculty Coordinator(s)" value={d.facultyCoordinators} onChange={(v) => set({ facultyCoordinators: v })} />
                <Field label="Student Coordinator(s)" value={d.studentCoordinators} onChange={(v) => set({ studentCoordinators: v })} />
              </div>
              <Field label="Target Audience / Domain" value={d.targetAudience} onChange={(v) => set({ targetAudience: v })} />
              <Area label="Brief Description" value={d.briefDescription} onChange={(v) => set({ briefDescription: v })} rows={3} />
              <div className="grid grid-cols-4 gap-2">
                <Field label="Start Time" value={d.startTime} onChange={(v) => set({ startTime: v })} />
                <Field label="End Time" value={d.endTime} onChange={(v) => set({ endTime: v })} />
                <Field label="Duration" value={d.totalDuration} onChange={(v) => set({ totalDuration: v })} />
                <Field label="Participants" value={d.numberOfParticipants} onChange={(v) => set({ numberOfParticipants: v })} />
              </div>
              <StringListEditor label="Challenges Faced" items={d.challengesFaced} onChange={(v) => set({ challengesFaced: v })} />
              <StringListEditor label="Suggestions (Organizing Team)" items={d.teamSuggestions} onChange={(v) => set({ teamSuggestions: v })} />
              <StringListEditor label="Suggestions (Management)" items={d.managementSuggestions} onChange={(v) => set({ managementSuggestions: v })} />
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className={labelCls}>Faculty Attendance Rows</label>
                  <button
                    type="button"
                    onClick={() => set({ attendance: [...d.attendance, { name: "", designation: "" }] })}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600"
                  >
                    <Plus className="h-3 w-3" /> Add Row
                  </button>
                </div>
                {d.attendance.map((r, i) => (
                  <div key={i} className="grid grid-cols-11 gap-2 items-center">
                    <input
                      className={`${inputCls} col-span-5`}
                      placeholder="Name of Faculty"
                      value={r.name}
                      onChange={(e) => {
                        const next = [...d.attendance];
                        next[i] = { ...r, name: e.target.value };
                        set({ attendance: next });
                      }}
                    />
                    <input
                      className={`${inputCls} col-span-5`}
                      placeholder="Designation"
                      value={r.designation}
                      onChange={(e) => {
                        const next = [...d.attendance];
                        next[i] = { ...r, designation: e.target.value };
                        set({ attendance: next });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => set({ attendance: d.attendance.filter((_, idx) => idx !== i) })}
                      className="col-span-1 text-slate-400 hover:text-red-600 flex justify-center"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </>
          );
        })()}

        {docType === "feedback_form" && (() => {
          const d = data as FeedbackFormData;
          const set = (patch: Partial<FeedbackFormData>) => onDataChange({ ...d, ...patch });
          const ratingOptions = ["", "Excellent", "Good", "Fair", "Satisfactory", "Poor"] as const;
          return (
            <>
              <Field
                label="Feedback Form Title"
                value={d.formTitle}
                onChange={(v) => set({ formTitle: v })}
                placeholder="e.g. Hands-On GenAI Workshop"
              />

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className={labelCls}>
                    Evaluation Criteria (click a rating to pre-check, or leave Blank)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      set({
                        criteria: [...d.criteria, { label: "", selectedRating: "" }],
                      })
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600"
                  >
                    <Plus className="h-3 w-3" /> Add Criterion
                  </button>
                </div>

                {d.criteria.map((row, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-slate-400 w-5 text-center shrink-0">
                        {i + 1}
                      </span>
                      <input
                        className={inputCls}
                        placeholder="e.g. Quality of session"
                        value={row.label}
                        onChange={(e) => {
                          const next = [...d.criteria];
                          next[i] = { ...row, label: e.target.value };
                          set({ criteria: next });
                        }}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          set({ criteria: d.criteria.filter((_, idx) => idx !== i) })
                        }
                        className="p-1.5 text-slate-400 hover:text-red-600 shrink-0"
                        title="Remove criterion"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1 pl-7">
                      {ratingOptions.map((opt) => {
                        const active = (row.selectedRating || "") === opt;
                        return (
                          <button
                            key={opt || "blank"}
                            type="button"
                            onClick={() => {
                              const next = [...d.criteria];
                              next[i] = { ...row, selectedRating: opt };
                              set({ criteria: next });
                            }}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-colors ${
                              active
                                ? "bg-blue-600 text-white border-blue-600"
                                : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                            }`}
                          >
                            {opt || "Blank"}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <Area
                label="Comments Prompt"
                value={d.commentsPrompt}
                onChange={(v) => set({ commentsPrompt: v })}
                rows={2}
              />
              <Area
                label="Pre-filled Comments (leave blank for 3 writing lines)"
                value={d.commentsText}
                onChange={(v) => set({ commentsText: v })}
                rows={3}
                placeholder="Optional — leave empty to print blank lines."
              />
            </>
          );
        })()}

        {docType === "notice" && (() => {
          const d = data as NoticeData;
          const set = (patch: Partial<NoticeData>) => onDataChange({ ...d, ...patch });
          return (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Notice Date" type="date" value={d.date} onChange={(v) => set({ date: v })} />
                <Field label="To (Audience)" value={d.audience} onChange={(v) => set({ audience: v })} />
              </div>
              <Field label="Subject" value={d.subject} onChange={(v) => set({ subject: v })} />
              <StringListEditor label="Notice Body Paragraphs" items={d.bodyParagraphs} onChange={(v) => set({ bodyParagraphs: v })} />
            </>
          );
        })()}

        {docType === "project_proposal" && (() => {
          const d = data as ProjectProposalData;
          const set = (patch: Partial<ProjectProposalData>) => onDataChange({ ...d, ...patch });
          return (
            <>
              <Area label="Overview" value={d.overview} onChange={(v) => set({ overview: v })} rows={3} />
              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Project Title" value={d.projectTitle} onChange={(v) => set({ projectTitle: v })} />
                <Field label="Track / Domain" value={d.trackDomain} onChange={(v) => set({ trackDomain: v })} />
                <Field label="Technical Lead(s)" value={d.technicalLeads} onChange={(v) => set({ technicalLeads: v })} />
                <Field label="Core Team Members" value={d.coreTeamMembers} onChange={(v) => set({ coreTeamMembers: v })} />
                <Field label="Proposed Duration" value={d.proposedDuration} onChange={(v) => set({ proposedDuration: v })} />
                <Field label="Faculty Mentor" value={d.facultyMentor} onChange={(v) => set({ facultyMentor: v })} />
              </div>
              <Area label="Concept Idea" value={d.conceptIdea} onChange={(v) => set({ conceptIdea: v })} rows={3} />
              <Area label="Problem Statement & Novelty" value={d.problemStatementNovelty} onChange={(v) => set({ problemStatementNovelty: v })} rows={3} />
              <div className="grid grid-cols-3 gap-2">
                <Field label="Hardware" value={d.hardwareMicrocontrollers} onChange={(v) => set({ hardwareMicrocontrollers: v })} />
                <Field label="Software" value={d.softwareFrameworks} onChange={(v) => set({ softwareFrameworks: v })} />
                <Field label="Compute" value={d.computeServices} onChange={(v) => set({ computeServices: v })} />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className={labelCls}>Budget Table</label>
                  <button
                    type="button"
                    onClick={() =>
                      set({ budgetItems: [...d.budgetItems, { description: "", quantity: "1", unitCost: "0", totalCost: "0" }] })
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600"
                  >
                    <Plus className="h-3 w-3" /> Add Component
                  </button>
                </div>
                {d.budgetItems.map((b, i) => (
                  <div key={i} className="grid grid-cols-12 gap-1.5 items-center">
                    <input
                      className={`${inputCls} col-span-5`}
                      placeholder="Component"
                      value={b.description}
                      onChange={(e) => {
                        const next = [...d.budgetItems];
                        next[i] = { ...b, description: e.target.value };
                        set({ budgetItems: next });
                      }}
                    />
                    <input
                      className={`${inputCls} col-span-2`}
                      placeholder="Qty"
                      value={b.quantity}
                      onChange={(e) => {
                        const next = [...d.budgetItems];
                        next[i] = { ...b, quantity: e.target.value };
                        set({ budgetItems: next });
                      }}
                    />
                    <input
                      className={`${inputCls} col-span-2`}
                      placeholder="Unit"
                      value={b.unitCost}
                      onChange={(e) => {
                        const next = [...d.budgetItems];
                        next[i] = { ...b, unitCost: e.target.value };
                        set({ budgetItems: next });
                      }}
                    />
                    <input
                      className={`${inputCls} col-span-2`}
                      placeholder="Total"
                      value={b.totalCost}
                      onChange={(e) => {
                        const next = [...d.budgetItems];
                        next[i] = { ...b, totalCost: e.target.value };
                        set({ budgetItems: next });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => set({ budgetItems: d.budgetItems.filter((_, idx) => idx !== i) })}
                      className="col-span-1 text-slate-400 hover:text-red-600 flex justify-center"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <Field label="Total Project Financial Request" value={d.totalFinancialRequest} onChange={(v) => set({ totalFinancialRequest: v })} />
              <Area label="Sourcing Strategy" value={d.sourcingStrategy} onChange={(v) => set({ sourcingStrategy: v })} rows={2} />
              <Area label="Lab Access Requests" value={d.labAccessRequests} onChange={(v) => set({ labAccessRequests: v })} rows={2} />
              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Architecture Link" value={d.architectureBlueprintsLink} onChange={(v) => set({ architectureBlueprintsLink: v })} />
                <Field label="Demo Video Link" value={d.demoVideoLink} onChange={(v) => set({ demoVideoLink: v })} />
                <Field label="Academic Paper Link" value={d.academicPapersLink} onChange={(v) => set({ academicPapersLink: v })} />
                <Field label="Libraries / Datasheets" value={d.librariesDatasheetsLink} onChange={(v) => set({ librariesDatasheetsLink: v })} />
              </div>
              <Area label="Conclusion" value={d.conclusion} onChange={(v) => set({ conclusion: v })} rows={3} />
            </>
          );
        })()}

        {docType === "report" && (() => {
          const d = data as ReportData;
          const set = (patch: Partial<ReportData>) => onDataChange({ ...d, ...patch });
          return (
            <>
              <Field label="Activity / Event Title" value={d.activityTitle} onChange={(v) => set({ activityTitle: v })} />
              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Organizing Body" value={d.organizingBody} onChange={(v) => set({ organizingBody: v })} />
                <Field label="Date & Time" value={d.dateTime} onChange={(v) => set({ dateTime: v })} />
                <Field label="Venue / Platform" value={d.venuePlatform} onChange={(v) => set({ venuePlatform: v })} />
                <Field label="Total Participation" value={d.totalParticipation} onChange={(v) => set({ totalParticipation: v })} />
              </div>
              <Field label="Target Audience" value={d.targetAudience} onChange={(v) => set({ targetAudience: v })} />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className={labelCls}>Guest Speakers / Resource Persons</label>
                  <button
                    type="button"
                    onClick={() => set({ speakers: [...d.speakers, { name: "", designationAffiliation: "", topic: "" }] })}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600"
                  >
                    <Plus className="h-3 w-3" /> Add Speaker
                  </button>
                </div>
                {d.speakers.map((s, i) => (
                  <div key={i} className="grid grid-cols-12 gap-1.5 items-center">
                    <input
                      className={`${inputCls} col-span-3`}
                      placeholder="Name"
                      value={s.name}
                      onChange={(e) => {
                        const next = [...d.speakers];
                        next[i] = { ...s, name: e.target.value };
                        set({ speakers: next });
                      }}
                    />
                    <input
                      className={`${inputCls} col-span-4`}
                      placeholder="Designation, Org"
                      value={s.designationAffiliation}
                      onChange={(e) => {
                        const next = [...d.speakers];
                        next[i] = { ...s, designationAffiliation: e.target.value };
                        set({ speakers: next });
                      }}
                    />
                    <input
                      className={`${inputCls} col-span-4`}
                      placeholder="Topic"
                      value={s.topic}
                      onChange={(e) => {
                        const next = [...d.speakers];
                        next[i] = { ...s, topic: e.target.value };
                        set({ speakers: next });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => set({ speakers: d.speakers.filter((_, idx) => idx !== i) })}
                      className="col-span-1 text-slate-400 hover:text-red-600 flex justify-center"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <StringListEditor label="Objectives of the Event" items={d.objectives} onChange={(v) => set({ objectives: v })} />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className={labelCls}>Detailed Session Summary</label>
                  <button
                    type="button"
                    onClick={() => set({ sessionSummary: [...d.sessionSummary, { sessionTitle: "", details: "" }] })}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600"
                  >
                    <Plus className="h-3 w-3" /> Add Session
                  </button>
                </div>
                {d.sessionSummary.map((s, i) => (
                  <div key={i} className="rounded-lg border border-slate-200 p-2.5 space-y-1.5 bg-slate-50/70">
                    <div className="flex gap-2">
                      <input
                        className={inputCls}
                        placeholder="Session Title"
                        value={s.sessionTitle}
                        onChange={(e) => {
                          const next = [...d.sessionSummary];
                          next[i] = { ...s, sessionTitle: e.target.value };
                          set({ sessionSummary: next });
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => set({ sessionSummary: d.sessionSummary.filter((_, idx) => idx !== i) })}
                        className="p-2 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      className={inputCls}
                      placeholder="Session details"
                      value={s.details}
                      onChange={(e) => {
                        const next = [...d.sessionSummary];
                        next[i] = { ...s, details: e.target.value };
                        set({ sessionSummary: next });
                      }}
                    />
                  </div>
                ))}
              </div>

              <Area label="Participant Outcomes & Feedback" value={d.outcomesSummary} onChange={(v) => set({ outcomesSummary: v })} rows={2} />
              <Area label="Conclusion" value={d.conclusion} onChange={(v) => set({ conclusion: v })} rows={3} />
            </>
          );
        })()}
      </fieldset>

      {/* Signatories Block */}
      {docType !== "application" && docType !== "feedback_form" && docType !== "closing_meeting" && (
        <fieldset className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-xs">
          <legend className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
            Signatories
          </legend>
          <div className="grid grid-cols-2 gap-2.5">
            <Field
              label="Club Advisor"
              value={signatories.advisorName}
              onChange={(v) => onSignatoriesChange({ advisorName: v })}
            />
            <Field
              label="SDP Head"
              value={signatories.sdpHeadName}
              onChange={(v) => onSignatoriesChange({ sdpHeadName: v })}
            />
            {docType === "project_proposal" && (
              <Field
                label="Technical Lead"
                value={signatories.technicalLeadName}
                onChange={(v) => onSignatoriesChange({ technicalLeadName: v })}
              />
            )}
            {(docType === "report" || docType === "notice") && (
              <Field
                label="Principal"
                value={signatories.principalName}
                onChange={(v) => onSignatoriesChange({ principalName: v })}
              />
            )}
          </div>
        </fieldset>
      )}
    </div>
  );
}
