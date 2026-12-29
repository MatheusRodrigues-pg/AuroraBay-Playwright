import { test, expect } from '../../support';
import { daysFromToday, uniqueId } from '../../support/helpers';

test.describe('Gerenciamento de quartos do hotel', () => {
  test('Cadastrar novo quarto ativo e disponibilizá-lo no catálogo público', async ({ app }) => {
    const roomName = `Suíte Admin QA ${uniqueId()}`;

    try {
      await app.adminLogin.loginAsAdmin();
      await app.adminRooms.goto();

      await app.adminRooms.createRoomViaModal({
        name: roomName,
        category: 'suite',
        pricePerNight: 890,
        capacity: 2,
        sizeM2: 45,
        bedType: 'Cama King Size',
        shortDescription: 'Suíte criada via gestão administrativa para teste E2E.',
        description:
          'Suíte ampla criada na área administrativa para validar integração imediata com o catálogo público.',
        imageUrl:
          'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80',
      });

      await expect(app.page.getByRole('cell', { name: roomName })).toBeVisible();

      await app.catalog.goto();
      await expect(app.catalog.roomHeading(roomName)).toBeVisible();
    } finally {
      await app.db.deleteRoomByName(roomName);
    }
  });

  test('Desativar quarto existente removendo-o do catálogo público', async ({ app }) => {
    const room = await app.db.createRoom({ isActive: true });

    try {
      await app.adminLogin.loginAsAdmin();
      await app.adminRooms.goto();

      await app.adminRooms.toggleButton(room.slug).click();
      await expect(app.adminRooms.roomStatus(room.slug)).toContainText('Inativo');

      await app.catalog.goto();
      await expect(app.catalog.roomHeading(room.name)).toBeHidden();
    } finally {
      await app.db.deleteRoom(room.id);
    }
  });

  test('Excluir quarto sem reservas vinculadas', async ({ app }) => {
    const room = await app.db.createRoom({ isActive: true });

    try {
      await app.adminLogin.loginAsAdmin();
      await app.adminRooms.goto();

      await app.adminRooms.deleteRoomConfirmingDialog(room.slug);
      await expect(app.adminRooms.roomRow(room.slug)).toBeHidden();
    } finally {
      await app.db.deleteRoom(room.id);
    }
  });

  test('Impedir exclusão de quarto com reservas vinculadas', async ({ app }) => {
    const room = await app.db.createRoom({ isActive: true });
    const customer = await app.db.createCustomer();
    const reservation = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(20),
      checkOut: daysFromToday(22),
      nights: 2,
      status: 'confirmed',
    });

    try {
      await app.adminLogin.loginAsAdmin();
      await app.adminRooms.goto();

      await app.adminRooms.deleteRoomConfirmingDialog(room.slug);

      await expect(app.adminRooms.feedbackAlert).toBeVisible();
      await expect(app.adminRooms.roomRow(room.slug)).toBeVisible();
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Impedir Recepcionista de gerenciar quartos', async ({ app }) => {
    const room = await app.db.createRoom({ isActive: true });

    try {
      await app.adminLogin.loginAsReceptionist();

      const response = await app.page.request.delete(`/api/rooms/${room.id}`);
      expect(response.status()).toBe(403);
    } finally {
      await app.db.deleteRoom(room.id);
    }
  });
});
