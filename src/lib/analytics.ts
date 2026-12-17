import {
  formatMonthLabel,
  getMonthWindow,
  getPreviousMonth,
} from "./months";
import {
  DEPARTMENTS,
  type Department,
  type DepartmentShiftSummary,
  type EmployeeRecord,
  type ManagerDirectoryRow,
  type ReviewRecord,
} from "./types";

export function round1(value: number): number {
  return Number(value.toFixed(1));
}

export function round2(value: number): number {
  return Number(value.toFixed(2));
}

export function computeReviewAverage(review: {
  output_quality: number;
  attendance: number;
  teamwork: number;
}): number {
  return round2((review.output_quality + review.attendance + review.teamwork) / 3);
}

export function buildManagerDirectory(
  employees: EmployeeRecord[],
  reviews: ReviewRecord[],
  reviewMonth: string
): {
  directory: ManagerDirectoryRow[];
  reviewedCount: number;
  pendingCount: number;
  teamAvg: number | null;
  prevTeamAvg: number | null;
  biggestDeptShift: DepartmentShiftSummary | null;
} {
  const previousMonth = getPreviousMonth(reviewMonth);
  const priorMonths = getMonthWindow(reviewMonth, 2).slice(1); // [prev1, prev2]

  const reviewByEmployeeAndMonth = new Map<string, ReviewRecord>();
  for (const review of reviews) {
    reviewByEmployeeAndMonth.set(`${review.employee_id}:${review.review_month}`, review);
  }

  const directory: ManagerDirectoryRow[] = employees.map((employee) => {
    const currentReview =
      reviewByEmployeeAndMonth.get(`${employee.id}:${reviewMonth}`) ?? null;
    const previousReview =
      reviewByEmployeeAndMonth.get(`${employee.id}:${previousMonth}`) ?? null;

    const priorReviews: ReviewRecord[] = [];
    for (const pm of priorMonths) {
      const r = reviewByEmployeeAndMonth.get(`${employee.id}:${pm}`);
      if (r) priorReviews.push(r);
    }

    const currentAvg = currentReview ? computeReviewAverage(currentReview) : null;
    const previousAvg = previousReview ? computeReviewAverage(previousReview) : null;
    const deltaFromPrev =
      currentAvg !== null && previousAvg !== null
        ? round2(currentAvg - previousAvg)
        : null;

    return {
      employee,
      currentReview,
      previousReview,
      priorReviews,
      currentAvg,
      previousAvg,
      deltaFromPrev,
      status: currentReview ? "reviewed" : "pending",
    };
  });

  const currentAvgs = directory
    .map((row) => row.currentAvg)
    .filter((v): v is number => v !== null);
  const prevAvgs = directory
    .map((row) => row.previousAvg)
    .filter((v): v is number => v !== null);

  const reviewedCount = currentAvgs.length;
  const pendingCount = employees.length - reviewedCount;

  const teamAvg =
    currentAvgs.length > 0
      ? round2(currentAvgs.reduce((acc, n) => acc + n, 0) / currentAvgs.length)
      : null;
  const prevTeamAvg =
    prevAvgs.length > 0
      ? round2(prevAvgs.reduce((acc, n) => acc + n, 0) / prevAvgs.length)
      : null;

  const deptShifts: DepartmentShiftSummary[] = [];
  for (const department of DEPARTMENTS) {
    const rows = directory.filter((r) => r.employee.department === department);
    const currDeptAvgs = rows
      .map((r) => r.currentAvg)
      .filter((v): v is number => v !== null);
    const prevDeptAvgs = rows
      .map((r) => r.previousAvg)
      .filter((v): v is number => v !== null);

    if (currDeptAvgs.length > 0 && prevDeptAvgs.length > 0) {
      const currMean = round2(
        currDeptAvgs.reduce((a, b) => a + b, 0) / currDeptAvgs.length
      );
      const prevMean = round2(
        prevDeptAvgs.reduce((a, b) => a + b, 0) / prevDeptAvgs.length
      );
      deptShifts.push({
        department: department as Department,
        currentAvg: currMean,
        previousAvg: prevMean,
        delta: round2(currMean - prevMean),
      });
    }
  }

  deptShifts.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  const biggestDeptShift = deptShifts[0] ?? null;

  return {
    directory,
    reviewedCount,
    pendingCount,
    teamAvg,
    prevTeamAvg,
    biggestDeptShift,
  };
}

