export type TributeStatus = "pending" | "approved" | "rejected" | "archived";

export interface Tribute {
  id: string;
  reference_no: string;
  full_name: string;
  relationship: string | null;
  organisation: string | null;
  tribute_title: string;
  tribute_text: string;
  original_text: string;
  internal_notes: string | null;
  photo_path: string | null;
  consent: boolean;
  status: TributeStatus;
  included_in_programme: boolean;
  programme_order: number | null;
  submitted_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
}

export interface ProgrammeConfig {
  id: number;
  cover_heading: string;
  cover_subject: string;
  cover_subtitle: string;
  portrait_path: string | null;
  family_announcement: string | null;
  updated_at: string;
}

export interface ExportLog {
  id: string;
  exported_at: string;
  exported_by: string | null;
  format: string;
  tribute_count: number;
  detail: Record<string, unknown> | null;
}

export interface TributeSubmissionInput {
  fullName: string;
  relationship: string;
  organisation: string;
  tributeTitle: string;
  tributeText: string;
  photoPath: string | null;
}

export interface SubmissionResult {
  status: "ok";
  reference_no: string;
  submitted_at?: string;
}

export interface FieldError {
  field: string;
  message: string;
}
