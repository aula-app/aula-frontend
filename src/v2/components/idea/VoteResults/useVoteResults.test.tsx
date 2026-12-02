import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getVoteResults, ResultResponse } from '@/services/vote';
import { useVoteResults } from './useVoteResults';

vi.mock('@/services/vote', () => ({ getVoteResults: vi.fn() }));

const stats: ResultResponse = {
  votes_negative: 1,
  votes_neutral: 2,
  votes_positive: 3,
  total_votes: 6,
  voters_count: 12,
};

const response = (data: ResultResponse | null) => ({ data, count: data ? 1 : 0, error: null });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getVoteResults).mockResolvedValue(response(stats));
});

describe('useVoteResults', () => {
  it('maps the stats onto the tally', async () => {
    const { result } = renderHook(() => useVoteResults('idea-1'));

    await waitFor(() =>
      expect(result.current).toEqual({
        tally: { against: 1, neutral: 2, for: 3 },
        totalVotesCount: 6,
        votersCount: 12,
      })
    );
  });

  it('reads an idea nobody voted on as all zeros', async () => {
    vi.mocked(getVoteResults).mockResolvedValue(response(null));

    const { result } = renderHook(() => useVoteResults('idea-1'));

    await waitFor(() =>
      expect(result.current).toEqual({
        tally: { against: 0, neutral: 0, for: 0 },
        totalVotesCount: 0,
        votersCount: 0,
      })
    );
  });

  it('does not fetch while disabled', () => {
    const { result } = renderHook(() => useVoteResults('idea-1', false));

    expect(result.current).toBeNull();
    expect(getVoteResults).not.toHaveBeenCalled();
  });

  it('drops the previous idea’s results while the next one loads', async () => {
    const { result, rerender } = renderHook(({ id }) => useVoteResults(id), { initialProps: { id: 'idea-1' } });
    await waitFor(() => expect(result.current).not.toBeNull());

    vi.mocked(getVoteResults).mockReturnValue(new Promise(() => {}));
    rerender({ id: 'idea-2' });

    expect(result.current).toBeNull();
  });
});
