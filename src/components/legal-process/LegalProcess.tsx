import { useEffect, useState } from "react";
import type { LegalProcessTemplate } from "./types";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";
import BigStepCard from "./BigStepCard";
import { depositClaimProcess } from "./templates/deposit-claim";
import { hpActionProcess }     from "./templates/hp-action";

// ── Template registry ────────────────────────────────────────────────────────

const TEMPLATES: Record<string, LegalProcessTemplate> = {
  deposit_claim: depositClaimProcess,
  hp_action:     hpActionProcess,
};

// ── Persistence shape ────────────────────────────────────────────────────────

interface PersistedState {
  unlockedUpTo: number;
  checked:      Record<string, number[]>;
  outcomes:     Record<string, string>;
  outcomeChecked: Record<string, number[]>;
}

function storageKey(templateId: string) {
  return `recourse_legal_process_${templateId}`;
}

function loadState(templateId: string): PersistedState {
  try {
    const raw = localStorage.getItem(storageKey(templateId));
    if (raw) return JSON.parse(raw) as PersistedState;
  } catch {}
  return { unlockedUpTo: 0, checked: {}, outcomes: {}, outcomeChecked: {} };
}

function saveState(templateId: string, state: PersistedState) {
  try {
    localStorage.setItem(storageKey(templateId), JSON.stringify(state));
  } catch {}
}

// ── Component ────────────────────────────────────────────────────────────────

interface Props {
  templateId: string;
  answers:    QuestionnaireAnswers;
}

export default function LegalProcess({ templateId, answers }: Props) {
  const template = TEMPLATES[templateId];

  const [persisted, setPersisted] = useState<PersistedState>(() => loadState(templateId));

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
  const visibleSteps = bigSteps.slice(0, persisted.unlockedUpTo + 1);

  const handleCheck = (stepId: string, index: number, isChecked: boolean) => {
    setPersisted(prev => {
      const current = prev.checked[stepId] ?? [];
      const next = isChecked
        ? [...new Set([...current, index])]
        : current.filter(i => i !== index);
      return { ...prev, checked: { ...prev.checked, [stepId]: next } };
    });
  };

  const handleNext = (stepIndex: number) => {
    setPersisted(prev => ({
      ...prev,
      unlockedUpTo: Math.max(prev.unlockedUpTo, stepIndex + 1),
    }));
  };

  const handleOutcome = (stepId: string, value: string) => {
    setPersisted(prev => ({
      ...prev,
      outcomes: { ...prev.outcomes, [stepId]: value },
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
      {visibleSteps.map((step, i) => {
        const isLast = i === bigSteps.length - 1;
        const stepChecked = persisted.checked[step.id] ?? [];

        return (
          <BigStepCard
            key={step.id}
            step={step}
            stepNumber={i + 1}
            answers={answers}
            checked={stepChecked}
            onCheck={(index, c) => handleCheck(step.id, index, c)}
            selectedOutcome={persisted.outcomes[step.id] ?? null}
            onSelectOutcome={(value) => handleOutcome(step.id, value)}
            outcomeChecked={persisted.outcomeChecked[step.id] ?? []}
            onOutcomeCheck={(index, c) => handleOutcomeCheck(step.id, index, c)}
            isLast={isLast}
            onNext={() => handleNext(i)}
          />
        );
      })}
    </div>
  );
}
