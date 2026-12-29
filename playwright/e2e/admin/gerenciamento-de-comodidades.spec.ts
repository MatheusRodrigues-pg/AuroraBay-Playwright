import { test, expect } from '../../support';
import { uniqueId } from '../../support/helpers';

test.describe('Gerenciamento de comodidades', () => {
  test('Cadastrar comodidade associada a quartos e disponibilizá-la no catálogo público', async ({
    app,
  }) => {
    const amenityName = `Comodidade Admin QA ${uniqueId()}`;
    const roomA = await app.db.createRoom({ isActive: true });
    const roomB = await app.db.createRoom({ isActive: true });

    try {
      await app.adminLogin.loginAsAdmin();
      await app.adminAmenities.goto();

      await app.adminAmenities.createAmenity(amenityName, [roomA.slug, roomB.slug]);

      await expect(app.page.getByRole('cell', { name: amenityName })).toBeVisible();

      await app.catalog.goto();
      await expect(app.page.getByLabel(amenityName)).toBeVisible();
    } finally {
      await app.db.deleteAmenityByName(amenityName);
      await app.db.deleteRoom(roomA.id);
      await app.db.deleteRoom(roomB.id);
    }
  });

  test('Excluir comodidade preservando os quartos associados', async ({ app }) => {
    const room = await app.db.createRoom({ isActive: true });
    const amenity = await app.db.createAmenity();
    await app.db.linkRoomAmenity(room.id, amenity.id);

    try {
      await app.adminLogin.loginAsAdmin();
      await app.adminAmenities.goto();

      await app.adminAmenities.deleteAmenityConfirmingDialog(amenity.slug);
      await expect(app.adminAmenities.amenityRow(amenity.slug)).toBeHidden();

      await app.catalog.goto();
      await expect(app.catalog.roomHeading(room.name)).toBeVisible();
    } finally {
      await app.db.deleteAmenity(amenity.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Impedir cadastro de comodidade com nome duplicado ignorando maiúsculas e minúsculas', async ({
    app,
  }) => {
    const amenity = await app.db.createAmenity({ name: `Sauna QA ${uniqueId()}` });

    try {
      await app.adminLogin.loginAsAdmin();
      await app.adminAmenities.goto();

      await app.adminAmenities.createAmenity(amenity.name.toLowerCase());

      await expect(app.page.getByText(/já existe|duplicad/i).first()).toBeVisible();
    } finally {
      await app.db.deleteAmenity(amenity.id);
    }
  });

  test('Impedir Recepcionista de gerenciar comodidades', async ({ app }) => {
    await app.adminLogin.loginAsReceptionist();

    const response = await app.page.request.post('/api/amenities', {
      data: { name: `Proibida QA ${uniqueId()}` },
    });
    expect(response.status()).toBe(403);
  });
});
