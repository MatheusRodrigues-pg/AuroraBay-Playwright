import { test, expect } from '../../support';
import { daysFromToday, uniqueId } from '../../support/helpers';

test.describe('Visualização do comprovante da reserva', () => {
  test('Exibir comprovante completo para reserva confirmada', async ({ app }) => {
    const room = await app.db.createRoom({ pricePerNight: 500, capacity: 2 });
    const customer = await app.db.createCustomer();
    const reservation = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(15),
      checkOut: daysFromToday(17),
      nights: 2,
      pricePerNight: 500,
      status: 'confirmed',
    });
    const payment = await app.db.createPayment({
      reservationId: reservation.id,
      status: 'approved',
      amount: 1000,
    });

    try {
      await app.confirmation.goto(reservation.code);

      await expect(app.confirmation.reservationCode).toHaveText(reservation.code);
      await expect(app.confirmation.reservationStatus).toContainText('Confirmada');
      await expect(app.confirmation.paymentStatus).toContainText('Aprovado');
      await expect(app.confirmation.roomName).toHaveText(room.name);
      await expect(app.confirmation.customerName).toHaveText(customer.name);
      await expect(app.confirmation.transactionId).toHaveText(payment.transaction_id);
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Exibir opção de pagamento no comprovante de reserva pendente', async ({ app }) => {
    const room = await app.db.createRoom({ pricePerNight: 500, capacity: 2 });
    const customer = await app.db.createCustomer();
    const reservation = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(18),
      checkOut: daysFromToday(20),
      nights: 2,
      pricePerNight: 500,
      status: 'pending',
    });

    try {
      await app.confirmation.goto(reservation.code);

      await expect(app.confirmation.reservationCode).toHaveText(reservation.code);
      await expect(app.confirmation.reservationStatus).toContainText('Pendente');
      await expect(app.confirmation.payNowButton).toBeVisible();
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Informar quando o código do comprovante não existir', async ({ app }) => {
    await app.confirmation.goto(`AUR-${uniqueId().slice(0, 6).toUpperCase()}`);

    await expect(app.page.getByText(/404|não encontrad/i).first()).toBeVisible();
  });
});
