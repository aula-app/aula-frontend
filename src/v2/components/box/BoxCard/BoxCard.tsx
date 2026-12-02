import { deleteBox, editBox } from '@/services/boxes';
import { BoxType, IdeaType } from '@/types/Scopes';
import { RoomPhases } from '@/types/SettingsTypes';
import { TEST_IDS } from '@/test-ids';
import { checkPermissions, PHASE, phases, toPhase, Vote } from '@/utils';
import DeleteButton from '@/v2/components/button/DeleteButton';
import EditButton from '@/v2/components/button/EditButton';
import ReportButton from '@/v2/components/button/ReportButton';
import ShareButton from '@/v2/components/button/ShareButton';
import Icon from '@/v2/components/ui/Icon/Icon';
import Markdown from '@/v2/components/ui/Markdown';
import ProgressBar from '@/v2/components/ui/ProgressBar';
import MoreOptions, { moreOptionsClearance, moreOptionsHost } from '@/v2/components/ui/MoreOptions';
import Link from '@/v2/components/navigation/Link';
import { Category } from '@/v2/components/idea/CategoryList';
import BoxIdeaList from '../BoxIdeaList';
import PhaseAdvance from '../PhaseAdvance';
import { countSettled, inTheRunning } from '../countSettled';
import { BoxForm } from '@/v2/forms';
import { syncBoxIdeas } from '@/v2/forms/BoxForm/syncBoxIdeas';
import { useTranslation } from 'react-i18next';
import { twMerge } from 'tailwind-merge';

interface BoxCardProps {
  box: BoxType;
  ideas?: IdeaType[];
  /** Derived from `ideas` when given. */
  progress?: { settled: number; total: number };
  /** Keyed by idea hash_id. */
  categories?: Record<string, Category>;
  /** Keyed by idea hash_id. */
  votes?: Record<string, Vote | null>;
  onChanged?: () => void;
}

const PHASE_DURATION: Record<`${RoomPhases}`, `phase_duration_${0 | 1 | 2 | 3 | 4}`> = {
  [PHASE.wild]: 'phase_duration_0',
  [PHASE.discussion]: 'phase_duration_1',
  [PHASE.approval]: 'phase_duration_2',
  [PHASE.voting]: 'phase_duration_3',
  [PHASE.results]: 'phase_duration_4',
};

const COUNTDOWN_PHASES: `${RoomPhases}`[] = [PHASE.discussion, PHASE.voting];

const phaseProgress = (box: BoxType): { days: number; remaining: number } => {
  const days = Number(box[PHASE_DURATION[toPhase(box.phase_id)]]) || 0;

  const endDate = new Date(box.phase_start ?? box.created);
  endDate.setDate(endDate.getDate() + days);
  const remaining = Math.round((Number(endDate) - Date.now()) / 86400000);

  return { days, remaining };
};

