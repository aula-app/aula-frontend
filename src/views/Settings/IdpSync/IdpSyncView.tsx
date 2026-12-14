import {
  applyProposal,
  buildProposal,
  CandidateKind,
  getAllProposals,
  getMigrationProgress,
  MergeCandidate,
  MigrationProgress,
  saveDecisions,
  startIdpConnect,
} from '@/services/idpMigration';
import { completeSsoLink } from '@/services/sso';
import { useAppStore } from '@/store/AppStore';
import { localStorageGet } from '@/utils';
import Icon from '@/components/new/Icon/Icon';
import Button from '@/v2/components/button/Button';
import Tabs from '@/v2/components/ui/Tabs';
import Alert from '@/v2/components/ui/Alert';
import Dialog from '@/v2/components/ui/Dialog';
import FeedbackState from '@/v2/components/ui/FeedbackState';
import Loading from '@/v2/components/ui/Loading';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ArchivedFilter from './ArchivedFilter';
import CandidateFilter from './CandidateFilter';
import ReviewTable from './ReviewTable';
import Legend from './ReviewTable/Legend';
import { useLeaveGuard } from './useLeaveGuard';
import {
  ArchivedFilter as ArchivedFilterValue,
  arrange,
  matchesArchived,
  membersByRoom,
  realName,
  resultName,
  rivalsOf,
  searchRows,
} from './ReviewTable/candidates';

const PER_PAGE = 50;

type Message = { title: string; body: string; detail?: string | null };

