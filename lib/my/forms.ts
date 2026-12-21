/** The request catalogue on Forms and requests. Each one is logged as a Connect case for the right team. */
export type FormKind = { name: string; description: string; category: string; team: string };
export const FORM_CATALOGUE: FormKind[] = [
  { name: "Enrolment support", description: "Get help choosing or changing units.", category: "enrolment", team: "Registry" },
  { name: "Course withdrawal", description: "Withdraw from your course entirely.", category: "enrolment", team: "Registry" },
  { name: "Leave of absence", description: "Pause your studies for a period.", category: "enrolment", team: "Registry" },
  { name: "Requisite waiver", description: "Ask for a prerequisite to be waived.", category: "academic", team: "Student Success" },
  { name: "Overload or underload enrolment", description: "Study more or fewer than four units.", category: "enrolment", team: "Registry" },
  { name: "Special consideration", description: "Illness or circumstances affecting an assessment.", category: "academic", team: "Student Success" },
  { name: "Extension request", description: "More time on a specific assessment.", category: "academic", team: "Student Success" },
  { name: "Change of personal details", description: "Update your name, address or contacts.", category: "documents", team: "Registry" },
  { name: "Credit transfer or RPL", description: "Recognition of prior learning.", category: "enrolment", team: "Registry" },
  { name: "Payment plan", description: "Split your fees into instalments.", category: "fees", team: "Finance" },
  { name: "Complaint or feedback", description: "Raise a concern or tell us what worked.", category: "complaint", team: "Governance" },
];
export const formByName = (name: string) => FORM_CATALOGUE.find((f) => f.name === name);
