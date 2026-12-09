import { renderHook } from '@testing-library/react';
import { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { useLoginSubmit } from './useLoginSubmit';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/hooks', () => ({ useSsoStatus: () => undefined }));
vi.mock('@/store', () => ({ useAppStore: () => [{}, vi.fn()] }));
vi.mock('@/v2/hooks', () => ({ useToast: () => ({ toast: { error: vi.fn() } }) }));

const wrapper = ({ children }: { children: ReactNode }) => <MemoryRouter>{children}</MemoryRouter>;

describe('useLoginSubmit', () => {
  it('waits for the SSO status once a school code is confirmed', () => {
    const { result } = renderHook(() => useLoginSubmit('abc'), { wrapper });
    expect(result.current.ssoStatusPending).toBe(true);
  });

  it('does not wait for an SSO status before any school code is confirmed', () => {
    const { result } = renderHook(() => useLoginSubmit(''), { wrapper });
    expect(result.current.ssoStatusPending).toBe(false);
    expect(result.current.showPasswordLogin).toBe(true);
  });
});
