import { Buffer } from 'node:buffer';
import { test, expect } from '@playwright/test';
async function login(page, email, password = 'Demo-Password-123') {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Logout', exact: true })).toBeVisible();
}
test('student discovers and applies; recruiter reviews; status survives refresh', async ({
  page,
}) => {
  await login(page, 'student@example.test');
  await page.getByLabel('Location', { exact: true }).fill('Delhi');
  await page.getByLabel('Role or category').fill('Frontend');
  await page.getByLabel('Minimum salary (LPA)').fill('10');
  await page.getByLabel('Maximum salary (LPA)').fill('15');
  await page.getByRole('button', { name: 'Search jobs' }).click();
  await expect(page).toHaveURL(/minSalary=10/);
  await page.getByRole('link', { name: 'Frontend Developer', exact: true }).click();
  const detailUrl = page.url();
  await expect(page.getByText('0 years', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Apply now' }).click();
  await expect(page.getByRole('button', { name: 'Applied (pending)', exact: true })).toBeDisabled();
  await page.reload();
  await expect(page).toHaveURL(detailUrl);
  await expect(page.getByRole('button', { name: 'Applied (pending)', exact: true })).toBeDisabled();
  await page.getByRole('link', { name: 'Profile', exact: true }).click();
  await expect(page.getByRole('cell', { name: 'pending', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Logout', exact: true }).click();
  await login(page, 'recruiter@example.test');
  await page.getByRole('link', { name: 'View applicants for Frontend Developer' }).click();
  await expect(page.getByRole('cell', { name: 'student@example.test' })).toBeVisible();
  await page.getByLabel('Status for Demo Student').selectOption('accepted');
  await expect(page.getByLabel('Status for Demo Student')).toHaveValue('accepted');
  await page.getByRole('button', { name: 'Logout', exact: true }).click();
  await login(page, 'student@example.test');
  await page.goto('/profile');
  await expect(page.getByRole('cell', { name: 'accepted', exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('persist:root'))).toBeNull();
});
test('recruiter registers company and posts using a direct link', async ({ page }) => {
  await login(page, 'recruiter@example.test');
  await page.goto('/admin/companies/create');
  await page.getByLabel('Company name', { exact: true }).fill('Browser Test Company');
  await page.getByRole('button', { name: 'Create company', exact: true }).click();
  await page.getByLabel('Description', { exact: true }).fill('A fictional test company');
  await page.getByLabel('Website', { exact: true }).fill('https://example.com');
  await page.getByLabel('Location', { exact: true }).fill('Remote');
  await page.getByRole('button', { name: 'Save company' }).click();
  await expect(page.getByText('Browser Test Company', { exact: true })).toBeVisible();
  await page.goto('/admin/jobs/create');
  await page.getByLabel('Title', { exact: true }).fill('Browser Test Engineer');
  await page.getByLabel('Location', { exact: true }).fill('Remote');
  await page.getByLabel('Description', { exact: true }).fill('Build reliable products');
  await page.getByLabel('Requirements (comma separated)').fill('React, Testing');
  await page.getByLabel('Salary (LPA)').fill('15');
  await page.getByLabel('Experience (years)').fill('0');
  await page.getByLabel('Open positions').fill('2');
  await page.getByLabel('Company', { exact: true }).selectOption({ label: 'Browser Test Company' });
  await page.getByRole('button', { name: 'Post job', exact: true }).click();
  await expect(
    page.getByRole('link', { name: 'View applicants for Browser Test Engineer' }),
  ).toBeVisible();
});
test('profile failure preserves form and controlled close works', async ({ page }) => {
  await login(page, 'student@example.test');
  await page.goto('/profile');
  await page.getByRole('button', { name: 'Edit profile' }).click();
  await page.getByLabel('Bio', { exact: true }).fill('Keep my unsaved text');
  await page.getByLabel('Resume (PDF, up to 5 MB)').setInputFiles({
    name: 'resume.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('invalid PDF'),
  });
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByRole('alert')).toContainText('valid PDF');
  await expect(page.getByLabel('Bio', { exact: true })).toHaveValue('Keep my unsaved text');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
});
test('anonymous and wrong-role direct links do not mount protected content', async ({ page }) => {
  await page.goto('/admin/jobs/create');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByLabel('Open positions')).not.toBeVisible();
  await login(page, 'student@example.test');
  await page.goto('/admin/jobs/create');
  await expect(page).toHaveURL(/\/jobs$/);
});
test('signup creates an account and expired sessions clear private views', async ({ page }) => {
  await page.goto('/signup');
  await page.getByLabel('Full name', { exact: true }).fill('Browser Student');
  await page.getByLabel('Email', { exact: true }).fill('browser@example.test');
  await page.getByLabel('Phone number', { exact: true }).fill('0012345678');
  await page.getByLabel('Password', { exact: true }).fill('Demo-Password-123');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Check your inbox.' })).toBeVisible();
  const outbox = await page.request
    .get('http://localhost:4188/test/auth-outbox')
    .then((response) => response.json());
  const link = outbox
    .filter((message) => message.email === 'browser@example.test' && message.type === 'email')
    .at(-1);
  await page.goto(`/auth/confirm?token_hash=${link.token_hash}&type=email`);
  await expect(page).toHaveURL(/\/auth\/confirm$/);
  await page.getByRole('button', { name: 'Confirm email', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Logout', exact: true })).toBeVisible();
  await page.goto('/profile');
  await expect(page.getByText('You have not applied to any jobs yet.')).toBeVisible();
  await page.context().clearCookies();
  await page.reload();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText('browser@example.test', { exact: true })).not.toBeVisible();
});
test('mobile job search fits the viewport and filters can be cleared', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/jobs?location=Nowhere&minSalary=999');
  await expect(page.getByText('No matching jobs. Try adjusting your filters.')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByRole('link', { name: 'Frontend Developer', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.screenshot({ path: testInfo.outputPath('mobile-jobs.png'), fullPage: true });
});
test('password recovery verifies the email link and updates Supabase credentials', async ({
  page,
}) => {
  await page.goto('/auth/forgot-password');
  await page.getByLabel('Email', { exact: true }).fill('other@example.test');
  await page.getByRole('button', { name: 'Send reset link', exact: true }).click();
  await expect(
    page.getByText('If an account exists for that email, a password reset link has been sent.'),
  ).toBeVisible();
  const outbox = await page.request
    .get('http://localhost:4188/test/auth-outbox')
    .then((response) => response.json());
  const link = outbox
    .filter((message) => message.email === 'other@example.test' && message.type === 'recovery')
    .at(-1);
  await page.goto(`/auth/reset-password?token_hash=${link.token_hash}&type=recovery`);
  await expect(page).toHaveURL(/\/auth\/reset-password$/);
  await page.getByRole('button', { name: 'Verify reset link', exact: true }).click();
  await page.getByLabel('New password', { exact: true }).fill('Updated-Password-456');
  await page.getByLabel('Confirm new password', { exact: true }).fill('Updated-Password-456');
  await page.getByRole('button', { name: 'Update password', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'A fresh start, secured.' })).toBeVisible();
  await page.getByRole('button', { name: 'Logout', exact: true }).click();
  await login(page, 'other@example.test', 'Updated-Password-456');
  await expect(page.getByRole('heading', { name: 'Great teams start here.' })).toBeVisible();
});
test('confirmation failures can be recovered by requesting another email', async ({ page }) => {
  await page.goto('/auth/confirm?token_hash=expired-example-token&type=email');
  await page.getByRole('button', { name: 'Confirm email', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('invalid or has expired');
  await page.getByRole('link', { name: 'Request a new confirmation', exact: true }).click();
  await page.getByLabel('Email', { exact: true }).fill('missing@example.test');
  await page.getByRole('button', { name: 'Resend confirmation', exact: true }).click();
  await expect(
    page.getByText('If your account needs confirmation, a new link has been sent.'),
  ).toBeVisible();
});
