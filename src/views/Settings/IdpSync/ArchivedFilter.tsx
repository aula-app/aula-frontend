import SelectInput from '@/v2/components/input/SelectInput';
import { useTranslation } from 'react-i18next';
import { ArchivedFilter as Filter } from './ReviewTable/candidates';

const FILTERS: Filter[] = ['all', 'archived', 'active'];

interface Props {
  value: Filter;
  onChange: (value: Filter) => void;
  'data-testid'?: string;
}

const ArchivedFilter = ({ value, onChange, 'data-testid': testId }: Props) => {
  const { t } = useTranslation();

  return (
    <SelectInput
      dense
      label={t('v2.ui.idpSync.filterArchived')}
      options={FILTERS.map((filter) => ({ value: filter, label: t(`v2.ui.idpSync.archivedFilter.${filter}`) }))}
      value={value}
      onChange={(next) => onChange(next as Filter)}
      data-testid={testId}
    />
  );
};

export default ArchivedFilter;
