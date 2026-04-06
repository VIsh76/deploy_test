---
templateId: deposit_claim
displayName: Security Deposit — Legal Rules
lastReviewedAt: 2025-03-26
reviewedBy: Pending first review
status: needs_review
---

# Security Deposit — Legal Rules

**Statute:** NYC General Obligations Law § 7-108  
**Court:** NYC Small Claims Court (CPLR § 1801) or Civil Court  
**File:** `src/legal/LegalLogiqueDeposit.ts`

---

## Overview

This document describes every legal rule applied after a user completes
the `deposit_claim` questionnaire. Each rule is listed with its legal
basis, what input triggers it, and what output it produces.

**This document is the authoritative source of truth for lawyers reviewing
the deposit claim logic.** If any rule is incorrect, add a comment below
or update the rule and reset `lastReviewedAt`.

---

## Rules

### deposit.amount_positive
**Label:** Deposit amount is greater than zero  
**Basis:** NYC GOL § 7-108  
**Severity:** blocking  

If the user enters $0 or no deposit amount, the claim is immediately
marked ineligible. A deposit amount greater than $0 is a prerequisite
for any recovery action.

---

### deposit.small_claims_limit
**Label:** Amount owed is within Small Claims Court limit  
**Basis:** NYC CPLR § 1801  
**Severity:** warning  

Small Claims Court handles claims up to $10,000. If the computed amount
owed (deposit − returned) exceeds $10,000, the user is directed to Civil
Court instead. The claim is not blocked — only the venue changes.

**Note for reviewers:** The $10,000 limit is set by statute and should
be verified if the app is used in a different jurisdiction.

---

### deposit.14_day_rule
**Label:** Landlord must return deposit within 14 days of move-out  
**Basis:** NYC GOL § 7-108(1-a)  
**Severity:** warning  

After move-out, the landlord has 14 calendar days to return the deposit
or provide an itemized statement of deductions. If the user's move-out
date is more than 14 days ago and the deposit has not been returned in
full, this rule fires and is cited as a violation.

**Open question:** Does the 14-day clock start from the date of move-out
or the date the landlord receives written notice? GOL § 7-108(1-a) says
"within fourteen days after the tenant has vacated." Please confirm.

---

### deposit.itemized_statement
**Label:** Landlord must provide itemized statement of deductions  
**Basis:** NYC GOL § 7-108(1-a)  
**Severity:** warning  

The landlord must provide a written itemized statement of any deductions
at the same time as returning the remainder of the deposit (within 14
days). Failure to provide this statement means the landlord forfeits the
right to retain any portion of the deposit.

**This is one of the strongest rules** — if the landlord kept any money
without an itemized statement, the tenant is likely entitled to the full
deposit back regardless of actual damages.

---

### deposit.one_month_cap
**Label:** Security deposit may not exceed one month's rent  
**Basis:** NYC GOL § 7-108(1-a)  
**Severity:** warning  

For rent-stabilized tenants, the security deposit is capped at one
month's rent. This rule only fires if the user provided their monthly
rent amount. If the deposit exceeded the cap, this is an independent
violation.

**Note for reviewers:** This cap applies specifically to rent-stabilized
units. For market-rate units in NYC, confirm whether the same cap applies
post-Housing Stability and Tenant Protection Act (HSTPA) 2019.

---

### deposit.full_withheld
**Label:** Landlord withheld the entire deposit  
**Basis:** NYC GOL § 7-108  
**Severity:** info  

Informational rule that fires when amount_returned === 0. Used to
strengthen the case narrative — full withholding with no itemized
statement is the clearest violation scenario.

---

### deposit.partial_withheld
**Label:** Landlord withheld part of the deposit  
**Basis:** NYC GOL § 7-108  
**Severity:** info  

Informational rule that fires when the landlord returned something but
not the full amount. The case is still valid but the landlord may have
legitimate deductions for some portion.

---

## Open questions for legal review

1. **14-day clock** — does it run from move-out date or written notice? (see deposit.14_day_rule above)
2. **One-month cap scope** — does it apply to all NYC rentals post-HSTPA 2019, or only rent-stabilized? (see deposit.one_month_cap above)
3. **Penalty provisions** — GOL § 7-108 allows for a penalty of up to twice the deposit in some cases. Should this be surfaced to users?
4. **Itemized statement forfeiture** — is our statement that failure to provide an itemized statement means forfeiture of all deductions legally accurate? Please confirm the exact statutory language.

---

## Comments

<!-- Add comments below using the /admin/legal-review UI or paste the generated block here. -->
