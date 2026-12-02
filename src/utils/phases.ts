import { PhaseType, RoomPhases } from '@/types/SettingsTypes';

/** Voting phases:
 * 0 - Wild Ideas
 * 10 - Discussion
 * 20 - Approval
 * 30 - Voting
 * 40 - Results
 */

export const PHASE = {
  wild: '0',
  discussion: '10',
  approval: '20',
  voting: '30',
  results: '40',
} as const satisfies Record<PhaseType, `${RoomPhases}`>;

/** Ideas can still be liked; nothing has been approved yet. */
export const PRE_APPROVAL_PHASES: `${RoomPhases}`[] = [PHASE.wild, PHASE.discussion];

/** Rejected ideas are out of the running. */
export const POST_APPROVAL_PHASES: `${RoomPhases}`[] = [PHASE.voting, PHASE.results];

/** The API sends `phase_id` as a number despite its string type; a missing one is wild. */
export const toPhase = (phase_id?: number | string | null) => String(phase_id ?? PHASE.wild) as `${RoomPhases}`;

export const phases = {
  '0': 'wild',
  '10': 'discussion',
  '20': 'approval',
  '30': 'voting',
  '40': 'results',
} as Record<`${RoomPhases}`, PhaseType>;

export const phaseOptions = [
  { label: 'phases.discussion', value: 10, disabled: false },
  { label: 'phases.approval', value: 20, disabled: false },
  { label: 'phases.voting', value: 30, disabled: false },
  { label: 'phases.results', value: 40, disabled: false },
];

export const dashboardPhases = Object.fromEntries(Object.entries(phases).filter(([key]) => key !== '40'));
