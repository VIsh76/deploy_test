# Legal Review Log

Running history of all legal reviews for Recourse's LegalLogique files.
Most recent entry at the top.

Each entry records: date, reviewer, files reviewed, status change, and
a brief summary of what was verified or changed.

---

## How to add an entry

After completing a review via `/admin/legal-review`, paste the generated
log entry here. Format:

```
## YYYY-MM-DD — [Reviewer Name]
**Files reviewed:** LegalLogique<n>.md, ...
**Status:** needs_review → approved (or flagged)
**Summary:** Brief description of what was checked and any changes made.
**Open items:** Anything left unresolved.
```

---
## Log

### 2025-03-26 — System
**Files reviewed:** LegalLogiqueDeposit.md, LegalLogiqueHPAction.md  
**Status:** (initial creation) → needs_review  
**Summary:** Initial rule implementations created. Both files marked
`needs_review` pending first legal sign-off.  
**Open items:**
- deposit.14_day_rule: confirm 14-day clock start date
- deposit.one_month_cap: confirm scope post-HSTPA 2019
- deposit: confirm itemized statement forfeiture is accurate
- deposit: consider surfacing penalty provisions (up to 2× deposit)
- hp.current_tenant: clarify lawful occupant scope
- hp.child_lead_priority: confirm age threshold (6 vs 7)
- hp.duration_threshold: confirm 30-day reasonable time threshold
- hp: clarify correct action when existing case is open

---

*This log is append-only. Do not edit existing entries.*
