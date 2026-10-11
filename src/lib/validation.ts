import type { FieldError, TributeSubmissionInput } from "./types";

export const LIMITS = {
  fullName: { min: 2, max: 120 },
  relationship: { max: 200 },
  organisation: { max: 200 },
  tributeTitle: { min: 3, max: 200 },
  tributeText: { min: 40, max: 12000 },
  internalNotes: { max: 4000 },
} as const;

function length(value: string): number {
  return value.trim().length;
}

export function validateSubmission(
  input: TributeSubmissionInput,
): FieldError[] {
  const errors: FieldError[] = [];

  if (length(input.fullName) < LIMITS.fullName.min) {
    errors.push({
      field: "fullName",
      message: "Please enter your full name.",
    });
  } else if (length(input.fullName) > LIMITS.fullName.max) {
    errors.push({
      field: "fullName",
      message: `Full name must be ${LIMITS.fullName.max} characters or fewer.`,
    });
  }

  if (length(input.tributeTitle) < LIMITS.tributeTitle.min) {
    errors.push({
      field: "tributeTitle",
      message: "Please give your tribute a short title.",
    });
  } else if (length(input.tributeTitle) > LIMITS.tributeTitle.max) {
    errors.push({
      field: "tributeTitle",
      message: `Tribute title must be ${LIMITS.tributeTitle.max} characters or fewer.`,
    });
  }

  if (length(input.tributeText) < LIMITS.tributeText.min) {
    errors.push({
      field: "tributeText",
      message: `Your tribute must be at least ${LIMITS.tributeText.min} characters.`,
    });
  } else if (length(input.tributeText) > LIMITS.tributeText.max) {
    errors.push({
      field: "tributeText",
      message: `Your tribute must be ${LIMITS.tributeText.max} characters or fewer.`,
    });
  }

  if (length(input.relationship) > LIMITS.relationship.max) {
    errors.push({
      field: "relationship",
      message: `Relationship must be ${LIMITS.relationship.max} characters or fewer.`,
    });
  }

  if (length(input.organisation) > LIMITS.organisation.max) {
    errors.push({
      field: "organisation",
      message: `Organisation must be ${LIMITS.organisation.max} characters or fewer.`,
    });
  }

  return errors;
}

export function friendlySubmitError(code: string): string {
  switch (code) {
    case "CONSENT_REQUIRED":
      return "Please confirm the consent statement before submitting.";
    case "INVALID_NAME":
      return "Please check the full name you entered.";
    case "INVALID_TITLE":
      return "Please check the tribute title you entered.";
    case "INVALID_TEXT":
      return "Please check the tribute text — it is either too short or too long.";
    case "INVALID_RELATIONSHIP":
      return "Please check the relationship field — it is too long.";
    case "INVALID_ORGANISATION":
      return "Please check the organisation field — it is too long.";
    case "INVALID_PHOTO":
      return "The photograph could not be accepted. Please try a JPG, PNG or WebP image under 5MB.";
    case "DUPLICATE_SUBMISSION":
      return "This tribute appears to have already been submitted. Please wait a moment before trying again.";
    default:
      return "We could not send your tribute right now. Please try again in a moment.";
  }
}
