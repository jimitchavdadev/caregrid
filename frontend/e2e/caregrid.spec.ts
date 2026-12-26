import { expect, test } from '@playwright/test';

test('CareGrid comprehensive end-to-end clinical operations workflow', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => pageErrors.push(e.message));

  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'CareGrid Operations' })).toBeVisible();

  await page.getByRole('button', { name: /Sign In to CareGrid/i }).click();
  await expect(page.getByRole('heading', { name: 'Operations Command Center' })).toBeVisible();
  await expect(page.getByText('Department Bed Capacity')).toBeVisible();

  // 1. Register & edit patient
  await page.getByRole('link', { name: 'Patients' }).click();
  await expect(page.getByRole('heading', { name: 'Patient Registry' })).toBeVisible();
  const uniqueLast = `PW${Date.now().toString().slice(-5)}`;
  await page.getByPlaceholder('First name').fill('Nadia');
  await page.getByPlaceholder('Last name').fill(uniqueLast);
  await page.getByPlaceholder('Phone number').fill('+91-98201-77700');
  await page.getByPlaceholder('Emergency contact name & phone').fill('Sam (+91-98201-77701)');
  await page.getByRole('button', { name: 'Register Patient' }).click();
  await expect(page.getByText(`Nadia ${uniqueLast}`)).toBeVisible();

  const row = page.locator('tr', { hasText: `Nadia ${uniqueLast}` });
  await row.getByRole('button', { name: 'Edit' }).click();
  await row.getByLabel('Edit allergies').fill('Latex');
  await row.getByRole('button', { name: 'Save' }).click();
  await expect(row.getByText('Latex')).toBeVisible();

  // 2. Admit, transfer, and discharge patient
  await page.getByRole('link', { name: 'Admissions' }).click();
  await expect(page.getByRole('heading', { name: 'Admissions & Bed Assignment' })).toBeVisible();
  const patientSelect = page.getByLabel('Patient');
  const patientOpt = await patientSelect.locator('option', { hasText: `Nadia ${uniqueLast}` }).first().getAttribute('value');
  if (patientOpt) {
    await patientSelect.selectOption(patientOpt);
  }
  await page.getByPlaceholder('Chief complaint & triage note').fill('E2E chest observation');
  await page.getByRole('button', { name: 'Admit & Allocate Bed' }).click();
  await expect(page.locator('p', { hasText: 'E2E chest observation' }).first()).toBeVisible();

  const admCard = page.locator('div.rounded-lg.border', { hasText: 'E2E chest observation' }).first();
  if (await admCard.getByRole('button', { name: 'Transfer' }).isVisible()) {
    await admCard.getByRole('button', { name: 'Transfer' }).click();
  }
  await admCard.getByRole('button', { name: 'Discharge Patient' }).click();
  await expect(admCard.getByText('DISCHARGED')).toBeVisible();

  // 3. Bed Allocation matrix
  await page.getByRole('link', { name: 'Bed Allocation' }).click();
  await expect(page.getByRole('heading', { name: 'Bed Allocation Matrix' })).toBeVisible();

  // 4. Appointments
  await page.getByRole('link', { name: 'Appointments' }).click();
  await expect(page.getByRole('heading', { name: 'Appointment Scheduling' })).toBeVisible();
  const day = String((Date.now() % 28) + 1).padStart(2, '0');
  const hr = String(8 + (Math.floor(Date.now() / 1000) % 10)).padStart(2, '0');
  const apptTime = `2027-02-${day}T${hr}:00`;
  const apptEnd = `2027-02-${day}T${hr}:30`;
  await page.getByLabel('Start time').fill(apptTime);
  await page.getByLabel('End time').fill(apptEnd);
  await page.getByPlaceholder('Consultation reason').fill(`E2E Consult ${uniqueLast}`);
  await page.getByRole('button', { name: 'Book Appointment' }).click();
  await expect(page.getByText(`E2E Consult ${uniqueLast}`)).toBeVisible();

  // 5. Staff Rosters
  await page.getByRole('link', { name: 'Staff Rosters' }).click();
  await expect(page.getByRole('heading', { name: 'Staff Rosters & Shift Coverage' })).toBeVisible();

  // 6. Billing Handoffs
  await page.getByRole('link', { name: 'Billing Handoffs' }).click();
  await expect(page.getByRole('heading', { name: 'Billing Hand-Offs' })).toBeVisible();

  // 7. Audit Trail + reload persistence
  await page.getByRole('link', { name: 'Audit Trail' }).click();
  await expect(page.getByRole('heading', { name: 'Immutable Audit Trail' })).toBeVisible();
  await expect(page.getByText(`Nadia ${uniqueLast}`).first()).toBeVisible();
  await page.reload();
  await expect(page.getByText(`Nadia ${uniqueLast}`).first()).toBeVisible();

  // 8. Responsive viewports check
  for (const vp of [
    { name: 'desktop', width: 1440, height: 900 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'mobile', width: 390, height: 844 },
  ]) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'Operations Command Center' })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    await page.screenshot({ path: `../test-results/remediated-${vp.name}-home.png`, fullPage: true });
  }

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});
