import Toast from '@/v2/components/ui/Toast';
import { useConsentSync, useIsAuthenticated, useSessionExpiry } from '@/hooks/auth';
import { ModalProvider } from '@/v2/hooks/useModal';
import Private from '@/v2/views/private';
import Public from '@/v2/views/public';
import { useLocation } from 'react-router';

/**
 * Renders routes depending on Authenticated or Anonymous users
 */
const Routes = () => {
  const location = useLocation();
  const isAuthenticated = useIsAuthenticated(); // Variant 2

  useConsentSync(isAuthenticated, location.pathname);
  useSessionExpiry();

  const authentication = () => (isAuthenticated ? <Private /> : <Public />);

  return (
    <ModalProvider>
      {authentication()}
      <Toast />
    </ModalProvider>
  );
};
export default Routes;
