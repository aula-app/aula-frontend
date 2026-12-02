import { getVoteResults } from '@/services/vote';
import { votingOptions } from '@/utils';
import { useEffect, useState } from 'react';

export interface VoteResultsState {
  /** Weighted votes cast, per option. */
  tally: Record<(typeof votingOptions)[number], number>;
  /** Total weight cast. */
  totalVotesCount: number;
  /** Eligible voters, as the endpoint counts them: room members plus the roles that vote everywhere. */
  votersCount: number;
}

const NO_VOTES: VoteResultsState = { tally: { against: 0, neutral: 0, for: 0 }, totalVotesCount: 0, votersCount: 0 };

/** The vote distribution on an idea, or null until the counts are in. */
export const useVoteResults = (idea_id: string, enabled = true): VoteResultsState | null => {
  const [fetched, setFetched] = useState<{ idea_id: string; results: VoteResultsState } | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let active = true;
    getVoteResults(idea_id).then(({ data }) => {
      if (!active) return;
      // An idea nobody voted on comes back with `data: false`, which is itself a result: all zeros.
      const results = data
        ? {
            tally: { against: data.votes_negative, neutral: data.votes_neutral, for: data.votes_positive },
            totalVotesCount: data.total_votes,
            votersCount: data.voters_count,
          }
        : NO_VOTES;
      setFetched({ idea_id, results });
    });

    return () => {
      active = false;
    };
  }, [idea_id, enabled]);

  return enabled && fetched?.idea_id === idea_id ? fetched.results : null;
};