const BoxCard = ({ box, ideas, progress, categories, votes, onChanged }: BoxCardProps) => {
  const { t } = useTranslation();
  const phase = toPhase(box.phase_id);
  const phaseColor = phases[phase] ?? 'wild';
  const to = `/room/${box.room_hash_id}/phase/${box.phase_id}/idea-box/${box.hash_id}`;

  const running = ideas && inTheRunning(ideas, phase);
  const hasRows = !!running && running.length > 0;
  const showCountdown = COUNTDOWN_PHASES.includes(phase);
  const { days, remaining } = phaseProgress(box);
  const elapsed = days - remaining;
  const fillPercent = days > 0 ? Math.min(100, Math.max(0, (elapsed / days) * 100)) : 0;

  const isResults = phase === PHASE.results;
  const settled = progress ?? (running && { settled: countSettled(running, phase), total: running.length });
  const showProgress = (phase === PHASE.approval || isResults) && !!settled && settled.total > 0;
  const settledPercent = showProgress ? (settled.settled / settled.total) * 100 : 0;

  // A phase is spent once its own bar is full: the clock ran out, or every idea has been ruled on.
  // A box with no configured duration has no clock to run out, so time never settles it.
  const spent = showCountdown ? days > 0 && remaining <= 0 : showProgress && settled!.settled === settled!.total;
  const canAdvance = spent && !isResults && checkPermissions('boxes', 'changePhase');
  const barRadius = canAdvance ? 'flex-1 rounded-bl-2xl' : 'flex-1 rounded-b-2xl';
  const countdownLabel = remaining > 0 ? t('phases.end', { var: remaining }) : t('phases.ended');
  const settledLabel =
    spent && !isResults
      ? t('v2.scopes.boxes.allReviewed')
      : t(isResults ? 'v2.scopes.boxes.decided' : 'v2.scopes.boxes.reviewed', {
          count: settled?.settled ?? 0,
          total: settled?.total ?? 0,
        });

  return (
    <div data-testid={TEST_IDS.BOX_CARD} className="flex flex-col gap-1">
      <div
        className={twMerge(
          moreOptionsHost,
          `flex flex-col rounded-t-2xl px-4 pt-2 pb-3 text-foreground bg-${phaseColor}`,
          !hasRows && !showCountdown && !showProgress && 'rounded-b-2xl'
        )}
      >
        <Link
          to={to}
          data-testid={`box-${box.name}`}
          className={twMerge('flex flex-col no-underline text-foreground', moreOptionsClearance)}
        >
          {box.name && <h2 className="font-bold wrap-anywhere">{box.name}</h2>}
          {box.description_public && (
            <Markdown className="prose-sm text-muted line-clamp-3">{box.description_public}</Markdown>
          )}
        </Link>
        <MoreOptions
          corner
          panelClassName="mr-1"
          menuTestId={TEST_IDS.BOX_MORE_MENU}
          panelTestId={TEST_IDS.BOX_MORE_OPTIONS_PANEL}
        >
          {(close) => (
            <>
              <EditButton
                scopeLabel={t('scopes.boxes.name')}
                subject={box.name}
                hidden={!checkPermissions('boxes', 'edit')}
                onSave={async (data) => {
                  const response = await editBox({
                    topic_id: box.hash_id,
                    room_id: data.room || box.room_hash_id,
                    phase_id: Number(data.phase_id),
                    name: data.name,
                    description_public: data.description_public,
                  });
                  if (response.error) return response;

                  const ideaError = await syncBoxIdeas(box.hash_id, data.ideas);
                  return ideaError ? { error: ideaError } : response;
                }}
                renderForm={({ onSubmit, onCancel }) => (
                  <BoxForm
                    defaultValues={box}
                    contextRoomId={box.room_hash_id}
                    onSubmit={onSubmit}
                    onCancel={onCancel}
                  />
                )}
                onChanged={onChanged}
                onOpen={close}
              />
              <DeleteButton
                scopeLabel={t('scopes.boxes.name')}
                subject={box.name}
                hidden={!checkPermissions('boxes', 'delete')}
                onConfirm={() => deleteBox(box.hash_id)}
                onDeleted={onChanged}
                onOpen={close}
                confirmTestId={TEST_IDS.DELETE_BOX_CONFIRM}
                cancelTestId={TEST_IDS.DELETE_BOX_CANCEL}
              />
              <ReportButton scopeLabel={t('scopes.boxes.name')} subject={box.name} onOpen={close} />
              <ShareButton
                path={`/room/${box.room_hash_id}/phase/${box.phase_id}/idea-box/${box.hash_id}`}
                onOpen={close}
              />
            </>
          )}
        </MoreOptions>
      </div>

      {hasRows && (
        <BoxIdeaList
          ideas={running}
          phase={phase}
          color={phaseColor}
          boxPath={to}
          categories={categories}
          votes={votes}
          data-testid={TEST_IDS.BOX_IDEA_LIST}
        />
      )}

      <div className="flex gap-1">
        {showCountdown && (
          <ProgressBar value={fillPercent} color={phaseColor} label={countdownLabel} className={barRadius}>
            <Icon type="clock" size="1rem" />
            {countdownLabel}
          </ProgressBar>
        )}
        {showProgress && (
          <ProgressBar value={settledPercent} color={phaseColor} label={settledLabel} className={barRadius}>
            <Icon type={isResults ? 'results' : 'approval'} size="1rem" />
            {settledLabel}
          </ProgressBar>
        )}
        {canAdvance && <PhaseAdvance box={box} onAdvanced={onChanged} className="rounded-br-2xl" />}
      </div>
    </div>
  );
};

export default BoxCard;
