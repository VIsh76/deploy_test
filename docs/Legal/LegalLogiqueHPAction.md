---
templateId: hp_action
displayName: HP Action — Legal Rules
lastReviewedAt: 2025-03-26
reviewedBy: Pending first review
status: needs_review
---

# HP Action — Legal Rules

**Statutes:** NYC Admin Code § 27-2005, NYC Housing Maintenance Code,  
NYC Civil Court Act § 110, NYC Admin Code § 27-2056 (Local Law 1)  
**Court:** NYC Housing Court (Housing Part)  
**File:** `src/legal/LegalLogiqueHPAction.ts`

---

## Overview

This document describes every legal rule applied after a user completes
the `hp_action` questionnaire. HP Actions are proceedings in NYC Housing
Court where tenants can compel landlords to make repairs through an HPD
inspection and court order.

---

## Rules

### hp.nyc_jurisdiction
**Label:** Property must be located in New York City  
**Basis:** NYC Civil Court Act § 110  
**Severity:** blocking  

HP Actions are a Housing Court remedy available only in the five NYC
boroughs. If the property is outside NYC, the user is marked ineligible
and directed to other resources.

---

### hp.current_tenant
**Label:** Filer must be a current tenant or lawful occupant  
**Basis:** NYC Civil Court Act § 110  
**Severity:** blocking  

Only current tenants or lawful occupants may file an HP Action. Former
tenants who have already vacated do not have standing in Housing Court
for this remedy.

**Note for reviewers:** Does "lawful occupant" include authorized
subtenants, family members on the lease, or only named primary tenants?
Please clarify the scope.

---

### hp.conditions_ongoing
**Label:** Conditions must be currently ongoing  
**Basis:** NYC Admin Code § 27-2005  
**Severity:** blocking  

HP Actions address active habitability problems. If the conditions no
longer exist (e.g. the landlord already repaired), the action may be
moot. Users with resolved conditions but who suffered damages should
consider a money claim instead.

---

### hp.no_existing_case
**Label:** No duplicate open Housing Court case  
**Basis:** NYC Housing Court practice  
**Severity:** warning  

If the user has an existing open case for the same conditions, filing
a new HP Action may result in consolidation or dismissal. The warning
advises the user to amend their existing case instead.

This is a non-blocking warning — the user can still proceed. We do not
have access to Housing Court records to verify the claim.

---

### hp.urgent_conditions
**Label:** Urgent conditions present  
**Basis:** NYC Admin Code § 27-2029 (heat), § 27-2056 (lead paint)  
**Severity:** warning  

Conditions involving no heat/hot water, lead paint, electrical hazards,
or mold trigger the "urgent" flag. HPD has separate emergency response
tracks for these. Users are advised to also call 311 for an immediate
emergency inspection while their court case proceeds.

**Heat-specific:** Under NYC Admin Code § 27-2029, landlords must
maintain heat at 68°F when outdoor temp is below 55°F (Oct 1–May 31,
6am–10pm) and 62°F overnight. Emergency HPD response is available.

---

### hp.child_lead_priority
**Label:** Child under 6 present with lead paint — highest HPD priority  
**Basis:** NYC Admin Code § 27-2056 (Local Law 1 of 2004)  
**Severity:** warning  

Under Local Law 1, HPD must respond to lead paint complaints within
24 hours when a child under 7 (we use 6 for conservatism) lives in or
regularly visits the unit. This is the highest inspection priority in
the HPD system.

**Note for reviewers:** The statute uses "under 7 years of age." Our
questionnaire asks about children under 6. Should we change the
questionnaire threshold to under 7 to match the statute exactly?

---

### hp.landlord_notified
**Label:** Landlord was notified of conditions before filing  
**Basis:** NYC Housing Court practice (not a legal requirement)  
**Severity:** info  

Prior written notice to the landlord is not legally required to file an
HP Action, but it strengthens the case by establishing that the landlord
had knowledge and a reasonable opportunity to repair. The rule is
informational — it does not block or warn, only notes the presence or
absence of prior notice in the audit.

---

### hp.duration_threshold
**Label:** Conditions have persisted long enough to establish landlord negligence  
**Basis:** NYC Admin Code § 27-2005 (reasonable time to repair)  
**Severity:** info  

Landlords are entitled to a reasonable time to repair after receiving
notice. Very recent conditions (under 7 days) may be premature to
litigate. Conditions persisting more than 30 days strongly suggest the
landlord is not acting in good faith.

**Note for reviewers:** Is 30 days the right threshold for "reasonable
time"? Does it vary by condition type (emergency heat violations vs.
cosmetic repairs)?

---

## Open questions for legal review

1. **Lawful occupant scope** — does hp.current_tenant cover subtenants and family members? (see hp.current_tenant above)
2. **Lead paint age threshold** — should the questionnaire ask about children under 7 (statute) rather than under 6? (see hp.child_lead_priority above)
3. **Reasonable repair time** — is 30 days the right duration threshold, and does it vary by condition type? (see hp.duration_threshold above)
4. **Existing case handling** — what exactly should the user do if they have an existing case? Is "amend the case" the right advice, or should they file a motion instead?
5. **Rent strike** — some tenants withhold rent alongside filing HP Actions. Should we mention this as a related remedy, or does it create legal risk for users?

---

## Comments

<!-- Add comments below using the /admin/legal-review UI or paste the generated block here. -->
