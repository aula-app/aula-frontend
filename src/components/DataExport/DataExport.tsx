import { exportSelfData } from '@/services/users';
import { useAppStore } from '@/store';
import { errorAlert } from '@/utils';
import { Button, Stack, Typography } from '@mui/material';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import KnowMore from '../KnowMore';

/**
 * Renders data export button
 * @component DataExport
 */
const DataExport: React.FC = () => {
  const { t } = useTranslation();
  const [, dispatch] = useAppStore();

  const downloadDataExport = async () => {
    const response = await exportSelfData();

    if (response.error) {
      errorAlert(t(response.error), dispatch);
      return;
    }

    const file = document.createElement('a');
    file.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(JSON.stringify(response.data));
    file.download = `data_export_${dayjs().format('YYYY-MM-DD_HH:mm')}.txt`;
    file.style.display = 'none';
    document.body.appendChild(file);
    file.click();
    document.body.removeChild(file);
  };

  return (
    <Stack gap={2}>
      <Typography variant="h3">
        <KnowMore title={t('requests.exportData.info')}>{t('settings.account.export')}</KnowMore>
      </Typography>

      <Button
        variant="contained"
        color="info"
        onClick={downloadDataExport}
        fullWidth
        data-testid="download-data-export-button"
      >
        {t('requests.exportData.button')}
      </Button>
    </Stack>
  );
};

export default DataExport;
