/**
 * Zone 7 — pure state machine, no side effects.
 * All transitions are deterministic functions of participant state.
 * Unit-testable headlessly; consumable by Sanctum 3D view or evidence page.
 */

import type {
  Participant,
  Pillar,
  InvariantGate,
  ClosureStep,
  TriggerEvent,
  ExitCertificationResult,
  ClosureStepId,
} from './types';

/** Hard gate: no step advances while any invariant is unsatisfied. */
export function canAdvanceStep(
  participant: Participant,
  stepId: ClosureStepId
): boolean {
  const step = participant.closureSteps.find((s) => s.id === stepId);
  if (!step) return false;
  const blocked = step.blockedBy.some(
    (invId) => !participant.invariants.find((i) => i.id === invId && i.satisfied)
  );
  return !blocked && !step.completed;
}

/** Advance a closure step. Returns new participant or throws. */
export function advanceStep(
  participant: Participant,
  stepId: ClosureStepId,
  notes: string
): Participant {
  if (!canAdvanceStep(participant, stepId)) {
    throw new Error(`Step ${stepId} is blocked by unsatisfied invariants or already completed`);
  }
  return {
    ...participant,
    closureSteps: participant.closureSteps.map((s) =>
      s.id === stepId ? { ...s, completed: true, notes } : s
    ),
  };
}

/**
 * T10 — Persistent Pillar Failure: a pillar stays unmet across 3+ remedy cycles.
 */
export function checkT10(participant: Participant): TriggerEvent | null {
  const stuck = participant.pillars.filter(
    (p) => p.status === 'unmet' && p.evidence.includes('3+ cycles')
  );
  if (stuck.length === 0) return null;
  return {
    kind: 'T10',
    firedAt: new Date().toISOString(),
    reason: `Pillars unmet across 3+ remedy cycles: ${stuck.map((p) => p.id).join(', ')}`,
    resolution: 'pending',
  };
}

/**
 * T11 — Invariant Breach: an invariant checkbox force-cleared.
 */
export function checkT11(participant: Participant): TriggerEvent | null {
  const breached = participant.invariants.filter((i) => !i.satisfied && i.hardGate);
  if (breached.length === 0) return null;
  return {
    kind: 'T11',
    firedAt: new Date().toISOString(),
    reason: `Hard invariant(s) force-cleared: ${breached.map((i) => i.id).join(', ')}`,
    resolution: 'pending'
  };
}

/**
 * T12 — External Shock / System Capture: shock card drawn mid-process.
 */
export function checkT12(participant: Participant): TriggerEvent | null {
  const shock = participant.triggers.find(
    (t) => t.kind === 'T12' && t.resolution === 'pending'
 );
  return shock ?? null;
}

/** Anti-diffusion floor: remedy gains erode at the configured decay rate. */
export function applyAntiDiffusion(
  participant: Participant,
  cyclesElapsed: number
): Participant {
  const floor = participant.antiDiffusionFloor;
  const erosion = Math.min(1, floor * cyclesElapsed);
  return {
    ...participant,
    remedyPackages: participant.remedyPackages.map((pkg) => ({
      ...pkg,
      restorationCosts: pkg.restorationCosts * (1 - erosion),
      systemStrengtheningCosts: pkg.systemStrengtheningCosts * (1 - erosion),
      sustainabilityCosts: pkg.sustainabilityCosts * (1 - erosion),
    })),
  };
}

/**
 * Exit certification: all five pillars met, all three invariants satisfied,
 * no pending triggers, all seven steps complete.
 */
export function certifyExit(participant: Participant): ExitCertificationResult {
  const unmetPillars = participant.pillars
    .filter((p) => p.status !== 'met')
    .map((p) => p.id);
  const failedInvariants = participant.invariants
    .filter((i) => !i.satisfied)
    .map((i) => i.id);
  const pendingTriggers = participant.triggers
    .filter((t) => t.resolution === 'pending')
    .map((t) => t.kind);
  const allStepsComplete = participant.closureSteps.every((s) => s.completed);

  const certified =
    unmetPillars.length === 0 &&
    failedInvariants.length === 0 &&
    pendingTriggers.length === 0 &&
    allStepsComplete;

  return {
    certified,
    failedInvariants,
    unmetPillars,
    pendingTriggers,
    reason: certified
      ? 'All pillars met, invariants satisfied, no pending triggers, closure complete.'
      : `Blocked: ${[
          unmetPillars.length ? `unmet pillars: ${unmetPillars.join(', ')}` : '',
          failedInvariants.length ? `failed invariants: ${failedInvariants.join(', ')}` : '',
          pendingTriggers.length ? `pending triggers: ${pendingTriggers.join(', ')}` : '',
          !allStepsComplete ? 'incomplete closure steps' : '',
        ]
          .filter(Boolean)
          .join('; ')}`,
  };
}

/** Donor-facing: attempt to exit in a way that fails a pillar. System must refuse. */
export function attemptUncertifiedExit(
  participant: Participant
): ExitCertificationResult {
  return certifyExit(participant);
}