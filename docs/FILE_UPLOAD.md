# File Upload — Feature Documentation

## Overview

The `file_upload` question type allows users to attach supporting documents
(leases, receipts, photos, etc.) to a questionnaire. Uploaded files are:

1. Stored in the questionnaire answers as a base64 `dataUrl`
2. Preserved across sessions via localStorage auto-save
3. Appended as extra pages to the generated PDF when the user downloads it

---

## Quick start — adding a file upload to a template

```json
{
  "id": "lease_upload",
  "questionText": "Lease agreement",
  "helperText": "A copy of your signed lease showing the deposit amount.",
  "type": "file_upload",
  "required": false,
  "accept": "application/pdf,image/*",
  "maxSizeMb": 10
}
```

That is the entire configuration needed. The component, storage, and PDF
appending all happen automatically.

---

## Field configuration

| Property       | Type      | Required | Default | Description |
|----------------|-----------|----------|---------|-------------|
| `id`           | `string`  | ✅       | —       | Unique field identifier. Also used as the PDF field name if one exists. |
| `questionText` | `string`  | ✅       | —       | Shown as the question label. Copied into `UploadedFile.label` and used as the heading on the appended PDF page. |
| `helperText`   | `string`  | ❌       | —       | Shown below the question label with an info icon. |
| `type`         | `string`  | ✅       | —       | Must be `"file_upload"`. |
| `required`     | `boolean` | ❌       | `false` | If `true`, the step validator blocks progress until a file is uploaded. |
| `accept`       | `string`  | ❌       | `"*"`   | MIME filter passed to `<input accept="...">`. Examples: `"application/pdf"`, `"image/*"`, `"application/pdf,image/*"`. |
| `maxSizeMb`    | `number`  | ❌       | `10`    | Soft size limit in megabytes. Validated client-side before storing. Shows an inline error if exceeded. |

---

## Answer value shape

When a file is uploaded the answer value is an `UploadedFile` object:

```ts
interface UploadedFile {
  label:      string  // copied from field.questionText at upload time
  fileName:   string  // original filename, e.g. "lease-2024.pdf"
  dataUrl:    string  // full base64 data URL — survives localStorage
  mimeType:   string  // e.g. "application/pdf", "image/jpeg"
  sizeBytes:  number  // raw size for display ("2.3 MB")
}
```

**Null vs undefined:**

| Value       | Meaning |
|-------------|---------|
| `undefined` | Field was never interacted with |
| `null`      | User explicitly removed a previously uploaded file |
| `UploadedFile` | File is present |

Optional fields with `undefined` or `null` values are silently skipped
everywhere — they do not break validation, PDF generation, or the review
screen.

---

## Component behaviour

**States:**

| State     | What the user sees |
|-----------|--------------------|
| `empty`   | Dashed drop zone: drag & drop or click to browse |
| `dragging`| Drop zone highlighted in primary colour |
| `loading` | Spinner while FileReader converts to base64 |
| `filled`  | File chip: thumbnail (images) or file icon, name, size, Replace / Remove |
| `error`   | Inline error message (size exceeded, read failure) |

**Thumbnail:** If the uploaded file is an image (`mimeType.startsWith("image/")`),
a 48×48 px thumbnail is shown in the filled state. PDFs show a generic file icon.

**Replace:** Clicking "Replace" re-opens the file picker without clearing the
current value until a new file is successfully read.

**Remove:** Clicking × sets the answer value to `null`. The field returns to
the empty state. If the field is required, the step validator will block progress.

---

## PDF behaviour

After the form is filled, `appendUploadedFiles()` in `usePDFGeneration.ts`
iterates every `UploadedFile` value in the answers and appends it:

### PDF files
- A **cover page** is added first with the field label as a heading and the
  filename in subdued text.
- All pages of the uploaded PDF are then **copied** directly into the output
  document using pdf-lib's `copyPages()`.

