import Icon from '@/components/new/Icon/Icon';
import { useTranslation } from 'react-i18next';
import { RowKind } from './candidates';
import { ICON, TAG, TAG_SHAPE } from './styles';

interface Props {
  kind: RowKind;
  className?: string;
  as?: 'span' | 'dt';
  'data-testid'?: string;
}

const OutcomeTag = ({ kind, className = '', as: Tag = 'span', 'data-testid': testId }: Props) => {
  const { t } = useTranslation();

  return (
    <Tag className={`${TAG[kind]} ${TAG_SHAPE} ${className}`} data-testid={testId}>
      <Icon type={ICON[kind]} size="1.1em" />
      {t(`v2.ui.idpSync.outcome.${kind}`)}
    </Tag>
  );
};

export default OutcomeTag;
