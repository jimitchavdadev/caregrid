import { expect, test } from '@playwright/test';

test('CareGrid end-to-end clinical operations workflow', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'CareGrid Operations' })).toBeVisible();

  await page.getByRole('button', { name: /Sign In to CareGrid/i }).click();
  await expect(page.getByRole('heading', { name: 'Operations Command Center' })).toBeVisible();
  await expect(page.getByText('Department Bed Capacity')).toBeVisible();

  await page.getByRole('link', { name: 'Patients' }).click();
  await expect(page.getByRole('heading', { name: 'Patient Registry' })).toBeVisible();
  const uniqueLast = `Playwright${Date.now().toString().slice(-4)}`;
  await page.getByPlaceholder('First name').fill('Nadia');
  await page.getByPlaceholder('Last name').fill(uniqueLast);
  await page.getByPlaceholder('Phone number').fill('+91-98201-77700');
  await page.getByPlaceholder('Emergency contact name & phone').fill('Sam (+91-98201-77701)');
  await page.getByRole('button', { name: 'Register Patient' }).click();
  await expect(page.getByText(`Nadia ${uniqueLast}`)).toBeVisible();

  await page.getByRole('link', { name: 'Bed Allocation' }).click();
  await expect(page.getByRole('heading', { name: 'Bed Allocation Matrix' })).toBeVisible();

  await page.getByRole('link', { name: 'Billing Handoffs' }).click();
  await expect(page.getByRole('heading', { name: 'Billing Hand-Offs' })).toBeVisible();

  await page.getByRole('link', { name: 'Audit Trail' }).click();
  await expect(page.getByRole('heading', { name: 'Immutable Audit Trail' })).toBeVisible();
  await expect(page.getByText(`Nadia ${uniqueLast}`).first()).toBeVisible();
});
