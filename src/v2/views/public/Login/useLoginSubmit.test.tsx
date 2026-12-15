import { act, renderHook, waitFor } from '@testing-library/react';
import { ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useLoginSubmit } from './useLoginSubmit';

const mocks = vi.hoisted(() => ({
  ssoStatus: undefined as { enabled: boolean; required: boolean } | undefined,
  initiateSso: vi.fn(),
  passwordGrant: vi.fn(),
  storeSession: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/hooks', () => ({ useSsoStatus: () => mocks.ssoStatus }));
vi.mock('@/store', () => ({ useAppStore: () => [{}, vi.fn()] }));
vi.mock('@/v2/hooks', () => ({ useToast: () => ({ toast: { error: mocks.toastError } }) }));
vi.mock('@/services/sso', () => ({ initiateSso: mocks.initiateSso, completeSsoLink: vi.fn() }));
vi.mock('@/services/session', () => ({ storeSession: mocks.storeSession }));
vi.mock('@/services/oauth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/oauth')>()),
  passwordGrant: mocks.passwordGrant,
}));
vi.mock('@/utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils')>()),
  isSsoBrowserSupported: () => true,
  localStorageGet: (key: string) => (key === 'api_url' ? 'https://api.test' : null),
}));

const renderAt = (url: string, code = 'abc') =>
  renderHook(() => ({ login: useLoginSubmit(code), location: useLocation() }), {
    wrapper: ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>,
  });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.ssoStatus = undefined;
  mocks.initiateSso.mockReturnValue(new Promise(() => {}));
});

describe('useLoginSubmit', () => {
  it('waits for the SSO status once a school code is confirmed', () => {
    const { result } = renderAt('/login');
    expect(result.current.login.ssoStatusPending).toBe(true);
  });

  it('does not wait for an SSO status before any school code is confirmed', () => {
    const { result } = renderAt('/login', '');
    expect(result.current.login.ssoStatusPending).toBe(false);
    expect(result.current.login.showPasswordLogin).toBe(true);
  });

  describe('eduplaces launch', () => {
    it('resumes the launch without forcing a second provider login', async () => {
      mocks.ssoStatus = { enabled: true, required: false };
      renderAt('/login?via=eduplaces&login_hint=jane');
      await waitFor(() =>
        expect(mocks.initiateSso).toHaveBeenCalledWith('https://api.test', { loginHint: 'jane', resumesLaunch: true })
      );
    });

    it('retries a school that was not provisioned yet against the remembered instance', async () => {
      const { result } = renderAt('/login?via=eduplaces&sso_error=school_not_provisioned');
      await waitFor(() => expect(result.current.location.search).toBe('?via=eduplaces'));
    });

    it('does not restart a refused login', async () => {
      mocks.ssoStatus = { enabled: true, required: false };
      const { result } = renderAt('/login?via=eduplaces&sso_error=school_mismatch');
      await waitFor(() => expect(result.current.login.loginError).toBe('errors.sso.school_mismatch'));
      expect(mocks.initiateSso).not.toHaveBeenCalled();
    });
  });

  describe('password login', () => {
    const credentials = { username: 'jane', password: 'secret' };

    it('stores the OAuth session', async () => {
      const session = { accessToken: 'access', refreshToken: 'refresh' };
      mocks.passwordGrant.mockResolvedValue(session);
      const { result } = renderAt('/login');
      await act(() => result.current.login.onSubmit(credentials));
      expect(mocks.storeSession).toHaveBeenCalledWith(session);
      expect(result.current.location.pathname).toBe('/');
    });

    it('reports refused credentials', async () => {
      const { OAuthError } = await import('@/services/oauth');
      mocks.passwordGrant.mockRejectedValue(new OAuthError('invalid_grant'));
      const { result } = renderAt('/login');
      await act(() => result.current.login.onSubmit(credentials));
      expect(mocks.toastError).toHaveBeenCalledWith('errors.invalidCredentials');
      expect(mocks.storeSession).not.toHaveBeenCalled();
    });

    it('points SSO-only schools to the SSO button', async () => {
      const { OAuthError } = await import('@/services/oauth');
      mocks.passwordGrant.mockRejectedValue(new OAuthError('access_denied'));
      const { result } = renderAt('/login');
      await act(() => result.current.login.onSubmit(credentials));
      expect(result.current.login.loginError).toBe('errors.sso.tenant_requires_sso');
    });
  });
});
