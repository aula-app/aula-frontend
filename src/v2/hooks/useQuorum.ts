import { getQuorum } from '@/services/vote';
import { RoomPhases } from '@/types/SettingsTypes';
import { PHASE, POST_APPROVAL_PHASES } from '@/utils';
import { useEffect, useState } from 'react';

/** Percentage; 0 means none. */
export const useQuorum = (phase?: `${RoomPhases}`): number => {
  const [quorum, setQuorum] = useState(0);

  useEffect(() => {
    if (phase === PHASE.approval) {
      setQuorum(0);
      return;
    }

    let active = true;
    getQuorum().then((response) => {
      if (!active || !response.data) return;
      const configured =
        !!phase && POST_APPROVAL_PHASES.includes(phase) ? response.data.quorum_votes : response.data.quorum_wild_ideas;
      setQuorum(Number(configured) || 0);
    });
    return () => {
      active = false;
    };
  }, [phase]);

  return quorum;
};
