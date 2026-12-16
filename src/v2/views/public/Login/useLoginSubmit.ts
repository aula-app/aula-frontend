import { useSsoStatus } from '@/hooks';
import { handleOAuthLogin } from '@/services/auth';
import { declineAccountClaim } from '@/services/idpMigration';
import { OAuthError, passwordGrant } from '@/services/oauth';
import { storeSession } from '@/services/session';
import { completeSsoLink, initiateSso, type InitiateSsoOptions } from '@/services/sso';
import { useAppStore } from '@/store';
import { isSsoBrowserSupported, localStorageGet, parseJwt } from '@/utils';
import { useToast } from '@/v2/hooks';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';

export type LoginFormValues = {
  username: string;
  password: string;
};

export const useLoginSubmit = (instanceCode?: string) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [, dispatch] = useAppStore();
  const { toast } = useToast();
  const [isLoading, setLoading] = useState(false);
  const [isSsoLoading, setSsoLoading] = useState(false);
  const [loginError, setError] = useState<string>('');
  const [linkBanner, setLinkBanner] = useState<string>('');
  const [ssoLinkToken, setSsoLinkToken] = useState<string | null>(null);
  /** Unknown yet whether this person has an aula account. */
  const [claimable, setClaimable] = useState(false);

  const ssoStatus = useSsoStatus(instanceCode);
  const ssoBrowserSupported = useMemo(() => isSsoBrowserSupported(), []);

  const ssoAvailable = ssoStatus?.enabled === true;
  const ssoEnforced = ssoAvailable && ssoStatus?.required === true;
  const showPasswordLogin = !ssoEnforced || ssoLinkToken !== null;
  const ssoStatusPending = !!instanceCode && ssoLinkToken === null && ssoStatus === undefined;

  useEffect(() => {
    const ssoError = searchParams.get('sso_error');
    const ssoLink = searchParams.get('sso_link');

    if (ssoError === 'account_link_required' && ssoLink) {
      setSsoLinkToken(ssoLink);
      const isClaimable = searchParams.get('claimable') === '1';
      setClaimable(isClaimable);
      setLinkBanner(
        t(isClaimable ? 'idp.claim.banner' : 'errors.sso.account_link_required', {
          defaultValue:
            'We found an existing account for the email returned by your SSO provider. Log in once with your aula password to link the accounts; future SSO logins will go through directly.',
        })
      );
      return;
    }

    if (ssoError) {
      setError(t(`errors.sso.${ssoError}`, { defaultValue: t('errors.default') }));
    }
  }, [searchParams, t]);

  const onSubmit = async (formData: LoginFormValues) => {
    const instanceApiUrl = await localStorageGet('api_url');

    if (!instanceApiUrl) {
      toast.error(t('errors.noServer'));
      return;
    }

    try {
      setLoading(true);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const session = await passwordGrant(instanceApiUrl, formData, controller.signal);
      clearTimeout(timeoutId);
      setLoading(false);

      if (parseJwt(session.accessToken)?.temp_pw) {
        navigate(`/password`, { replace: true, state: { tmp_jwt: session.accessToken } });
        return;
      }

      if (ssoLinkToken) {
        const linkResult = await completeSsoLink(instanceApiUrl, ssoLinkToken, session.accessToken);
        if (!linkResult.success) {
          setError(t(`errors.sso.${linkResult.error}`, { defaultValue: t('errors.sso.link_failed') }));
          return;
        }
        setSsoLinkToken(null);
      }

      storeSession(session);
      dispatch({ type: 'LOG_IN' });
      navigate('/', { replace: true });
    } catch (e) {
      setLoading(false);

      if (e instanceof OAuthError) {
        // invalid_grant covers wrong password, inactive/suspended and SSO-managed accounts alike.
        if (e.error === 'access_denied') {
          setError(t('errors.sso.tenant_requires_sso'));
        } else {
          toast.error(e.error === 'invalid_grant' ? t('errors.invalidCredentials') : t('errors.default'));
        }
        return;
      }

      if (e instanceof Error && e.name === 'AbortError') {
        toast.error(t('errors.timeout'));
      } else if (e instanceof TypeError) {
        // fetch rejects with a TypeError when the server cannot be reached.
        toast.error(t('errors.network'));
      } else {
        toast.error(t('errors.default'));
      }
    }
  };

  const handleSsoLogin = async (options: InitiateSsoOptions = {}) => {
    const instanceApiUrl = localStorageGet('api_url');
    if (!instanceApiUrl) {
      toast.error(t('errors.noServer'));
      return;
    }
    try {
      setSsoLoading(true);
      const url = await initiateSso(instanceApiUrl, options);

      if (Capacitor.isNativePlatform()) {
        // Capacitor sends an off-origin WebView to the system browser.
        await Browser.open({ url });
        return;
      }

      window.location.href = url;
    } catch {
      setSsoLoading(false);
      toast.error(t('errors.default'));
    }
  };

  useEffect(() => {
    if (searchParams.get('via') !== 'eduplaces') return;
    const ssoError = searchParams.get('sso_error');
    if (ssoError === 'school_not_provisioned') {
      // Without a remembered instance the code field asks for one, and confirming it resumes the launch.
      navigate('/login?via=eduplaces', { replace: true });
      return;
    }
    if (ssoError) return;
    if (ssoStatus === undefined) return;
    if (!ssoAvailable) return;
    if (!ssoBrowserSupported) return;
    const loginHint = searchParams.get('login_hint') ?? undefined;
    handleSsoLogin({ loginHint, resumesLaunch: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, ssoAvailable, ssoStatus]);

  const declineClaim = async () => {
    if (!ssoLinkToken) return;
    const jwt = await declineAccountClaim(ssoLinkToken);
    if (!jwt) {
      setError(t('idp.claim.declineFailed'));
      return;
    }
    handleOAuthLogin(jwt);
    dispatch({ type: 'LOG_IN' });
    navigate('/', { replace: true });
  };

  return {
    onSubmit,
    isLoading,
    isSsoLoading,
    loginError,
    setError,
    linkBanner,
    setLinkBanner,
    handleSsoLogin,
    ssoAvailable,
    ssoEnforced,
    showPasswordLogin,
    ssoStatusPending,
    ssoBrowserSupported,
    ssoLinkToken,
    claimable,
    declineClaim,
  };
};
