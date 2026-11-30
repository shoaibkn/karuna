import type { Condition, CommitmentKind, Species, Urgency } from "./enums";

type SpeciesMeta = { label: string; nativeLabel: string };
type Meta = { label: string; nativeLabel: string };

export const SPECIES_META: Record<Species, SpeciesMeta> = {
  dog: { label: "Dog", nativeLabel: "कुत्ता" },
  cat: { label: "Cat", nativeLabel: "बिल्ली" },
  cow: { label: "Cow", nativeLabel: "गाय" },
  bird: { label: "Bird", nativeLabel: "पक्षी" },
  other: { label: "Other animal", nativeLabel: "अन्य जानवर" },
};

export const CONDITION_META: Record<Condition, Meta> = {
  injured: { label: "Injured", nativeLabel: "घायल" },
  sick: { label: "Sick", nativeLabel: "बीमार" },
  starving: { label: "Starving", nativeLabel: "भूखा" },
  abandoned: { label: "Abandoned", nativeLabel: "छोड़ा हुआ" },
  trapped: { label: "Trapped", nativeLabel: "फंसा हुआ" },
  abuse: { label: "Being abused", nativeLabel: "प्रताड़ित" },
};

export const URGENCY_META: Record<Urgency, Meta> = {
  critical: { label: "Critical", nativeLabel: "अत्यावश्यक" },
  high: { label: "High", nativeLabel: "उच्च" },
  medium: { label: "Medium", nativeLabel: "मध्यम" },
  low: { label: "Low", nativeLabel: "कम" },
};

export const COMMITMENT_META: Record<CommitmentKind, Meta> = {
  rescue: { label: "Rescue", nativeLabel: "बचाव" },
  foster: { label: "Foster", nativeLabel: "पालना" },
  transport: { label: "Transport", nativeLabel: "परिवहन" },
  funding: { label: "Funding", nativeLabel: "आर्थिक सहायता" },
  medical: { label: "Medical care", nativeLabel: "चिकित्सा" },
  feeding: { label: "Feeding", nativeLabel: "खाना" },
};

export const URGENCY_ORDER: Record<Urgency, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};
