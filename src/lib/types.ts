export const DEPARTMENTS = [
  "Cold Room A",
  "Cold Room B",
  "Dispatch",
  "Inventory",
  "Quality Control",
] as const;

export type Department = (typeof DEPARTMENTS)[number];

export type UserRole = "manager" | "employee";

export interface SessionUser {
  role: UserRole;
  employeeId?: string;
  employeeCode?: string;
  name: string;
  department?: Department;
  roleTitle?: string;
  exp: number;
}

export interface EmployeeRecord {
  id: string;
  employee_code: string;
  name: string;
  role_title: string;
  department: Department;
  created_at: string;
}

export interface ReviewRecord {
  id: string;
  employee_id: string;
  review_month: string; // YYYY-MM-01
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  created_at: string;
  updated_at: string;
}

export interface AiNeedsAttentionItem {
  employeeCode: string;
  name: string;
  department: string;
  previousAvg: number;
  currentAvg: number;
  weakestDimension: "Output Quality" | "Attendance" | "Teamwork";
  reason: string;
  oneOnOneQuestions: string[];
}

export interface AiHiddenPatternItem {
  title: string;
  category: "process_issue" | "individual_effort" | "positive_trend";
  affectedDepartment: string;
  mentionedByCount: number;
  evidenceSummary: string;
  suggestedAction: string;
}

export interface AiBrightSpotItem {
  employeeCode: string;
  name: string;
  department: string;
  currentAvg: number;
  highlight: string;
}

export interface AiMonthlySummary {
  teamPulse: string;
  needsAttention: AiNeedsAttentionItem[];
  hiddenPatterns: AiHiddenPatternItem[];
  brightSpots: AiBrightSpotItem[];
}

export interface AiSummaryEnvelope {
  summary: AiMonthlySummary;
  modelUsed: string;
  generatedAt: string;
  reviewsSnapshotCount: number;
  cached: boolean;
  isOutdated: boolean;
}

export interface ManagerDirectoryRow {
  employee: EmployeeRecord;
  currentReview: ReviewRecord | null;
  previousReview: ReviewRecord | null;
  priorReviews: ReviewRecord[]; // up to 2 prior months for drawer context
  currentAvg: number | null;
  previousAvg: number | null;
  deltaFromPrev: number | null;
  status: "reviewed" | "pending";
}

export interface DepartmentShiftSummary {
  department: Department;
  currentAvg: number;
  previousAvg: number;
  delta: number;
}

export interface ManagerDashboardResponse {
  reviewMonth: string;
  previousMonth: string;
  totalEmployees: number;
  reviewedCount: number;
  pendingCount: number;
  teamAvg: number | null;
  prevTeamAvg: number | null;
  biggestDeptShift: DepartmentShiftSummary | null;
  directory: ManagerDirectoryRow[];
  aiSummary: AiSummaryEnvelope | null;
}

export interface EmployeeTimelinePoint {
  reviewMonth: string;
  shortLabel: string;
  monthLabel: string;
  outputQuality: number;
  attendance: number;
  teamwork: number;
  average: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeTimelineResponse {
  employee: EmployeeRecord;
  currentMonth: string;
  hasCurrentMonthReview: boolean;
  latestAverage: number | null;
  deltaFromPrevious: number | null;
  latestScores: {
    outputQuality: number;
    attendance: number;
    teamwork: number;
  } | null;
  timeline: EmployeeTimelinePoint[]; // newest first
  chartSeries: Array<{
    month: string;
    outputQuality: number;
    attendance: number;
    teamwork: number;
    average: number;
  }>; // chronological (oldest -> newest)
}