export interface CompactAiEmployeeSnapshot {
  employeeCode: string;
  name: string;
  roleTitle: string;
  department: Department;
  currentMonth: {
    outputQuality: number;
    attendance: number;
    teamwork: number;
    avg: number;
    comment: string;
  } | null;
  previousMonth: {
    outputQuality: number;
    attendance: number;
    teamwork: number;
    avg: number;
    comment: string;
  } | null;
  twoMonthsAgo: {
    avg: number;
    comment: string;
  } | null;
  deltaFromPrevMonth: number | null;
  dimensionDeltas: {
    outputQuality: number;
    attendance: number;
    teamwork: number;
  } | null;
}

export function buildAiPromptSnapshot(
  employees: EmployeeRecord[],
  reviews: ReviewRecord[],
  reviewMonth: string
) {
  const [currMonth, prevMonth, twoMonthsAgoMonth] = getMonthWindow(reviewMonth, 2);

  const reviewMap = new Map<string, ReviewRecord>();
  for (const r of reviews) {
    reviewMap.set(`${r.employee_id}:${r.review_month}`, r);
  }

  const employeeSnapshots: CompactAiEmployeeSnapshot[] = employees.map((emp) => {
    const curr = reviewMap.get(`${emp.id}:${currMonth}`) ?? null;
    const prev = reviewMap.get(`${emp.id}:${prevMonth}`) ?? null;
    const twoAgo = reviewMap.get(`${emp.id}:${twoMonthsAgoMonth}`) ?? null;

    const currAvg = curr ? round1(computeReviewAverage(curr)) : null;
    const prevAvg = prev ? round1(computeReviewAverage(prev)) : null;

    return {
      employeeCode: emp.employee_code,
      name: emp.name,
      roleTitle: emp.role_title,
      department: emp.department,
      currentMonth: curr
        ? {
            outputQuality: curr.output_quality,
            attendance: curr.attendance,
            teamwork: curr.teamwork,
            avg: currAvg!,
            comment: curr.comment,
          }
        : null,
      previousMonth: prev
        ? {
            outputQuality: prev.output_quality,
            attendance: prev.attendance,
            teamwork: prev.teamwork,
            avg: prevAvg!,
            comment: prev.comment,
          }
        : null,
      twoMonthsAgo: twoAgo
        ? {
            avg: round1(computeReviewAverage(twoAgo)),
            comment: twoAgo.comment,
          }
        : null,
      deltaFromPrevMonth:
        currAvg !== null && prevAvg !== null ? round1(currAvg - prevAvg) : null,
      dimensionDeltas:
        curr && prev
          ? {
              outputQuality: curr.output_quality - prev.output_quality,
              attendance: curr.attendance - prev.attendance,
              teamwork: curr.teamwork - prev.teamwork,
            }
          : null,
    };
  });

  const reviewedCount = employeeSnapshots.filter((e) => e.currentMonth !== null).length;

  const departmentAverages = DEPARTMENTS.map((dept) => {
    const deptRows = employeeSnapshots.filter((e) => e.department === dept);
    const currScores = deptRows
      .map((e) => e.currentMonth?.avg)
      .filter((v): v is number => typeof v === "number");
    const prevScores = deptRows
      .map((e) => e.previousMonth?.avg)
      .filter((v): v is number => typeof v === "number");

    const currentAvg =
      currScores.length > 0
        ? round2(currScores.reduce((a, b) => a + b, 0) / currScores.length)
        : null;
    const previousAvg =
      prevScores.length > 0
        ? round2(prevScores.reduce((a, b) => a + b, 0) / prevScores.length)
        : null;

    return {
      department: dept,
      reviewedInDept: currScores.length,
      totalInDept: deptRows.length,
      currentAvg,
      previousAvg,
      delta:
        currentAvg !== null && previousAvg !== null
          ? round2(currentAvg - previousAvg)
          : null,
    };
  });

  const allCurrScores = employeeSnapshots
    .map((e) => e.currentMonth?.avg)
    .filter((v): v is number => typeof v === "number");
  const teamAvg =
    allCurrScores.length > 0
      ? round2(allCurrScores.reduce((a, b) => a + b, 0) / allCurrScores.length)
      : null;

  return {
    reviewMonth,
    reviewMonthLabel: formatMonthLabel(reviewMonth),
    previousMonthLabel: formatMonthLabel(prevMonth),
    twoMonthsAgoLabel: formatMonthLabel(twoMonthsAgoMonth),
    reviewedCount,
    totalEmployees: employees.length,
    teamAvg,
    departmentAverages,
    employees: employeeSnapshots,
  };
}
