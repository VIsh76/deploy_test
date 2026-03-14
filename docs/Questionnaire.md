# Questionnaire Template Guide
## How to build a new intake questionnaire in Recourse

This guide explains the architecture of the intake system and how to create a new
questionnaire from scratch — from data shape to step components to page wiring.

---

## 1. Architecture Overview

Every questionnaire follows the same three-layer pattern:

```
[Page]  HPActionIntake.tsx / Intake.tsx
   └── orchestrates steps, validation, navigation
       └── [Hook]  useHPActionForm.ts / useIntakeForm.ts
              └── owns FormData type + state + localStorage persistence
                  └── [Step Components]  HPStepTenantInfo.tsx / StepContactInfo.tsx
                         └── receive formData + onUpdate + errors as props
                             └── [Primitives]  IntakeCard, IntakeQuestion, IntakeOption, IntakeTextField
```

You never need to re-implement state, saving, or navigation logic.
You just define: **data shape → validation → step UI**.

---

## 2. The Template JSON — Annotating Every Field

Below is a commented pseudo-JSON showing the full schema for a new questionnaire.
Use this as a blueprint before writing any code.

```jsonc
{
  // ─────────────────────────────────────────────
  // QUESTIONNAIRE METADATA
  // ─────────────────────────────────────────────

  "id": "small_claims",               // unique snake_case identifier
  "title": "Small Claims Court",      // shown in page header badge
  "storageKey": "recourse_small_claims_draft",  // localStorage key — must be unique
  "route": "/small-claims",           // React Router path

  // ─────────────────────────────────────────────
  // STEPS — ordered array
  // ─────────────────────────────────────────────

  "steps": [

    {
      "stepNumber": 1,
      "label": "Eligibility",         // shown in <IntakeProgress> step labels
      "title": "Let's check if you qualify",  // shown as <h1> on the page
      "component": "StepEligibility", // maps to src/components/intake/<id>/StepEligibility.tsx

      // All fields collected in this step
      "fields": [
        {
          "key": "claimAmount",       // matches the key in FormData interface
          "type": "text",             // "text" | "select" | "radio" | "checkbox_group" | "date"
          "label": "How much money are you claiming?",
          "helperText": "Include all amounts owed: unpaid wages, deposit, damages, etc.",
          "placeholder": "$0.00",
          "required": true,

          // validation — checked in validateStep() on the page
          "validation": {
            "rule": "non_empty",      // "non_empty" | "email" | "phone" | "min_value"
            "errorMessage": "Please enter a claim amount"
          }
        },
        {
          "key": "claimType",
          "type": "radio",            // renders as <IntakeOption> cards
          "label": "What is this claim about?",
          "helperText": "Choose the category that best describes your situation.",
          "required": true,
          "options": [
            { "value": "unpaid_wages",    "label": "Unpaid wages",       "description": "Your employer owes you money" },
            { "value": "security_deposit","label": "Security deposit",   "description": "Landlord kept your deposit" },
            { "value": "property_damage", "label": "Property damage",    "description": "Someone damaged your property" },
            { "value": "other",           "label": "Other money dispute","description": "Another type of financial claim" }
          ],
          "validation": {
            "rule": "non_empty",
            "errorMessage": "Please select a claim type"
          }
        }
      ]
    },

    {
      "stepNumber": 2,
      "label": "Defendant",
      "title": "Who are you suing?",
      "component": "StepDefendantInfo",
      "fields": [
        {
          "key": "defendantName",
          "type": "text",
          "label": "Full name or business name of the defendant",
          "helperText": "Use the exact legal name. For a company, check your contract or receipt.",
          "placeholder": "e.g., John Smith or ABC Realty LLC",
          "required": true,
          "validation": { "rule": "non_empty", "errorMessage": "Defendant name is required" }
        },
        {
          "key": "defendantType",
          "type": "radio",
          "label": "Is the defendant a person or a business?",
          "required": true,
          "options": [
            { "value": "individual", "label": "Individual",    "description": "A specific person" },
            { "value": "business",   "label": "Business",      "description": "A company, LLC, or organization" }
          ],
          "validation": { "rule": "non_empty", "errorMessage": "Please select one" }
        },
        {
          "key": "defendantAddress",
          "type": "text",
          "label": "Defendant's address",
          "helperText": "The court will use this to serve them with the lawsuit notice.",
          "placeholder": "123 Main St, New York, NY 10001",
          "required": true,
          "validation": { "rule": "non_empty", "errorMessage": "Address is required" }
        }
      ]
    },

    {
      "stepNumber": 3,
      "label": "Evidence",
      "title": "What proof do you have?",
      "component": "StepEvidence",
      "fields": [
        {
          "key": "hasWrittenAgreement",
          "type": "radio",
          "label": "Do you have a written contract or agreement?",
          "helperText": "A lease, invoice, receipt, or any signed document.",
          "required": true,
          "options": [
            { "value": "yes", "label": "Yes", "description": "I have a written agreement" },
            { "value": "no",  "label": "No",  "description": "Everything was verbal" }
          ],
          "validation": { "rule": "non_empty", "errorMessage": "Please select an option" }
        },
        {
          "key": "evidenceTypes",
          "type": "checkbox_group",     // renders as multiple toggleable <IntakeOption> cards
          "label": "What other evidence do you have?",
          "helperText": "Select all that apply. More evidence = stronger case.",
          "required": false,
          "options": [
            { "value": "photos",        "label": "Photos or videos" },
            { "value": "texts_emails",  "label": "Text messages or emails" },
            { "value": "witnesses",     "label": "Witnesses who can testify" },
            { "value": "bank_records",  "label": "Bank statements or payment records" }
          ]
        }
      ]
    },

    {
      "stepNumber": 4,
      "label": "Your Info",
      "title": "Your contact information",
      "component": "StepContactInfo",   // ← can often be shared/reused across questionnaires
      "fields": [
        { "key": "yourName",  "type": "text", "label": "Full legal name",  "required": true },
        { "key": "yourEmail", "type": "text", "label": "Email address",    "required": true,
          "validation": { "rule": "email", "errorMessage": "Please enter a valid email" } },
        { "key": "yourPhone", "type": "text", "label": "Phone number",     "required": false }
      ]
    },

    {
      "stepNumber": 5,
      "label": "Review",
      "title": "Review your answers",
      "component": "StepReview",        // read-only summary + affirmation checkbox
      "fields": [
        {
          "key": "userAffirmation",
          "type": "checkbox",           // single boolean checkbox
          "label": "I affirm that the information above is true to the best of my knowledge.",
          "required": true,
          "validation": { "rule": "must_be_true", "errorMessage": "You must affirm before continuing" }
        }
      ]
    }
  ],

  // ─────────────────────────────────────────────
  // DEV DEFAULTS  (used by useDev* utilities — see dev tooling section)
  // ─────────────────────────────────────────────

  "devDefaults": {
    "claimAmount":          "$1,500",
    "claimType":            "security_deposit",
    "defendantName":        "Acme Property LLC",
    "defendantType":        "business",
    "defendantAddress":     "456 Broadway, New York, NY 10013",
    "hasWrittenAgreement":  "yes",
    "evidenceTypes":        ["photos", "texts_emails"],
    "yourName":             "Test User",
    "yourEmail":            "test@example.com",
    "yourPhone":            "(555) 000-0000",
    "userAffirmation":      true
  }
}
```

