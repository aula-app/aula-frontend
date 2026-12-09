import { getTenantInstancesRequest, TenantInstance } from '@/services/requests-v2';
import { useEffect, useState } from 'react';

export const useSchools = () => {
  const [schools, setSchools] = useState<TenantInstance[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getTenantInstancesRequest()
      .then((tenants) => {
        if (!cancelled) setSchools([...tenants].sort((a, b) => a.name.localeCompare(b.name)));
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { schools, failed };
};
