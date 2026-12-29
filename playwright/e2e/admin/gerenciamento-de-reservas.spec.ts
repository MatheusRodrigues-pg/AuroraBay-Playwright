import { test, expect } from '../../support';
import { daysFromToday } from '../../support/helpers';

test.describe('Gestão administrativa de reservas', () => {
  test('Pesquisar e filtrar reservas por status e dados do hóspede', async ({ app }) => {
    const room = await app.db.createRoom({ isActive: true });
    const customer = await app.db.createCustomer();
    const pendingRes = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(15),
      checkOut: daysFromToday(17),
      nights: 2,
      status: 'pending',
    });
    const confirmedRes = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(20),
      checkOut: daysFromToday(22),
      nights: 2,
      status: 'confirmed',
    });

    try {
      await app.adminLogin.loginAsAdmin();
      await app.adminReservations.goto();

      await app.adminReservations.filterBy('pending', customer.email);

      await expect(app.adminReservations.reservationRow(pendingRes.code)).toBeVisible();
      await expect(app.adminReservations.reservationRow(confirmedRes.code)).toBeHidden();
    } finally {
      await app.db.deleteReservation(pendingRes.id);
      await app.db.deleteReservation(confirmedRes.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Cancelar reserva confirmada liberando disponibilidade e registrando histórico', async ({
    app,
  }) => {
    const room = await app.db.createRoom({ capacity: 2, isActive: true });
    const customer = await app.db.createCustomer();
    const checkIn = daysFromToday(25);
    const checkOut = daysFromToday(27);
    const reservation = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn,
      checkOut,
      nights: 2,
      status: 'confirmed',
    });

    try {
      await app.adminLogin.loginAsReceptionist();
      await app.adminReservations.goto();

      await app.adminReservations.openDetails(reservation.code);
      await app.adminReservations.changeStatusInModal('cancelled', 'Solicitação do hóspede');

      await expect(app.adminReservations.reservationStatus(reservation.code)).toContainText(
        'Cancelada',
      );
      await expect(app.adminReservations.modalHistory).toContainText('Solicitação do hóspede');

      await app.roomDetails.goto(room.slug);
      await app.roomDetails.checkAvailability(checkIn, checkOut, 2);
      await expect(app.roomDetails.availabilityStatus).toContainText('disponível');
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Concluir reserva confirmada cuja data de check-in já foi atingida', async ({ app }) => {
    const room = await app.db.createRoom({ isActive: true });
    const customer = await app.db.createCustomer();
    const reservation = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(-2),
      checkOut: daysFromToday(0),
      nights: 2,
      status: 'confirmed',
    });

    try {
      await app.adminLogin.loginAsAdmin();
      await app.adminReservations.goto();

      await app.adminReservations.openDetails(reservation.code);
      await app.adminReservations.changeStatusInModal('completed', 'Check-out realizado');

      await expect(app.adminReservations.reservationStatus(reservation.code)).toContainText(
        'Concluída',
      );
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Impedir transições de status proibidas na máquina de estados', async ({ app }) => {
    const room = await app.db.createRoom({ isActive: true });
    const customer = await app.db.createCustomer();
    const pendingRes = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(30),
      checkOut: daysFromToday(32),
      nights: 2,
      status: 'pending',
    });
    const confirmedFutureRes = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(35),
      checkOut: daysFromToday(37),
      nights: 2,
      status: 'confirmed',
    });
    const cancelledRes = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(40),
      checkOut: daysFromToday(42),
      nights: 2,
      status: 'cancelled',
    });

    try {
      await app.adminLogin.loginAsAdmin();

      const confirmWithoutPayment = await app.page.request.patch(
        `/api/reservations/${pendingRes.id}`,
        { data: { status: 'confirmed' } },
      );
      expect(confirmWithoutPayment.status()).toBe(422);

      const completeFuture = await app.page.request.patch(
        `/api/reservations/${confirmedFutureRes.id}`,
        { data: { status: 'completed' } },
      );
      expect(completeFuture.status()).toBe(422);

      const reopenCancelled = await app.page.request.patch(
        `/api/reservations/${cancelledRes.id}`,
        { data: { status: 'confirmed' } },
      );
      expect(reopenCancelled.status()).toBe(422);
    } finally {
      await app.db.deleteReservation(pendingRes.id);
      await app.db.deleteReservation(confirmedFutureRes.id);
      await app.db.deleteReservation(cancelledRes.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Controlar exclusão de reservas por status e perfil', async ({ app }) => {
    const room = await app.db.createRoom({ isActive: true });
    const customer = await app.db.createCustomer();
    const pendingRes = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(45),
      checkOut: daysFromToday(47),
      nights: 2,
      status: 'pending',
    });
    const confirmedRes = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(50),
      checkOut: daysFromToday(52),
      nights: 2,
      status: 'confirmed',
    });

    try {
      await app.adminLogin.loginAsReceptionist();
      const receptionistDelete = await app.page.request.delete(`/api/reservations/${pendingRes.id}`);
      expect(receptionistDelete.status()).toBe(403);

      await app.adminDashboard.logout();
      await app.adminLogin.loginAsAdmin();

      const deleteConfirmed = await app.page.request.delete(`/api/reservations/${confirmedRes.id}`);
      expect(deleteConfirmed.status()).toBe(409);

      const deletePending = await app.page.request.delete(`/api/reservations/${pendingRes.id}`);
      expect(deletePending.status()).toBe(204);
    } finally {
      await app.db.deleteReservation(pendingRes.id);
      await app.db.deleteReservation(confirmedRes.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Permitir edição de dados da hospedagem apenas em reservas pendentes', async ({ app }) => {
    const room = await app.db.createRoom({ capacity: 2, isActive: true });
    const customer = await app.db.createCustomer();
    const pendingRes = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(55),
      checkOut: daysFromToday(57),
      nights: 2,
      status: 'pending',
    });
    const confirmedRes = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(60),
      checkOut: daysFromToday(62),
      nights: 2,
      status: 'confirmed',
    });

    try {
      await app.adminLogin.loginAsAdmin();

      const editPending = await app.page.request.put(`/api/reservations/${pendingRes.id}`, {
        data: {
          roomId: room.id,
          checkIn: daysFromToday(56),
          checkOut: daysFromToday(58),
          guests: 2,
        },
      });
      expect(editPending.status()).toBe(200);

      const editConfirmed = await app.page.request.put(`/api/reservations/${confirmedRes.id}`, {
        data: {
          roomId: room.id,
          checkIn: daysFromToday(61),
          checkOut: daysFromToday(63),
          guests: 2,
        },
      });
      expect(editConfirmed.status()).toBe(422);
    } finally {
      await app.db.deleteReservation(pendingRes.id);
      await app.db.deleteReservation(confirmedRes.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });
});
