import {
  DEFAULT_ACADEMIC_YEAR,
  DEFAULT_SEMESTER,
  DEFAULT_SIGNATORIES,
  type DocType,
} from "./constants";
import type { DocumentDataMap, DocumentPayload } from "./schemas";
import { isoToday } from "./utils";

export function getDefaultDocumentData<T extends DocType>(docType: T): DocumentDataMap[T] {
  const defaults: DocumentDataMap = {
    application: {
      filename: "AIML_Application",
      recipientDesignation: "The Principal / Head of Department",
      institutionName: "Dhole Patil College of Engineering",
      cityState: "Pune, Maharashtra",
      subject: "Request for Permission to Organize AI & ML Club Activity",
      salutation: "Respected Sir/Madam,",
      openingParagraph:
        'I am writing on behalf of AI & ML Club to formally request approval and support for conducting an upcoming workshop titled "Hands-On AI & Machine Learning Workshop" scheduled to take place on [Date/Date Range].',
      detailsIntro:
        "The key objectives and details of the proposed activity are outlined below:",
      targetAudience: "Students across departments",
      expectedAttendance: "80–100 participants",
      venue: "Seminar Hall, A-Block",
      estimatedBudget: "To be confirmed",
      closingParagraph:
        "We kindly request you to grant us permission to organize this activity and provide the necessary facilities and support.",
      applicantName: "",
      applicantDesignation: "Student Lead, AI & ML Club",
      applicantDepartment: "Department of AI & ML, DPCOE",
    },

    budget_utilization: {
      filename: "AIML_Budget_Utilization_Record",
      eventTitle: "[Insert Event / Technical Session / Project Name]",
      eventDate: isoToday(),
      executiveSummary:
        "This document provides an itemized account of financial allocations, actual line-item expenditures, and remaining balances for the event organized by the AI & ML Club. It serves to track individual expenses, verify billing documentation, and record overall financial execution for this specific initiative.",
      items: [
        { description: "Auditorium Banner Printing", utilization: 0, receiptLink: "[Link to Receipt / Inv #]" },
        { description: "Guest Speaker Memento & Travel", utilization: 0, receiptLink: "[Link to Receipt / Inv #]" },
        { description: "Participant Refreshments & Snacks", utilization: 0, receiptLink: "[Link to Receipt / Inv #]" },
        { description: "Winner Cash Prizes & Trophies", utilization: 0, receiptLink: "[Link to Receipt / Inv #]" },
        { description: "Cloud API Credits / Workshop Datasets", utilization: 0, receiptLink: "[Link to Receipt / Inv #]" },
      ],
      digitalReceiptsFolder: "[Insert Google Drive Link to Uploaded Bills / Invoices]",
      verificationStatus: "Pending",
      participantReach: "[Summary of total participants, teams, or audience reached during the initiative].",
      financialEfficiency: "[Summary of budget utilization efficiency and cost savings achieved for this event].",
      projectDeliverables: "[Summary of prototypes built, competition standings, or key milestones accomplished].",
    },

    closing_meeting: {
      filename: "AIML_Closing_Meeting_Report",
      dateOfMeeting: isoToday(),
      eventTitle: "[Insert Full Title / Name of the Event]",
      organizedBy: "AI & ML Club",
      eventDates: isoToday(),
      venue: "Seminar Hall, DPCOE",
      facultyCoordinators: DEFAULT_SIGNATORIES.advisorName,
      studentCoordinators: "",
      targetAudience: "SE / TE / BE Students, Department of AI & ML",
      briefDescription:
        "Provide a detailed summary of the event, outlining its primary goals, key activities, guest speakers or trainers involved, core takeaways, and overall outcomes achieved.",
      startTime: "10:00 AM",
      endTime: "04:00 PM",
      totalDuration: "6 Hours",
      numberOfParticipants: "",
      challengesFaced: [
        "List any technical, scheduling, or resource challenges encountered during planning or execution.",
      ],
      teamSuggestions: [
        "List recommendations and feedback from organizing team members to improve future events.",
      ],
      managementSuggestions: [
        "Include key feedback, suggestions, and guidance provided by management during the closing meeting.",
      ],
      attendance: [
        { name: DEFAULT_SIGNATORIES.advisorName, designation: "Club Advisor" },
        { name: DEFAULT_SIGNATORIES.sdpHeadName, designation: "SDP Head" },
        { name: "", designation: "" },
        { name: "", designation: "" },
        { name: "", designation: "" },
      ],
    },

    feedback_form: {
      filename: "AIML_Feedback_Form",
      formTitle: "[Title of feedback form].",
      scaleLabels: ["Excellent", "Good", "Fair", "Satisfactory", "Poor"],
      criteria: [
        { label: "Quality of session", selectedRating: "" },
        { label: "Content delivery", selectedRating: "" },
        { label: "Relevance in the current scenario", selectedRating: "" },
        { label: "Interaction of speaker", selectedRating: "" },
        { label: "Overall usefulness of the session", selectedRating: "" },
      ],
      commentsPrompt:
        "Please share any additional feedback, topics of interest, or suggestions for future workshops:",
      commentsText: "",
    },

    notice: {
      filename: "AIML_Notice",
      date: isoToday(),
      audience: "All Students & Faculty Members",
      subject: "[Insert Subject of the Notice]",
      bodyParagraphs: [
        "This is to inform all students and faculty members about the upcoming scheduled event and activities organized by the AI & ML Club.",
      ],
    },

    project_proposal: {
      filename: "AIML_Project_Proposal",
      overview:
        "This document serves as a formal technical project proposal submitted by student members of the AI & ML Club at Dhole Patil College of Engineering, Pune. It outlines the system architecture, core engineering objectives, resource requirements, budget breakdown, and execution timeline for official review, evaluation, and endorsement by the faculty advisory board.",
      projectTitle: "[Project Title]",
      trackDomain: "Software / Hardware / AI & ML",
      technicalLeads: "",
      coreTeamMembers: "",
      proposedDuration: "30 Days",
      facultyMentor: DEFAULT_SIGNATORIES.advisorName,
      conceptIdea:
        "Provide a detailed explanation of the proposed system, core functionality, intended application, and target audience or end-users.",
      problemStatementNovelty:
        "Define the specific engineering or technical challenge addressed and highlight how this approach improves upon existing methods or benchmarks.",
      hardwareMicrocontrollers: "e.g., Raspberry Pi 4, ESP32, Sensors (if applicable)",
      softwareFrameworks: "e.g., Python, PyTorch, Next.js, TypeScript",
      computeServices: "e.g., Local Edge Processing, Google Colab, Cloud APIs",
      budgetItems: [
        { description: "Hardware Component / Microcontroller / Sensor 1", quantity: "1", unitCost: "0", totalCost: "0" },
        { description: "Display / Interface / Module 2", quantity: "1", unitCost: "0", totalCost: "0" },
        { description: "Accessories / Cables / Power Supply / Misc", quantity: "1", unitCost: "0", totalCost: "0" },
      ],
      totalFinancialRequest: "₹ 0",
      sourcingStrategy:
        "Procurement via DPCOE AI & ML Club lab inventory, direct student purchase, or open-source resources.",
      labAccessRequests:
        "Specify required lab facility access, specialized equipment, soldering workbenches, or GPU workstations.",
      sprintCommitment:
        "The technical team commits to completing the core functional working prototype within the stipulated 30-day development window. The project will undergo mid-sprint review at Day 15 and final demonstration vetting by the AI & ML Club technical panel at Day 30.",
      milestones: [
        { phase: "Day 1–7 (Phase 1)", description: "Component sourcing, architecture validation, and baseline environment setup." },
        { phase: "Day 8–18 (Phase 2)", description: "Hardware integration, circuit wiring, core algorithm development, and initial module testing." },
        { phase: "Day 19–25 (Phase 3)", description: "System optimization, edge deployment, interface refinement, and end-to-end testing." },
        { phase: "Day 26–30 (Phase 4)", description: "Final vetting demo, technical documentation, code repository release, and club showcase." },
      ],
      architectureDiagramNote: "Insert System Architecture Diagram / Block Diagram Image Here",
      circuitSchematicNote: "Insert Circuit Schematic / Electrical Wiring Diagram Image Here",
      prototypeVisualsNote: "Insert 3D CAD Render / Enclosure Design / Physical Prototype Photo Here",
      architectureBlueprintsLink: "",
      demoVideoLink: "",
      academicPapersLink: "",
      librariesDatasheetsLink: "",
      conclusion:
        "In conclusion, this project proposal presents a structured technical framework designed to deliver a robust, functional prototype within the specified timeframe. By combining rigorous engineering practices, optimal hardware/software resource utilization, and clear project milestones, the team is fully prepared to execute the project successfully upon final review and approval.",
    },

    report: {
      filename: "AIML_Activity_Report",
      activityTitle: "[Insert Event, Workshop, Seminar, or Activity Title]",
      organizingBody: "AI & ML Club, DPCOE",
      dateTime: `${isoToday()} | 10:00 AM to 04:00 PM`,
      venuePlatform: "Seminar Hall, DPCOE",
      targetAudience: "Students across departments",
      totalParticipation: "[Insert count of participants, faculty, or guests]",
      speakersIntro: "Details of invited resource persons, guest speakers, trainers, or event leads:",
      speakers: [],
      objectives: [
        "To state the primary goals and intended learning outcomes of the event or activity.",
        "To provide practical knowledge, skill development, or collaborative exposure to participants.",
        "To foster student engagement, teamwork, and active participation within the community.",
        "To evaluate project deliverables, interactive sessions, or competition outcomes.",
        "To gather feedback and establish future action items for upcoming activities.",
      ],
      sessionSummary: [
        {
          sessionTitle: "Inauguration / Opening Session",
          details: "Overview of opening remarks, objectives introduced, and initial proceedings.",
        },
        {
          sessionTitle: "Core Technical / Activity Session",
          details: "Summary of key presentations, hands-on tasks, demonstrations, or main events.",
        },
      ],
      outcomesSummary:
        "Media gallery highlighting keynote addresses, hands-on activities, interactive discussions, and participant engagement.",
      conclusion:
        "The event concluded successfully with positive engagement from participants. The club will continue to host initiatives supporting skill enhancement and professional growth based on the outcomes achieved during this program.",
      suggestedCaptions: [],
    },
  };

  return defaults[docType];
}

export function createDefaultPayload<T extends DocType>(docType: T): DocumentPayload<T> {
  return {
    docType,
    header: {
      academicYear: DEFAULT_ACADEMIC_YEAR,
      semester: DEFAULT_SEMESTER,
      date: isoToday(),
    },
    signatories: {
      advisorName: DEFAULT_SIGNATORIES.advisorName,
      sdpHeadName: DEFAULT_SIGNATORIES.sdpHeadName,
      principalName: DEFAULT_SIGNATORIES.principalName,
      technicalLeadName: DEFAULT_SIGNATORIES.technicalLeadName,
    },
    data: getDefaultDocumentData(docType),
    photos: [],
  };
}
