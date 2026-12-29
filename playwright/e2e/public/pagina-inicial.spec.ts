import { test, expect } from '../../support';
import { daysFromToday } from '../../support/helpers';

test.describe('Busca rápida de acomodações na página inicial', () => {
  test.describe.configure({ mode: 'serial' });

  test('Buscar quartos com período válido a partir da página inicial', async ({ app }) => {
    const room = await app.db.createRoom({ capacity: 2, isActive: true });
    const checkIn = daysFromToday(10);
    const checkOut = daysFromToday(12);

    try {
      await app.home.goto();
      await app.home.searchRooms(checkIn, checkOut, 2);

      await expect(app.page).toHaveURL(/\/rooms/);
      await expect(app.catalog.checkInInput).toHaveValue(checkIn);
      await expect(app.catalog.checkOutInput).toHaveValue(checkOut);
      await expect(app.catalog.guestsSelect).toHaveValue('2');
      await expect(app.catalog.roomHeading(room.name)).toBeVisible();
    } finally {
      await app.db.deleteRoom(room.id);
    }
  });

  test('Impedir busca rápida com datas inválidas — check-in ontem e check-out amanhã', async ({
    app,
  }) => {
    await app.home.goto();
    await app.home.searchRooms(daysFromToday(-1), daysFromToday(1), 2);

    const validationMessage = await app.home.getFieldValidationMessage('checkIn');
    expect(validationMessage).not.toBe('');
    await expect(app.page).toHaveURL(/\/$/);
  });

  test('Impedir busca rápida com datas inválidas — check-in e check-out no mesmo dia', async ({
    app,
  }) => {
    const sameDay = daysFromToday(5);

    await app.home.goto();
    await app.home.searchRooms(sameDay, sameDay, 2);

    const validationMessage = await app.home.getFieldValidationMessage('checkOut');
    expect(validationMessage).not.toBe('');
    await expect(app.page).toHaveURL(/\/$/);
  });

  test('Impedir busca rápida com datas inválidas — check-out anterior ao check-in', async ({
    app,
  }) => {
    await app.home.goto();
    await app.home.searchRooms(daysFromToday(6), daysFromToday(5), 2);

    const validationMessage = await app.home.getFieldValidationMessage('checkOut');
    expect(validationMessage).not.toBe('');
    await expect(app.page).toHaveURL(/\/$/);
  });

  test('Exibir página inicial quando não houver quartos ativos', async ({ app }) => {
    const activeRoomIds = await app.db.deactivateAllRooms();

    try {
      await app.home.goto();

      await expect(app.home.heroHeading).toBeVisible();
      await expect(app.home.searchButton).toBeVisible();
      await expect(app.home.featuredRoomCards).toHaveCount(0);
    } finally {
      await app.db.activateRooms(activeRoomIds);
    }
  });
});
