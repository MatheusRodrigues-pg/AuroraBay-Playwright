import { test, expect } from '../../support';
import { daysFromToday } from '../../support/helpers';

test.describe('Pagamento simulado de reserva', () => {
  test('Confirmar reserva após pagamento aprovado — cartão de crédito válido em 1x', async ({
    app,
  }) => {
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
      await app.payment.goto(reservation.code);
      await app.payment.payWithCreditCard({
        number: '4111111111111111',
        holderName: 'MARIA QA',
        expiry: '12/29',
        cvv: '123',
        installments: 1,
      });

      await expect(app.page).toHaveURL(new RegExp(`/confirmation/${reservation.code}`));

      const updated = await app.db.findReservationByCode(reservation.code);
      expect(updated?.status).toBe('confirmed');

      const payments = await app.db.findPaymentsByReservationId(reservation.id);
      expect(payments[0]?.status).toBe('approved');
      expect(Number(payments[0]?.amount)).toBe(1000);
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Confirmar reserva após pagamento aprovado — PIX com resultado aprovado', async ({
    app,
  }) => {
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
      await app.payment.goto(reservation.code);
      await app.payment.payWithPix('approved');

      await expect(app.page).toHaveURL(new RegExp(`/confirmation/${reservation.code}`));

      const updated = await app.db.findReservationByCode(reservation.code);
      expect(updated?.status).toBe('confirmed');

      const payments = await app.db.findPaymentsByReservationId(reservation.id);
      expect(payments[0]?.status).toBe('approved');
      expect(Number(payments[0]?.amount)).toBe(1000);
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Calcular corretamente o valor parcelado com acréscimo de 10% — cartão em 2x', async ({
    app,
  }) => {
    const room = await app.db.createRoom({ pricePerNight: 500, capacity: 2 });
    const customer = await app.db.createCustomer();
    const reservation = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(21),
      checkOut: daysFromToday(23),
      nights: 2,
      pricePerNight: 500,
      status: 'pending',
    });

    try {
      await app.payment.goto(reservation.code);
      await app.payment.fillCreditCard({
        number: '4111111111111111',
        holderName: 'MARIA QA',
        expiry: '12/29',
        cvv: '123',
        installments: 2,
      });

      await expect(app.payment.totalAmount).toContainText('1.100,00');
      await app.payment.submitButton.click();
      await expect(app.page).toHaveURL(new RegExp(`/confirmation/${reservation.code}`));

      const payments = await app.db.findPaymentsByReservationId(reservation.id);
      expect(Number(payments[0]?.amount)).toBe(1100);
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Calcular corretamente o valor parcelado com acréscimo de 10% — cartão em 11x', async ({
    app,
  }) => {
    const room = await app.db.createRoom({ pricePerNight: 500, capacity: 2 });
    const customer = await app.db.createCustomer();
    const reservation = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(24),
      checkOut: daysFromToday(26),
      nights: 2,
      pricePerNight: 500,
      status: 'pending',
    });

    try {
      await app.payment.goto(reservation.code);
      await app.payment.fillCreditCard({
        number: '4111111111111111',
        holderName: 'MARIA QA',
        expiry: '12/29',
        cvv: '123',
        installments: 11,
      });

      await expect(app.payment.totalAmount).toContainText('1.100,00');
      await app.payment.submitButton.click();
      await expect(app.page).toHaveURL(new RegExp(`/confirmation/${reservation.code}`));

      const payments = await app.db.findPaymentsByReservationId(reservation.id);
      expect(Number(payments[0]?.amount)).toBe(1100);
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Manter reserva pendente após recusa de pagamento e permitir nova tentativa aprovada', async ({
    app,
  }) => {
    const room = await app.db.createRoom({ pricePerNight: 500, capacity: 2 });
    const customer = await app.db.createCustomer();
    const reservation = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(27),
      checkOut: daysFromToday(29),
      nights: 2,
      pricePerNight: 500,
      status: 'pending',
    });

    try {
      await app.payment.goto(reservation.code);
      await app.payment.payWithCreditCard({
        number: '4000000000000002',
        holderName: 'MARIA QA',
        expiry: '12/29',
        cvv: '123',
        installments: 1,
      });

      await expect(app.payment.declinedAlert).toBeVisible();
      const afterDecline = await app.db.findReservationByCode(reservation.code);
      expect(afterDecline?.status).toBe('pending');

      await app.payment.payWithCreditCard({
        number: '4111111111111111',
        holderName: 'MARIA QA',
        expiry: '12/29',
        cvv: '123',
        installments: 1,
      });

      await expect(app.page).toHaveURL(new RegExp(`/confirmation/${reservation.code}`));
      const afterApprove = await app.db.findReservationByCode(reservation.code);
      expect(afterApprove?.status).toBe('confirmed');
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Manter reserva pendente quando o pagamento via PIX ficar pendente', async ({ app }) => {
    const room = await app.db.createRoom({ pricePerNight: 500, capacity: 2 });
    const customer = await app.db.createCustomer();
    const reservation = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(30),
      checkOut: daysFromToday(32),
      nights: 2,
      pricePerNight: 500,
      status: 'pending',
    });

    try {
      await app.payment.goto(reservation.code);
      await app.payment.payWithPix('pending');

      await expect(app.payment.pendingAlert).toBeVisible();
      const updated = await app.db.findReservationByCode(reservation.code);
      expect(updated?.status).toBe('pending');
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Rejeitar pagamento com cartão expirado mantendo reserva pendente', async ({ app }) => {
    const room = await app.db.createRoom({ pricePerNight: 500, capacity: 2 });
    const customer = await app.db.createCustomer();
    const reservation = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(33),
      checkOut: daysFromToday(35),
      nights: 2,
      pricePerNight: 500,
      status: 'pending',
    });

    try {
      await app.payment.goto(reservation.code);
      await app.payment.payWithCreditCard({
        number: '4111111111111111',
        holderName: 'MARIA QA',
        expiry: '01/20',
        cvv: '123',
        installments: 1,
      });

      await expect(app.payment.errorAlert).toBeVisible();
      const updated = await app.db.findReservationByCode(reservation.code);
      expect(updated?.status).toBe('pending');
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Impedir pagamento da segunda reserva pendente em disputa pelo mesmo período', async ({
    app,
  }) => {
    const room = await app.db.createRoom({ pricePerNight: 500, capacity: 2 });
    const customerA = await app.db.createCustomer();
    const customerB = await app.db.createCustomer();
    const reservationA = await app.db.createReservation({
      roomId: room.id,
      customerId: customerA.id,
      checkIn: daysFromToday(36),
      checkOut: daysFromToday(38),
      nights: 2,
      status: 'confirmed',
    });
    const reservationB = await app.db.createReservation({
      roomId: room.id,
      customerId: customerB.id,
      checkIn: daysFromToday(36),
      checkOut: daysFromToday(38),
      nights: 2,
      status: 'pending',
    });

    try {
      await app.payment.goto(reservationB.code);
      await app.payment.payWithPix('approved');

      await expect(app.payment.errorAlert).toBeVisible();
      await expect(app.payment.errorAlert).toContainText(/reservado por outro hóspede|indisponível/i);

      const updatedB = await app.db.findReservationByCode(reservationB.code);
      expect(updatedB?.status).toBe('pending');
    } finally {
      await app.db.deleteReservation(reservationB.id);
      await app.db.deleteReservation(reservationA.id);
      await app.db.deleteCustomer(customerB.id);
      await app.db.deleteCustomer(customerA.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Impedir pagamento de reserva já confirmada', async ({ app }) => {
    const room = await app.db.createRoom({ pricePerNight: 500, capacity: 2 });
    const customer = await app.db.createCustomer();
    const reservation = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(40),
      checkOut: daysFromToday(42),
      nights: 2,
      status: 'confirmed',
    });

    try {
      await app.payment.goto(reservation.code);

      await expect(app.payment.notPayableAlert).toBeVisible();
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });
});
