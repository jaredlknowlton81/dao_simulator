/**
 * Zone 7 — Meaningful Exit & Remedy Pathway
 * Data model for the exit scenario module.
 * Binds to the OPERATIONAL T10-T12 taxonomy:
 *   T10 Persistent Pillar Failure
 *   T11 Invariant Breach
 *   T12 External Shock / System Capture
 *
 * TODO: reconcile with proposal taxonomy (Purpose-Metric Divergence,
 * Succession Opacity, Dissent Channel Collapse) — see issue in
 * six-zone-governance repo.
 */

export type PillarStatus = 'met' | 'unmet' | 'at_risk';

export interface Pillar {
  id: 'housing' | 'livelihood' | 'memory' | 'identity' | 'infrastructure';
  label: string;
  description: string;
  status: PillarStatus;
  evidence: string;
}

export interface InvariantGate {
  id: 'I1' | 'I2' | 'I3';
  name: 'Human Dignity' | 'Non-Reversibility' | 'Systemic Non-Abandonment';
  description: string;
  satisfied: boolean;
  hardGate: true;
}

export type ClosureStepId = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type ClosureStepKind =
  | 'scope_diagnose'
  | 'assess_prioritize'
  | 'design_remedies'
  | 'resource_commit'
  | 'implement_integrate'
  | 'monitor_verify'
  | 'close_handover';

export interface ClosureStep {
  id: ClosureStepId;
  kind: ClosureStepKind;
  label: string;
  completed: boolean;
  blockedBy: InvariantGate['id'][];
  notes: string;
}

export interface RemedyPackage {
  id: string;
  pillarId: Pillar['id'];
  restorationCosts: number;
  systemStrengtheningCosts: number;
  sustainabilityCosts: number;
  timeline: string;
  coCreated: boolean;
}

export type TriggerEventKind = 'T10' | 'T11' | 'T12';

export interface TriggerEvent {
  kind: TriggerEventKind;
  firedAt: string; // ISO timestamp
  reason: string;
  resolution: 'escalated' | 'accepted_degraded' | 'pending';
}

export interface Participant {
  id: string;
  label: string;
  pillars: Pillar[];
  invariants: InvariantGate[];
  closureSteps: ClosureStep[];
  remedyPackages: RemedyPackage[];
  triggers: TriggerEvent[];
  antiDiffusionFloor: number; // 0-1, decay rate of remedy gains over time
  exitCertified: boolean;
}

export type ExitCertificationResult = {
  certified: boolean;
  failedInvariants: InvariantGate['id'][];
  unmetPillars: Pillar['id'][];
  pendingTriggers: TriggerEventKind[];
  reason: string;
};