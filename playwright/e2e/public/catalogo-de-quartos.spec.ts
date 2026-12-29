import { test, expect } from '../../support';
import { daysFromToday, uniqueId } from '../../support/helpers';

test.describe('Exploração e filtragem do catálogo de quartos', () => {
  test('Pesquisar quartos ignorando acentos e maiúsculas ou minúsculas', async ({ app }) => {
    const suffix = uniqueId();
    const room = await app.db.createRoom({
      name: `Suíte Teste QA ${suffix}`,
      isActive: true,
    });

    try {
      await app.catalog.goto();
      await app.catalog.searchByText(`suite teste qa ${suffix}`);

      await expect(app.catalog.roomHeading(room.name)).toBeVisible();
    } finally {
      await app.db.deleteRoom(room.id);
    }
  });

  test('Filtrar quartos por comodidade, capacidade e disponibilidade no período', async ({
    app,
  }) => {
    const checkIn = daysFromToday(15);
    const checkOut = daysFromToday(17);

    const amenity = await app.db.createAmenity();
    const availableRoom = await app.db.createRoom({ capacity: 4, isActive: true });
    const bookedRoom = await app.db.createRoom({ capacity: 4, isActive: true });
    const smallRoom = await app.db.createRoom({ capacity: 2, isActive: true });
    const customer = await app.db.createCustomer();

    await app.db.linkRoomAmenity(availableRoom.id, amenity.id);
    await app.db.linkRoomAmenity(bookedRoom.id, amenity.id);
    await app.db.linkRoomAmenity(smallRoom.id, amenity.id);

    const reservation = await app.db.createReservation({
      roomId: bookedRoom.id,
      customerId: customer.id,
      checkIn,
      checkOut,
      guests: 4,
      nights: 2,
      status: 'confirmed',
    });

    try {
      await app.catalog.goto();
      await app.catalog.selectAmenity(amenity.name);
      await app.catalog.filterByGuests(4);
      await app.catalog.filterByPeriod(checkIn, checkOut, true);

      await expect(app.catalog.roomHeading(availableRoom.name)).toBeVisible();
      await expect(app.catalog.roomHeading(bookedRoom.name)).toBeHidden();
      await expect(app.catalog.roomHeading(smallRoom.name)).toBeHidden();
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(availableRoom.id);
      await app.db.deleteRoom(bookedRoom.id);
      await app.db.deleteRoom(smallRoom.id);
      await app.db.deleteAmenity(amenity.id);
    }
  });

  test('Limpar filtros quando nenhuma acomodação atender aos critérios', async ({ app }) => {
    const room = await app.db.createRoom({ isActive: true });

    try {
      await app.catalog.goto();
      await app.catalog.searchByText(`quarto-inexistente-${uniqueId()}`);

      await expect(app.catalog.emptyState).toBeVisible();

      await app.catalog.clearEmptyFiltersButton.click();

      await expect(app.catalog.searchInput).toHaveValue('');
      await expect(app.catalog.roomHeading(room.name)).toBeVisible();
    } finally {
      await app.db.deleteRoom(room.id);
    }
  });

  test('Ocultar quartos inativos do catálogo público', async ({ app }) => {
    const activeRoom = await app.db.createRoom({ isActive: true });
    const inactiveRoom = await app.db.createRoom({ isActive: false });

    try {
      await app.catalog.goto();

      await expect(app.catalog.roomHeading(activeRoom.name)).toBeVisible();
      await expect(app.catalog.roomHeading(inactiveRoom.name)).toBeHidden();
    } finally {
      await app.db.deleteRoom(activeRoom.id);
      await app.db.deleteRoom(inactiveRoom.id);
    }
  });

  test('Rejeitar filtro de faixa de preço inconsistente', async ({ app }) => {
    await app.catalog.goto();
    await app.catalog.filterByPriceRange(1000, 500);

    await expect(app.catalog.errorAlert).toBeVisible();
    await expect(app.catalog.errorAlert).toContainText('Dados inválidos');
  });
});
