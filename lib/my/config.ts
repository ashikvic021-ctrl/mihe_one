/** Academic rules shown in My MIHE. Period dates come from the database (data.period). */
export const MAX_UNITS = 4;
export const ATTENDANCE_THRESHOLD = 80;
export const PASS_MARK = 50;
export const VISA_REMINDER_DAYS = 90;
export const LMS_URL = "https://lms.mihe.invalid";

/** MIHE ONE grade bands (the same ones Registry uses). */
export const GRADES = [
  { code: "HD", label: "High distinction", min: 80, points: 7 },
  { code: "D", label: "Distinction", min: 70, points: 6 },
  { code: "C", label: "Credit", min: 60, points: 5 },
  { code: "P", label: "Pass", min: 50, points: 4 },
  { code: "N", label: "Fail", min: 0, points: 0 },
] as const;

export function gradeFor(mark: number) {
  return GRADES.find((g) => mark >= g.min) || GRADES[GRADES.length - 1];
}
