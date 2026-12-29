import { test, expect } from '../../support';
import { daysFromToday } from '../../support/helpers';

test.describe('Indicadores operacionais no dashboard administrativo', () => {
  test('Atualizar indicadores após confirmação de nova reserva', async ({ app }) => {
    const room = await app.db.createRoom({ pricePerNight: 500, capacity: 2 });
    const customer = await app.db.createCustomer();
    const reservation = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(15),
      checkOut: daysFromToday(17),
      nights: 2,
      pricePerNight: 500,
      status: 'pending',
    });

    try {
      await app.adminLogin.loginAsAdmin();
      await expect(app.adminDashboard.recentRow(reservation.code)).toContainText('Pendente');

      await app.payment.goto(reservation.code);
      await app.payment.payWithPix('approved');
      await expect(app.page).toHaveURL(new RegExp(`/confirmation/${reservation.code}`));

      await app.adminDashboard.goto();

      const confirmedCount = await app.adminDashboard.getConfirmedCount();
      expect(confirmedCount).toBeGreaterThanOrEqual(1);
      await expect(app.adminDashboard.kpiRevenue).toBeVisible();
      await expect(app.adminDashboard.recentRow(reservation.code)).toContainText('Confirmada');
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Recalcular indicadores após cancelamento de reserva confirmada', async ({ app }) => {
    const room = await app.db.createRoom({ pricePerNight: 500, capacity: 2 });
    const customer = await app.db.createCustomer();
    const reservation = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(18),
      checkOut: daysFromToday(20),
      nights: 2,
      pricePerNight: 500,
      status: 'confirmed',
    });
    await app.db.createPayment({
      reservationId: reservation.id,
      status: 'approved',
      amount: 1000,
    });

    try {
      await app.adminLogin.loginAsAdmin();
      await expect(app.adminDashboard.recentRow(reservation.code)).toContainText('Confirmada');

      await app.adminReservations.goto();
      await app.adminReservations.searchInput.fill(reservation.code);
      await app.adminReservations.openDetails(reservation.code);
      await app.adminReservations.changeStatusInModal('cancelled', 'Cancelamento teste dashboard');
      await expect(app.adminReservations.reservationStatus(reservation.code)).toContainText(
        'Cancelada',
      );

      await app.adminDashboard.goto();

      const cancelledCount = await app.adminDashboard.getCancelledCount();
      expect(cancelledCount).toBeGreaterThanOrEqual(1);
      await expect(app.adminDashboard.kpiRevenue).toBeVisible();
      await expect(app.adminDashboard.recentRow(reservation.code)).toContainText('Cancelada');
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });
});
