import { test, expect } from '../../support';

test.describe('Autenticação na área administrativa', () => {
  test('Autenticar usuário administrativo ativo — Administrador', async ({ app }) => {
    const { email, password } = app.adminLogin.credentials.admin;

    await app.adminLogin.goto();
    await app.adminLogin.login(email, password);

    await expect(app.page).toHaveURL(/\/admin$/);
    await expect(app.adminDashboard.userRole).toContainText('Administrador');
  });

  test('Autenticar usuário administrativo ativo — Recepcionista', async ({ app }) => {
    const { email, password } = app.adminLogin.credentials.receptionist;

    await app.adminLogin.goto();
    await app.adminLogin.login(email, password);

    await expect(app.page).toHaveURL(/\/admin$/);
    await expect(app.adminDashboard.userRole).toContainText('Recepcionista');
  });

  test('Encerrar sessão administrativa', async ({ app }) => {
    await app.adminLogin.loginAsAdmin();

    await app.adminDashboard.logout();

    await expect(app.page).toHaveURL(/\/admin\/login/);

    await app.adminDashboard.goto();
    await expect(app.page).toHaveURL(/\/admin\/login/);
  });

  test('Impedir autenticação com senha incorreta', async ({ app }) => {
    const { email } = app.adminLogin.credentials.admin;

    await app.adminLogin.goto();
    await app.adminLogin.login(email, 'SenhaIncorreta@000');

    await expect(app.adminLogin.errorAlert).toBeVisible();
    await expect(app.page).toHaveURL(/\/admin\/login/);
  });

  test('Impedir autenticação com e-mail não cadastrado', async ({ app }) => {
    await app.adminLogin.goto();
    await app.adminLogin.login('naoexiste@aurorabay.com', 'Qualquer@123');

    await expect(app.adminLogin.errorAlert).toBeVisible();
    await expect(app.page).toHaveURL(/\/admin\/login/);
  });

  test('Impedir autenticação de usuário administrativo desativado', async ({ app }) => {
    const { email, password } = app.adminLogin.credentials.inactive;

    await app.adminLogin.goto();
    await app.adminLogin.login(email, password);

    await expect(app.adminLogin.errorAlert).toBeVisible();
    await expect(app.page).toHaveURL(/\/admin\/login/);
  });

  test('Bloquear acesso à área administrativa sem autenticação válida', async ({ app }) => {
    await app.adminDashboard.goto();

    await expect(app.page).toHaveURL(/\/admin\/login/);
  });
});
