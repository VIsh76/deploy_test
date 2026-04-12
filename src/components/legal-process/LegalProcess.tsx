import { useEffect, useState } from "react";
import type { BigStep, LegalProcessTemplate } from "./types";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";
import { loadTimeline } from "@/components/legaltypes/timeline";
import BigStepCard from "./BigStepCard";
import { depositClaimProcess }      from "./templates/deposit-claim";
import { hpActionProcess }           from "./templates/hp-action";
import { retrieveTheMoneyProcess }   from "./templates/retrieve-the-money.tsx";

// ── Template registry ────────────────────────────────────────────────────────

const TEMPLATES: Record<string, LegalProcessTemplate> = {
  deposit_claim:       depositClaimProcess,
  hp_action:           hpActionProcess,
  retrieve_the_money:  retrieveTheMoneyProcess,
};

// ── Persistence shape ─────────────────────────────────────────────────────────

interface PersistedState {
  unlockedUpTo:   number;
  checked:        Record<string, number[]>;
  outcomes:       Record<string, string>;
  outcomeChecked: Record<string, number[]>;
}

function storageKey(templateId: string) {
  return `recourse_legal_process_${templateId}`;
}

function loadState(templateId: string): PersistedState {
  try {
    const raw = localStorage.getItem(storageKey(templateId));
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        unlockedUpTo:   parsed.unlockedUpTo   ?? 0,
        checked:        parsed.checked        ?? {},
        outcomes:       parsed.outcomes       ?? {},
        outcomeChecked: parsed.outcomeChecked ?? {},
      };
    }
  } catch {}
  return { unlockedUpTo: 0, checked: {}, outcomes: {}, outcomeChecked: {} };
}

function saveState(templateId: string, state: PersistedState) {
  try {
    localStorage.setItem(storageKey(templateId), JSON.stringify(state));
  } catch {}
}

/**
 * Computes which step indices are currently hidden based on the selected
 * outcomes and their skipSteps values.
 *
 * This is computed fresh on every render — so if the user changes an outcome
 * selection, previously-skipped steps immediately reappear.
 */
function computeSkippedSteps(bigSteps: BigStep[], outcomes: Record<string, string>): number[] {
  const skipped: number[] = [];
  bigSteps.forEach((step, i) => {
    if (step.kind !== "outcome") return;
    const chosen = step.outcomes.find(o => o.value === outcomes[step.id]);
    const skip   = chosen?.skipSteps ?? 0;
    for (let j = 1; j <= skip; j++) skipped.push(i + j);
  });
  return skipped;
}

// ── Component ────────────────────────────────────────────────────────────────

interface Props {
  templateId: string;
  answers:    QuestionnaireAnswers;
}