const IdpSyncView: React.FC = () => {
  const { t } = useTranslation();
  const [, dispatch] = useAppStore();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [progress, setProgress] = useState<MigrationProgress | null>(null);
  /** Null progress is a failed request; a null migration_status is a school without sync. */
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Message | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // Outlives `asking` so the dialog keeps its text while closing.
  const [confirming, setConfirming] = useState<'apply' | 'reset' | null>(null);
  const [asking, setAsking] = useState(false);
  const confirmBodyId = useId();
  const leaveBodyId = useId();
  /** The entry rebuild runs once, and not on top of a build this session already made. */
  const restarted = useRef(false);

  const ask = (kind: 'apply' | 'reset') => {
    setConfirming(kind);
    setAsking(true);
  };

  // All rows: memberships are derived from them.
  const [rows, setRows] = useState<Record<CandidateKind, MergeCandidate[]>>({ room: [], user: [] });
  const [pages, setPages] = useState<Record<CandidateKind, number>>({ room: 1, user: 1 });
  const [search, setSearch] = useState<Record<CandidateKind, string>>({ room: '', user: '' });
  const [roomFilter, setRoomFilter] = useState<number | null>(null);
  const [personFilter, setPersonFilter] = useState<number | null>(null);
  const [archivedFilter, setArchivedFilter] = useState<Record<CandidateKind, ArchivedFilterValue>>({
    room: 'active',
    user: 'active',
  });
  // Cleared on the next save: the admin re-applies to recheck.
  const [problems, setProblems] = useState<Record<number, string>>({});

  const refreshProgress = useCallback(async () => {
    const current = await getMigrationProgress();

    setProgress(current);
    setChecked(true);

    return current;
  }, []);

  const loadKind = useCallback(async (kind: CandidateKind) => {
    const all = await getAllProposals(kind);

    if (all) setRows((current) => ({ ...current, [kind]: all }));
  }, []);

  useEffect(() => {
    dispatch({
      type: 'SET_BREADCRUMB',
      breadcrumb: [
        [t('ui.navigation.configuration'), '/settings/configuration'],
        [t('v2.ui.idpSync.title'), ''],
      ],
    });
  }, [dispatch, t]);

  useEffect(() => {
    refreshProgress();
  }, [refreshProgress]);

  useEffect(() => {
    const linkToken = searchParams.get('sso_link');

    if (!linkToken) return;

    const apiUrl = localStorageGet('api_url') ?? '';
    const jwt = localStorageGet('token') ?? '';

    completeSsoLink(apiUrl, linkToken, jwt).then(async (result) => {
      // One-shot token: drop it so a reload does not retry.
      setSearchParams({}, { replace: true });

      const current = await refreshProgress();
      const identified = !!current?.migration_status && current.migration_status !== 'flagged';

      if (!result.success && !identified) {
        setError({
          title: t('v2.ui.idpSync.errors.connect.title'),
          body: t(`errors.sso.${result.error}`, t('v2.ui.idpSync.errors.connect.body')),
        });

        return;
      }

      setNotice(t('v2.ui.idpSync.connectReturned'));
    });
  }, [searchParams, setSearchParams, refreshProgress, t]);

  const connect = async () => {
    setBusy(true);
    const url = await startIdpConnect();
    setBusy(false);

    if (!url) {
      setError({ title: t('v2.ui.idpSync.errors.connect.title'), body: t('v2.ui.idpSync.errors.connect.body') });

      return;
    }

    window.location.href = url;
  };

  const prepare = useCallback(async () => {
    restarted.current = true;
    setLoading(true);
    setBusy(true);
    setError(null);
    setAsking(false);
    const result = await buildProposal();
    setBusy(false);

    if (!result.ok) {
      setError({
        title: t('v2.ui.idpSync.errors.prepare.title'),
        body: t('v2.ui.idpSync.errors.prepare.body'),
        detail: result.detail,
      });
      setLoading(false);

      return;
    }

    setProblems({});
    await refreshProgress();
    await Promise.all([loadKind('room'), loadKind('user')]);
    setLoading(false);
  }, [loadKind, refreshProgress, t]);

  // Opening the review builds it afresh: the table has to carry whatever changed meanwhile.
  useEffect(() => {
    const status = progress?.migration_status;

    if ((status !== 'connected' && status !== 'reviewing') || restarted.current) return;

    prepare();
  }, [progress?.migration_status, prepare]);

  // The save returns no rows, so reload.
  const save = async (kind: CandidateKind, decisions: Parameters<typeof saveDecisions>[0]) => {
    const saved = await saveDecisions(decisions);

    setError(saved ? null : { title: t('v2.ui.idpSync.errors.save.title'), body: t('v2.ui.idpSync.errors.save.body') });
    setProblems({});
    await loadKind(kind);
  };

  const assign = (row: MergeCandidate, localId: number | null) =>
    save(row.kind, [{ id: row.id, decision: localId === null ? null : 'merge', local_id: localId }]);

  // One aula record takes one match: confirming unlinks the other rows proposing it.
  const confirm = (row: MergeCandidate) =>
    save(row.kind, [
      { id: row.id, decision: 'merge' },
      ...rivalsOf(rows[row.kind], row).map((rival) => ({ id: rival.id, decision: null, local_id: null })),
    ]);

  const apply = async () => {
    setBusy(true);
    setError(null);
    setAsking(false);
    const result = await applyProposal();
    setBusy(false);

    if (!result.ok) {
      setProblems(Object.fromEntries(Object.entries(result.problems).map(([id, code]) => [Number(id), code])));
      setError({
        title: t('v2.ui.idpSync.errors.apply.title', { count: Object.keys(result.problems).length }),
        body: t('v2.ui.idpSync.errors.apply.body'),
      });

      return;
    }

    await refreshProgress();
  };

  const status = progress?.migration_status ?? null;
  const leaving = useLeaveGuard(status === 'reviewing');
  const merged = status === 'importing' || status === 'linking' || status === 'completed';

  // The Configuration card follows the merge from here on.
  useEffect(() => {
    if (merged) navigate('/settings/configuration', { replace: true });
  }, [merged, navigate]);

  const step: CandidateKind = searchParams.get('step') === 'user' ? 'user' : 'room';

  const selectStep = (next: CandidateKind) => {
    setSearchParams(next === 'room' ? {} : { step: next }, { replace: true });
  };

  const rooms = useMemo(() => arrange(rows.room), [rows.room]);
  const people = useMemo(() => arrange(rows.user), [rows.user]);
  const members = useMemo(() => membersByRoom(rooms, people), [rooms, people]);

  const shownRooms = useMemo(
    () =>
      searchRows(rooms, search.room)
        .filter(matchesArchived(archivedFilter.room))
        .filter((room) => personFilter === null || !!members.get(room.id)?.ids.has(personFilter)),
    [rooms, members, personFilter, search.room, archivedFilter.room]
  );

  const shownPeople = useMemo(
    () =>
      searchRows(people, search.user)
        .filter(matchesArchived(archivedFilter.user))
        .filter((person) => roomFilter === null || !!members.get(roomFilter)?.ids.has(person.id)),
    [people, members, roomFilter, search.user, archivedFilter.user]
  );

  const roomEntries = useMemo(
    () =>
      rooms
        .filter((room) => !!members.get(room.id)?.ids.size)
        .map((room) => ({ value: String(room.id), label: resultName(room) })),
    [rooms, members]
  );

  const personEntries = useMemo(() => {
    const enrolled = new Set([...members.values()].flatMap(({ ids }) => [...ids]));

    return people
      .filter((person) => enrolled.has(person.id))
      .map((person) => ({ value: String(person.id), label: realName(person) }));
  }, [people, members]);

  const firstPage = (kind: CandidateKind) => setPages((current) => ({ ...current, [kind]: 1 }));

  const tableProps = (kind: CandidateKind) => ({
    kind,
    page: pages[kind],
    perPage: PER_PAGE,
    search: search[kind],
    onSearch: (value: string) => {
      setSearch((current) => ({ ...current, [kind]: value }));
      firstPage(kind);
    },
    onPage: (page: number) => setPages((current) => ({ ...current, [kind]: page })),
    all: kind === 'room' ? rooms : people,
    onAssign: assign,
    onConfirm: confirm,
    problems,
  });

  const archivedFilterFor = (kind: CandidateKind) => (
    <ArchivedFilter
      value={archivedFilter[kind]}
      onChange={(value) => {
        setArchivedFilter((current) => ({ ...current, [kind]: value }));
        firstPage(kind);
      }}
      data-testid={`idp-review-archived-filter-${kind}`}
    />
  );

  const peopleFilter = (
    <CandidateFilter
      label={t('v2.ui.idpSync.filterPerson')}
      allLabel={t('v2.ui.idpSync.allPeople')}
      entries={personEntries}
      value={personFilter}
      onChange={(value) => {
        setPersonFilter(value);
        firstPage('room');
      }}
      data-testid="idp-review-person-filter"
    />
  );

  const waiting = (kind: CandidateKind) => (
    <Loading
      label={t('v2.ui.idpSync.loading.title')}
      detail={t('v2.ui.idpSync.loading.body')}
      data-testid={`idp-sync-loading-${kind}`}
    />
  );

  const roomsFilter = (
    <CandidateFilter
      label={t('v2.ui.idpSync.filterRoom')}
      allLabel={t('v2.ui.idpSync.allRooms')}
      entries={roomEntries}
      value={roomFilter}
      onChange={(value) => {
        setRoomFilter(value);
        firstPage('user');
      }}
      data-testid="idp-review-room-filter"
    />
  );

  return (
    <div className="flex flex-col h-full overflow-y-auto px-2 pb-2 sm:px-4 sm:pb-4 gap-4" data-testid="idp-sync-view">
      <h1 className="flex items-center gap-2 pt-2 sm:pt-4">
        <Icon type="cloudSync" />
        {t('v2.ui.idpSync.title')}
      </h1>

      {!!error && (
        <Alert severity="error" title={error.title} onDismiss={() => setError(null)} className="flex-none">
          {error.body}
          {!!error.detail && <span className="mt-1 block text-xs opacity-70">{error.detail}</span>}
        </Alert>
      )}
      {!!notice && <Alert severity="info" title={notice} onDismiss={() => setNotice(null)} className="flex-none" />}

      <Dialog
        open={leaving.asking}
        onClose={leaving.stay}
        role="alertdialog"
        describedBy={leaveBodyId}
        title={t('v2.ui.idpSync.leaveTitle')}
      >
        <div className="flex flex-col gap-4 p-6" data-testid="idp-sync-confirm-leave">
          <h2 className="text-xl">{t('v2.ui.idpSync.leaveTitle')}</h2>
          <div id={leaveBodyId} className="flex flex-col gap-2 text-sm">
            <p className="mb-0!">{t('v2.ui.idpSync.leaveWarning')}</p>
            <p className="mb-0! opacity-70">{t('v2.ui.idpSync.leaveRebuild')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button text color="error" className="mr-auto" onClick={leaving.stay} data-testid="idp-sync-leave-cancel">
              {t('actions.cancel')}
            </Button>
            <Button color="error" onClick={leaving.leave} data-testid="idp-sync-leave-confirm">
              {t('v2.ui.idpSync.actions.leave')}
            </Button>
          </div>
        </div>
      </Dialog>

      {!checked && <Loading label={t('v2.ui.idpSync.checking')} data-testid="idp-sync-checking" />}

      {checked && !progress && (
        <FeedbackState
          image="/img/Paula_schlafend.svg"
          alt={t('v2.alt.sleeping')}
          title={t('v2.ui.idpSync.errors.progress.title')}
          description={t('v2.ui.idpSync.errors.progress.body')}
          data-testid="idp-sync-unreachable"
        />
      )}

      {checked && !!progress && status === null && (
        <FeedbackState
          image="/img/Paula_schlafend.svg"
          alt={t('v2.alt.sleeping')}
          title={t('v2.ui.idpSync.title')}
          description={t('v2.ui.idpSync.notEnabled')}
          data-testid="idp-sync-not-enabled"
        />
      )}

      {status === 'flagged' && (
        <section className="flex flex-col items-start gap-3">
          <p>{t('v2.ui.idpSync.step.connect')}</p>
          <Button disabled={busy} onClick={connect} data-testid="idp-sync-connect">
            {t('v2.ui.idpSync.actions.connect')}
          </Button>
        </section>
      )}

      {status === 'connected' && !loading && (
        <Button className="self-start" disabled={busy} onClick={prepare} data-testid="idp-sync-retry">
          {t('actions.retry')}
        </Button>
      )}

      {(status === 'reviewing' || (status === 'connected' && loading)) && (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <p className="mb-0! text-sm opacity-70">{t('v2.ui.idpSync.guide')}</p>
            <Legend />
          </div>

          <Tabs
            value={step}
            onChange={selectStep}
            label={t('v2.ui.idpSync.steps')}
            // h-12 is what the toolbar's sticky offset is measured against.
            tabListClassName="sticky top-0 z-20 h-12 bg-background -mx-2 px-2 sm:-mx-4 sm:px-4"
            data-testid="idp-sync-tabs"
            tabs={[
              {
                value: 'room',
                label: t('v2.ui.idpSync.rooms'),
                icon: 'rooms',
                panel: loading ? (
                  waiting('room')
                ) : (
                  <ReviewTable
                    {...tableProps('room')}
                    rows={shownRooms}
                    members={members}
                    filter={
                      <>
                        {peopleFilter}
                        {archivedFilterFor('room')}
                      </>
                    }
                  />
                ),
              },
              {
                value: 'user',
                label: t('v2.ui.idpSync.users'),
                icon: 'users',
                panel: loading ? (
                  waiting('user')
                ) : (
                  <ReviewTable
                    {...tableProps('user')}
                    rows={shownPeople}
                    filter={
                      <>
                        {roomsFilter}
                        {archivedFilterFor('user')}
                      </>
                    }
                  />
                ),
              },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2">
            {step === 'room' ? (
              <Button disabled={busy || loading} onClick={() => selectStep('user')} data-testid="idp-sync-continue">
                {t('v2.ui.idpSync.actions.continue')}
              </Button>
            ) : (
              <Button disabled={busy || loading} onClick={() => ask('apply')} data-testid="idp-sync-apply">
                {t('v2.ui.idpSync.actions.apply')}
              </Button>
            )}
            <Button
              text
              color="error"
              className="ml-auto"
              disabled={busy || loading}
              onClick={() => ask('reset')}
              data-testid="idp-sync-reset"
            >
              {t('v2.ui.idpSync.actions.reset')}
            </Button>
          </div>

          <Dialog
            open={asking}
            onClose={() => setAsking(false)}
            onExited={() => setConfirming(null)}
            role="alertdialog"
            describedBy={confirmBodyId}
            title={t(`v2.ui.idpSync.actions.${confirming ?? 'apply'}`)}
          >
            <div className="flex flex-col gap-4 p-6" data-testid={`idp-sync-confirm-${confirming}`}>
              <h2 className="text-xl">{t(`v2.ui.idpSync.actions.${confirming ?? 'apply'}`)}</h2>
              <p id={confirmBodyId} className="mb-0! text-sm">
                {t(confirming === 'reset' ? 'v2.ui.idpSync.resetWarning' : 'v2.ui.idpSync.reviewWarning')}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  text
                  color="error"
                  className="mr-auto"
                  disabled={busy}
                  onClick={() => setAsking(false)}
                  data-testid="idp-sync-confirm-cancel"
                >
                  {t('actions.cancel')}
                </Button>
                <Button
                  color={confirming === 'reset' ? 'error' : undefined}
                  disabled={busy}
                  onClick={confirming === 'reset' ? prepare : apply}
                  data-testid={`idp-sync-${confirming}-confirm`}
                >
                  {t(`v2.ui.idpSync.actions.${confirming ?? 'apply'}`)}
                </Button>
              </div>
            </div>
          </Dialog>
        </div>
      )}
    </div>
  );
};

export default IdpSyncView;
