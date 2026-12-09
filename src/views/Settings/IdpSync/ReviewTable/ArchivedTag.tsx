import Icon from '@/components/new/Icon/Icon';
import { useTranslation } from 'react-i18next';
import { ARCHIVED_TAG, TAG_SHAPE } from './styles';

interface Props {
  className?: string;
  as?: 'span' | 'dt';
  'data-testid'?: string;
}

const ArchivedTag = ({ className = '', as: Tag = 'span', 'data-testid': testId }: Props) => {
  const { t } = useTranslation();

  return (
    <Tag className={`${ARCHIVED_TAG} ${TAG_SHAPE} ${className}`} data-testid={testId}>
      <Icon type="archived" size="1.1em" />
      {t('v2.ui.idpSync.archived')}
    </Tag>
  );
};

export default ArchivedTag;
