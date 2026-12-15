import Icon from '@/components/new/Icon/Icon';
import Switch from '@/v2/components/input/Switch';
import Tooltip from '@/v2/components/ui/Tooltip';
import { CandidateKind } from '@/services/idpMigration';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  kind: CandidateKind;
  checked: boolean;
  onChange: (checked: boolean) => void;
  'data-testid'?: string;
}

const ArchivedToggle = ({ kind, checked, onChange, 'data-testid': testId }: Props) => {
  const { t } = useTranslation();
  const infoId = useId();

  return (
    <span className="inline-flex items-center gap-1">
      <Switch
        label={t(`v2.ui.idpSync.linkArchived.${kind}`)}
        checked={checked}
        onChange={onChange}
        aria-describedby={infoId}
        data-testid={testId}
      />
      <Tooltip
        id={infoId}
        tapToShow
        className="px-3 text-sm text-text-primary"
        content={t('v2.ui.idpSync.archivedInfo')}
      >
        <button
          type="button"
          aria-label={t('v2.ui.idpSync.archivedInfoLabel')}
          className="inline-flex cursor-help rounded-full text-muted hover:text-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
          data-testid={testId ? `${testId}-info` : undefined}
        >
          <Icon type="about" size="1.2em" />
        </button>
      </Tooltip>
    </span>
  );
};

export default ArchivedToggle;
