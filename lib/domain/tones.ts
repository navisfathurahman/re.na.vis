import type { ApplicationStatus, Priority } from "./constants";
import type { Tone } from "@/components/ui/surface";

export const STATUS_TONE: Record<ApplicationStatus, Tone> = {
  Saved: "neutral",
  Researching: "slate",
  Preparing: "clay",
  Applied: "ocean",
  Interview: "ocean",
  Assessment: "ochre",
  Offer: "ocean",
  Accepted: "ocean",
  Rejected: "rust",
  Expired: "neutral",
  Withdrawn: "neutral",
};

export const PRIORITY_TONE: Record<Priority, Tone> = { Critical: "rust", High: "clay", Medium: "neutral", Low: "neutral" };