---

## 3. TypeScript: Defining the FormData Interface

Translate the JSON fields into a TypeScript interface in `src/hooks/use<Name>Form.ts`:

```typescript
// src/hooks/useSmallClaimsForm.ts

export interface SmallClaimsFormData {
  // Step 1: Eligibility
  claimAmount: string;
  claimType: "unpaid_wages" | "security_deposit" | "property_damage" | "other" | "";

  // Step 2: Defendant
  defendantName: string;
  defendantType: "individual" | "business" | "";
  defendantAddress: string;

  // Step 3: Evidence
  hasWrittenAgreement: "yes" | "no" | "";
  evidenceTypes: string[];            // checkbox_group → always string[]

  // Step 4: Contact
  yourName: string;
  yourEmail: string;
  yourPhone: string;

  // Step 5: Affirmation
  userAffirmation: boolean;           // checkbox → always boolean

  // Meta (always include these)
  lastSavedAt: string;
  currentStep: number;
}
```

**Rules for types:**
| Field type in JSON  | TypeScript type                        |
|---------------------|----------------------------------------|
| `text`              | `string`                               |
| `radio` (required)  | `"option_a" \| "option_b" \| ... \| ""`|
| `checkbox_group`    | `string[]`                             |
| `checkbox` (single) | `boolean`                              |
| `date`              | `Date \| undefined`                    |
| `select`            | `"option_a" \| "option_b" \| ... \| ""`|

