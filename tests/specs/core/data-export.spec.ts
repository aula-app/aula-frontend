import { readFile } from 'node:fs/promises';
import { expect, test } from '../../fixtures/aula-tests-fixture';
import * as navigation from '../../interactions/navigation';

/**
 * Data Export Tests
 * Users download their own GDPR data export from the profile, without an admin approving it.
 */
test('User downloads their data export from the profile', async ({ seededUser, newPageFor }) => {
  const userPage = await newPageFor('user');

  await navigation.goToProfile(userPage);
  await navigation.openAccordion(userPage, 'privacy-panel-button');

  const downloadEvent = userPage.waitForEvent('download');
  await userPage.getByTestId('download-data-export-button').click();
  const download = await downloadEvent;

  expect(download.suggestedFilename()).toMatch(/^data_export_.*\.txt$/);
  expect(await readFile(await download.path(), 'utf-8')).toContain(seededUser.realName);
});