export default function LegalProcess({ templateId, answers }: Props) {
  const template = TEMPLATES[templateId];

  const [persisted,    setPersisted]    = useState<PersistedState>(() => loadState(templateId));

  const [afterChecked, setAfterChecked] = useState<Record<string, boolean>>(() => {
    const tl = TEMPLATES[templateId];
    if (!tl) return {};
    const timeline = loadTimeline();
    if (!timeline) return {};
    const result: Record<string, boolean> = {};
    for (const step of tl.bigSteps) {
      if (step.kind === "steps" && step.afterAllTicks?.dateInput) {
        const event = step.afterAllTicks.dateInput.timelineEvent;
        if (timeline.events.some(e => e.legal_event === event)) {
          result[step.id] = true;
        }
      }
    }
    return result;
  });

  // Tracks whether the selected outcome's afterAllTicks has been saved (per step).
  // Initialised from timeline so already-recorded dates don't re-prompt.
  const [outcomeAfterChecked, setOutcomeAfterChecked] = useState<Record<string, boolean>>(() => {
    const tl = TEMPLATES[templateId];
    if (!tl) return {};
    const timeline = loadTimeline();
    if (!timeline) return {};
    const result: Record<string, boolean> = {};
    for (const step of tl.bigSteps) {
      if (step.kind !== "outcome") continue;
      for (const outcome of step.outcomes) {
        if (outcome.afterAllTicks?.dateInput) {
          const event = outcome.afterAllTicks.dateInput.timelineEvent;
          if (timeline.events.some(e => e.legal_event === event)) {
            result[step.id] = true;
            break;
          }
        }
      }
    }
    return result;
  });

  useEffect(() => {
    saveState(templateId, persisted);
  }, [templateId, persisted]);

  if (!template) {
    return (
      <p className="text-sm text-muted-foreground text-center py-12">
        No legal process template found for "{templateId}".
      </p>
    );
  }

  const { bigSteps } = template;

  // Skipped steps are derived from current outcome selections — not stored.
  // Changing an outcome selection immediately updates which steps are visible.
  const skippedSteps       = computeSkippedSteps(bigSteps, persisted.outcomes);
  const visibleStepIndices = bigSteps
    .map((_, i) => i)
    .filter(i => i <= persisted.unlockedUpTo && !skippedSteps.includes(i));

  const handleCheck = (stepId: string, index: number, isChecked: boolean) => {
    setPersisted(prev => {
      const current = prev.checked[stepId] ?? [];
      const next = isChecked
        ? [...new Set([...current, index])]
        : current.filter(i => i !== index);
      return { ...prev, checked: { ...prev.checked, [stepId]: next } };
    });
  };

  const handleNext = (stepIndex: number, skip = 0) => {
    setPersisted(prev => ({
      ...prev,
      unlockedUpTo: Math.max(prev.unlockedUpTo, stepIndex + 1 + skip),
    }));
  };

  const handleAfterCheck = (stepId: string) => {
    setAfterChecked(prev => ({ ...prev, [stepId]: true }));
  };

  const handleOutcomeAfterSave = (stepId: string) => {
    setOutcomeAfterChecked(prev => ({ ...prev, [stepId]: true }));
  };

  const handleOutcome = (stepId: string, value: string) => {
    setPersisted(prev => ({
      ...prev,
      outcomes:       { ...prev.outcomes, [stepId]: value },
      outcomeChecked: { ...prev.outcomeChecked, [stepId]: [] },
    }));
  };

  const handleOutcomeCheck = (stepId: string, index: number, isChecked: boolean) => {
    setPersisted(prev => {
      const current = prev.outcomeChecked[stepId] ?? [];
      const next = isChecked
        ? [...new Set([...current, index])]
        : current.filter(i => i !== index);
      return { ...prev, outcomeChecked: { ...prev.outcomeChecked, [stepId]: next } };
    });
  };

  return (
    <div className="space-y-6">
      {visibleStepIndices.map((stepIdx, visibleOrder) => {
        const step        = bigSteps[stepIdx];
        const isLast      = stepIdx === bigSteps.length - 1;
        const stepChecked = persisted.checked[step.id] ?? [];

        return (
          <BigStepCard
            key={step.id}
            step={step}
            stepNumber={visibleOrder + 1}
            answers={answers}
            checked={stepChecked}
            onCheck={(index, c) => handleCheck(step.id, index, c)}
            afterChecked={afterChecked[step.id] ?? false}
            onAfterCheck={() => handleAfterCheck(step.id)}
            selectedOutcome={persisted.outcomes[step.id] ?? null}
            onSelectOutcome={(value) => handleOutcome(step.id, value)}
            outcomeChecked={persisted.outcomeChecked[step.id] ?? []}
            onOutcomeCheck={(index, c) => handleOutcomeCheck(step.id, index, c)}
            outcomeAfterSaved={outcomeAfterChecked[step.id] ?? false}
            onOutcomeAfterSave={() => handleOutcomeAfterSave(step.id)}
            isLast={isLast}
            onNext={(skip) => handleNext(stepIdx, skip)}
          />
        );
      })}
    </div>
  );
}
