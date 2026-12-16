import { IdeaType } from '@/types/Scopes';
import { RoomPhases } from '@/types/SettingsTypes';
import { PHASE, POST_APPROVAL_PHASES, toVerdict } from '@/utils';

export const inTheRunning = (ideas: IdeaType[], phase: `${RoomPhases}`): IdeaType[] =>
  POST_APPROVAL_PHASES.includes(phase) ? ideas.filter((idea) => idea.approved !== -1) : ideas;

export const countSettled = (ideas: IdeaType[], phase: `${RoomPhases}`): number =>
  ideas.filter((idea) => (phase === PHASE.results ? toVerdict(idea.is_winner) !== null : idea.approved !== 0)).length;
