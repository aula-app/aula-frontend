import Icon from '@/v2/components/ui/Icon/Icon';
import { useTranslation } from 'react-i18next';
import { twMerge } from 'tailwind-merge';
import { PhaseStatus as PhaseStatusType } from './getPhaseStatus';

interface PhaseStatusProps {
  status: PhaseStatusType;
  className?: string;
}

const PhaseStatus = ({ status, className }: PhaseStatusProps) => {
  const { t } = useTranslation();

  return (
    <span
      className={twMerge(
        'inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-2xl rounded-b-none p-1 px-3',
        'text-xs font-medium',
        status.colors,
        className
      )}
    >
      <Icon type={status.icon} className="-mx-1" aria-hidden="true" />
      <span className="ml-1">{t(status.label)}</span>
    </span>
  );
};

export default PhaseStatus;
