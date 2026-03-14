/**
 * DEV SEED DATA
 * 
 * Default values used to auto-fill questionnaires during development.
 * Import the relevant seed and call fillWithDefaults() from the dev toolbar.
 * 
 * These are only used in development — never shipped to production users.
 */

import { HPActionFormData, HPCondition } from "@/hooks/useHPActionForm";
import { IntakeFormData } from "@/hooks/useIntakeForm";

// ─────────────────────────────────────────────────────────────
// HP ACTION SEED
// ─────────────────────────────────────────────────────────────

const devConditions: HPCondition[] = [
  {
    id: "dev-condition-1",
    location: "apartment",
    room: "Bathroom",
    description: "Ceiling leaking water, mold visible around shower tiles for 3+ months.",
  },
  {
    id: "dev-condition-2",
    location: "apartment",
    room: "Kitchen",
    description: "No heat from radiator since October. Temperature drops below 60°F at night.",
  },
  {
    id: "dev-condition-3",
    location: "public_area",
    room: "",
    description: "Broken front door lock — building entrance unsecured for 6 weeks.",
  },
];

export const HP_ACTION_DEV_SEED: Partial<HPActionFormData> = {
  // Step 1: Eligibility
  isNYCProperty: "yes",
  isTenantOrOccupant: "yes",
  isCurrentCondition: "yes",
  hasExistingCase: "no",

  // Step 2: Tenant Info
  tenantName: "Maria Dev Santos",
  apartmentAddress: "123 Test Street",
  apartmentNumber: "4B",
  floor: "4th",
  borough: "brooklyn",
  tenantEmail: "dev@example.com",
  phoneHome: "(555) 123-4567",
  phoneWork: "(555) 987-6543",

  // Step 3: Child Under Six
  childUnderSix: "lives_here",
  childName: "Sofia",
  childAge: "3 years old",

  // Step 4: Access
  accessContact: "tenant",
  accessContactName: "",
  accessContactPhone: "",

  // Step 5: Inspection Times
  inspectionTimes: ["weekday_9_1", "weekend_9_5"],

  // Step 6: Conditions
  conditions: devConditions,

  // Step 7: Affirmation
  tenantAffirmation: true,
  requestDate: new Date().toISOString().split("T")[0],
};

// ─────────────────────────────────────────────────────────────
// SECURITY DEPOSIT INTAKE SEED
// ─────────────────────────────────────────────────────────────

export const INTAKE_DEV_SEED: Partial<IntakeFormData> = {
  // Step 1: Case Type (usually pre-set from /start)
  caseType: "security_deposit",

  // Step 2: Basic Info
  moveOutDate: new Date("2024-09-15"),
  depositAmount: "3200",
  amountReturned: "0",

  // Step 3: Landlord Info
  landlordName: "Dev Realty LLC",
  landlordType: "company",
  propertyAddress: "456 Sample Ave, Brooklyn, NY 11201",
  landlordAddress: "789 Business Blvd, New York, NY 10001",

  // Step 4: What Happened
  receivedItemizedStatement: "no",
  daysAfterMoveOut: "45",
  deductionReasons: ["cleaning", "repairs"],

  // Step 5: Evidence
  hasPhotos: "yes",
  hasReceipts: "yes",
  additionalDamages: "Landlord also kept furniture I left behind with their permission.",

  // Step 6: Contact Info
  yourName: "Test User",
  yourEmail: "test@example.com",
  yourPhone: "(555) 000-1111",
};
