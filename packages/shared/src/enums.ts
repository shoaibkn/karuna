export const SPECIES = ["dog", "cat", "cow", "bird", "other"] as const;
export type Species = (typeof SPECIES)[number];

export const CONDITIONS = [
  "injured",
  "sick",
  "starving",
  "abandoned",
  "trapped",
  "abuse",
] as const;
export type Condition = (typeof CONDITIONS)[number];

export const URGENCIES = ["critical", "high", "medium", "low"] as const;
export type Urgency = (typeof URGENCIES)[number];

export const CASE_STATUSES = [
  "open",
  "assigned",
  "in_progress",
  "rescued",
  "closed_unresolved",
  "closed_duplicate",
] as const;
export type CaseStatus = (typeof CASE_STATUSES)[number];

export const COMMITMENT_KINDS = [
  "rescue",
  "foster",
  "transport",
  "funding",
  "medical",
  "feeding",
] as const;
export type CommitmentKind = (typeof COMMITMENT_KINDS)[number];

export const COMMITMENT_STATUSES = ["offered", "accepted", "declined", "fulfilled"] as const;
export type CommitmentStatus = (typeof COMMITMENT_STATUSES)[number];

export const ORG_KINDS = ["ngo", "shelter", "clinic", "collective"] as const;
export type OrgKind = (typeof ORG_KINDS)[number];

export const ORG_ROLES = ["owner", "admin", "responder", "member"] as const;
export type OrgRole = (typeof ORG_ROLES)[number];

export const ANIMAL_STATUSES = [
  "shelter",
  "foster",
  "adopted",
  "released",
  "deceased",
] as const;
export type AnimalStatus = (typeof ANIMAL_STATUSES)[number];

export const ADOPTION_STATUSES = [
  "submitted",
  "reviewing",
  "home_check",
  "approved",
  "rejected",
  "completed",
] as const;
export type AdoptionStatus = (typeof ADOPTION_STATUSES)[number];

export const LOCALES = ["en", "hi"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export const ACTIVE_CASE_STATUSES = [
  "open",
  "assigned",
  "in_progress",
] as const satisfies readonly CaseStatus[];

export const TERMINAL_CASE_STATUSES = [
  "rescued",
  "closed_unresolved",
  "closed_duplicate",
] as const satisfies readonly CaseStatus[];

export function isActiveCase(status: CaseStatus): boolean {
  return (ACTIVE_CASE_STATUSES as readonly CaseStatus[]).includes(status);
}