---

## 4. The Hook: useSmallClaimsForm

Copy `useHPActionForm.ts` as your starting template. You only need to change:

1. The `FormData` interface import
2. The `defaultFormData` object (all empty/false/[] values)
3. The `STORAGE_KEY` constant

```typescript
const STORAGE_KEY = "recourse_small_claims_draft"; // must be unique

const defaultFormData: SmallClaimsFormData = {
  claimAmount: "",
  claimType: "",
  defendantName: "",
  defendantType: "",
  defendantAddress: "",
  hasWrittenAgreement: "",
  evidenceTypes: [],
  yourName: "",
  yourEmail: "",
  yourPhone: "",
  userAffirmation: false,
  lastSavedAt: "",
  currentStep: 1,
};
```

---

## 5. Step Components

Each step is a presentational component. It receives three props and renders nothing but UI:

```typescript
interface StepProps {
  formData: SmallClaimsFormData;
  onUpdate: <K extends keyof SmallClaimsFormData>(field: K, value: SmallClaimsFormData[K]) => void;
  errors: Record<string, string>;
}
```

**Rendering patterns:**

```tsx
// Text field
<IntakeCard>
  <IntakeQuestion
    question="Full name or business name of the defendant"
    helperText="Use the exact legal name as it appears on any contracts."
    error={errors.defendantName}
  >
    <IntakeTextField
      value={formData.defendantName}
      onChange={(val) => onUpdate("defendantName", val)}
      placeholder="e.g., Acme Property LLC"
      error={!!errors.defendantName}
    />
  </IntakeQuestion>
</IntakeCard>

// Radio (single select)
<IntakeCard>
  <IntakeQuestion question="Is the defendant a person or a business?" error={errors.defendantType}>
    <div className="space-y-3">
      <IntakeOption
        label="Individual"
        description="A specific person"
        selected={formData.defendantType === "individual"}
        onClick={() => onUpdate("defendantType", "individual")}
      />
      <IntakeOption
        label="Business"
        description="A company, LLC, or organization"
        selected={formData.defendantType === "business"}
        onClick={() => onUpdate("defendantType", "business")}
      />
    </div>
  </IntakeQuestion>
</IntakeCard>

// Checkbox group (multi-select) — toggle items in/out of an array
<IntakeOption
  label="Photos or videos"
  selected={formData.evidenceTypes.includes("photos")}
  onClick={() => {
    const next = formData.evidenceTypes.includes("photos")
      ? formData.evidenceTypes.filter(v => v !== "photos")
      : [...formData.evidenceTypes, "photos"];
    onUpdate("evidenceTypes", next);
  }}
/>
```

---

## 6. Page: Validation Wiring

In the Page component, add a `case` for each step inside `validateStep()`:

```typescript
case 2: // Defendant Info
  if (!formData.defendantName)    newErrors.defendantName    = "Defendant name is required";
  if (!formData.defendantType)    newErrors.defendantType    = "Please select one";
  if (!formData.defendantAddress) newErrors.defendantAddress = "Address is required";
  break;

case 3: // Evidence
  if (!formData.hasWrittenAgreement) newErrors.hasWrittenAgreement = "Please select an option";
  break;
```

---

## 7. Registering the Route

Add to `src/App.tsx`:

```tsx
import SmallClaimsIntake from "./pages/SmallClaimsIntake";

// inside <Routes>:
<Route path="/small-claims" element={<SmallClaimsIntake />} />
```

---

## 8. Checklist — New Questionnaire

```
[ ] Designed field schema (use the JSON template above as a guide)
[ ] Created FormData interface in src/hooks/use<Name>Form.ts
[ ] Added defaultFormData with all empty values
[ ] Created unique STORAGE_KEY
[ ] Built step components in src/components/intake/<name>/
[ ] Wired validation in the Page component
[ ] Added devDefaults to the dev seed (see DEV_TOOLS.md)
[ ] Registered route in App.tsx
[ ] Added a link or card on the /start page
```