import { test, expect } from '../../support';
import { daysFromToday } from '../../support/helpers';

test.describe('Consulta pública de reserva por código', () => {
  test('Consultar reserva existente sem diferenciar maiúsculas e minúsculas', async ({ app }) => {
    const room = await app.db.createRoom({ pricePerNight: 500, capacity: 2 });
    const customer = await app.db.createCustomer();
    const reservation = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(15),
      checkOut: daysFromToday(17),
      nights: 2,
      status: 'confirmed',
    });
    await app.db.createPayment({
      reservationId: reservation.id,
      status: 'approved',
      amount: 1000,
    });
    await app.db.createStatusHistory({
      reservationId: reservation.id,
      fromStatus: null,
      toStatus: 'pending',
    });
    await app.db.createStatusHistory({
      reservationId: reservation.id,
      fromStatus: 'pending',
      toStatus: 'confirmed',
    });

    try {
      await app.reservationSearch.goto();
      await app.reservationSearch.searchByCode(reservation.code.toLowerCase());

      await expect(app.reservationSearch.resultSection).toBeVisible();
      await expect(app.reservationSearch.resultSection).toContainText(reservation.code);
      await expect(app.reservationSearch.resultSection).toContainText(room.name);
      await expect(app.reservationSearch.resultSection).toContainText(customer.name);
      await expect(app.reservationSearch.resultSection).toContainText('Confirmada');
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Oferecer acesso ao pagamento ao consultar reserva pendente', async ({ app }) => {
    const room = await app.db.createRoom({ pricePerNight: 500, capacity: 2 });
    const customer = await app.db.createCustomer();
    const reservation = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(18),
      checkOut: daysFromToday(20),
      nights: 2,
      status: 'pending',
    });
    await app.db.createPayment({
      reservationId: reservation.id,
      status: 'declined',
      amount: 1000,
      failureReason: 'Cartão recusado pela operadora',
    });

    try {
      await app.reservationSearch.goto();
      await app.reservationSearch.searchByCode(reservation.code);

      await expect(app.reservationSearch.resultSection).toBeVisible();
      await expect(app.reservationSearch.resultSection).toContainText('Pendente');
      await expect(app.reservationSearch.resultSection).toContainText('Recusado');
      await expect(app.page.getByRole('link', { name: /pagamento/i })).toBeVisible();
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Informar quando o código consultado não corresponder a nenhuma reserva', async ({ app }) => {
    await app.reservationSearch.goto();
    await app.reservationSearch.searchByCode('AUR-000000');

    await expect(app.reservationSearch.errorAlert).toBeVisible();
    await expect(app.reservationSearch.errorAlert).toContainText(/nenhuma reserva encontrada/i);
  });

  test('Impedir consulta sem informar o código', async ({ app }) => {
    await app.reservationSearch.goto();
    await app.reservationSearch.submitButton.click();

    await expect(app.reservationSearch.errorAlert).toBeVisible();
  });
});