### Image files
- A **new A4 page** is added with the field label at the top.
- The image is **scaled to fit** the available area while preserving aspect ratio.
- Supported formats: JPEG, PNG. Other formats (WEBP, GIF, etc.) fall back to
  a text reference page.

### Non-visual files
- A text reference page is added noting the filename. The user is advised to
  include a physical copy when filing.

### Error handling
Each file is processed independently inside a `try/catch`. If one attachment
fails to embed, an error reference page is added for that slot and processing
continues with the remaining files. The rest of the PDF is never aborted.

---

## Validation

File upload fields participate in the standard step validation run by
`useQuestionnaire.ts`:

```ts
// In validateStep():
const isEmpty =
  val === undefined || val === null || val === "" ||
  (Array.isArray(val) && val.length === 0);

if (field.required && isEmpty) {
  errs[field.id] = "This field is required.";
}
```

`UploadedFile` objects are truthy, so a filled field always passes the
`required` check. `null` (removed file) and `undefined` (never touched) are
both treated as empty.

The size check happens inside the component before the value is stored — if
the file is too large, `onChange` is never called, so the answer stays `null`/
`undefined` and the required check will catch it on next submit.

---

## Coercion for PDF field mapping

In `coerce.ts`, `UploadedFile` values are coerced to their `fileName` string:

```ts
// coerceValue() in coerce.ts
if ("fileName" in obj && "dataUrl" in obj) {
  return String(obj.fileName);   // e.g. "lease-2024.pdf"
}
```

This means: if the PDF AcroForm has a text field whose name matches the
question `id` (e.g. `lease_upload`), that field will receive the filename
string. The actual file bytes are handled separately by `appendUploadedFiles()`.

---

## Dev mode / autofill

In `useQuestionnaire.ts`, the `autofillStep` / `autofillAll` functions skip
`file_upload` fields silently (no case exists for them in the switch). This is
intentional — autofilling a base64 file is not useful and would inflate
localStorage significantly. File upload fields remain empty during dev autofill;
the questionnaire can still be completed.

---

## Storage considerations

Files are stored as full base64 dataUrls in `localStorage` via the questionnaire
auto-save. Approximate size expansion: a 1 MB file becomes ~1.37 MB in base64.

`localStorage` limits are typically **5–10 MB per origin** across all keys.
A questionnaire with several large images could approach this limit.

**Mitigation strategies** (not currently implemented, but easy to add if needed):
- Show a warning when total answers size exceeds a threshold
- Store files in `sessionStorage` instead (survives tab refresh, not browser close)
- Store files in `IndexedDB` for the large dataUrl, keep only `{ fileName, mimeType, sizeBytes }` in `localStorage`

---

## Adding file uploads to an existing template

1. Add one or more `file_upload` questions to any step in the template JSON.
   No other changes are needed — the component, storage, validation, and PDF
   appending all happen automatically.

2. If you want the filename to appear in a specific PDF AcroForm text field,
   name the question `id` to match the PDF field name.

3. If the field is optional (most evidence fields are), set `"required": false`
   and omit it from any override logic — missing files are silently skipped.

---

## File locations

| Path | Purpose |
|------|---------|
| `src/components/Questionnaires/types.ts` | `UploadedFile` type, `"file_upload"` in `QuestionType`, `accept` / `maxSizeMb` on `QuestionField` |
| `src/components/Questionnaires/QuestionTypes/QuestionFileUpload.tsx` | Upload component (all states) |
| `src/components/Questionnaires/QuestionStep.tsx` | Dispatches `file_upload` → `QuestionFileUpload` |
| `src/components/pdf/coerce.ts` | Coerces `UploadedFile` → `fileName` string; `extractUploadedFiles()` helper |
| `src/components/pdf/usePDFGeneration.ts` | `appendUploadedFiles()` — appends files to PDF after form fill |
| `src/components/Questionnaires/templates/deposit-claim.json` | Reference usage: lease, receipt, photos, landlord letter |
