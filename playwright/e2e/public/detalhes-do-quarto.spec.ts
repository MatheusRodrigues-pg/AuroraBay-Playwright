import { test, expect } from '../../support';
import { daysFromToday, uniqueId } from '../../support/helpers';

test.describe('Consulta de detalhes e disponibilidade do quarto', () => {
  test('Calcular valor total e confirmar disponibilidade em período livre', async ({ app }) => {
    const room = await app.db.createRoom({ pricePerNight: 500, capacity: 2, isActive: true });

    try {
      await app.roomDetails.goto(room.slug);
      await app.roomDetails.checkAvailability(daysFromToday(20), daysFromToday(23), 2);

      await expect(app.roomDetails.availabilityStatus).toContainText('disponível');
      await expect(app.roomDetails.totalAmount).toContainText('1.500,00');
      await expect(app.roomDetails.reserveButton).toBeEnabled();
    } finally {
      await app.db.deleteRoom(room.id);
    }
  });

  test('Permitir reserva quando o check-in coincide com o check-out de outra reserva confirmada', async ({
    app,
  }) => {
    const room = await app.db.createRoom({ capacity: 2, isActive: true });
    const customer = await app.db.createCustomer();
    const reservation = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(25),
      checkOut: daysFromToday(28),
      nights: 3,
      status: 'confirmed',
    });

    try {
      await app.roomDetails.goto(room.slug);
      await app.roomDetails.checkAvailability(daysFromToday(28), daysFromToday(30), 2);

      await expect(app.roomDetails.availabilityStatus).toContainText('disponível');
      await expect(app.roomDetails.reserveButton).toBeEnabled();
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Manter quarto disponível quando existir apenas reserva pendente no mesmo período', async ({
    app,
  }) => {
    const room = await app.db.createRoom({ capacity: 2, isActive: true });
    const customer = await app.db.createCustomer();
    const reservation = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(31),
      checkOut: daysFromToday(34),
      nights: 3,
      status: 'pending',
    });

    try {
      await app.roomDetails.goto(room.slug);
      await app.roomDetails.checkAvailability(daysFromToday(31), daysFromToday(34), 2);

      await expect(app.roomDetails.availabilityStatus).toContainText('disponível');
      await expect(app.roomDetails.reserveButton).toBeEnabled();
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Aceitar quantidade de hóspedes no limite da capacidade anunciada da Suíte Romântica com Hidromassagem', async ({
    app,
  }) => {
    await app.roomDetails.goto('suite-romantica-hidro');
    await app.roomDetails.checkAvailability(daysFromToday(60), daysFromToday(62), 2);

    await expect(app.roomDetails.availabilityStatus).toContainText('disponível');
    await expect(app.roomDetails.reserveButton).toBeEnabled();
  });

  test('Impedir reserva quando o período se sobrepõe a uma reserva confirmada', async ({ app }) => {
    const room = await app.db.createRoom({ capacity: 2, isActive: true });
    const customer = await app.db.createCustomer();
    const reservation = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(35),
      checkOut: daysFromToday(38),
      nights: 3,
      status: 'confirmed',
    });

    try {
      await app.roomDetails.goto(room.slug);
      await app.roomDetails.checkAvailability(daysFromToday(37), daysFromToday(40), 2);

      await expect(app.roomDetails.availabilityStatus).toContainText(/indisponível/i);
      await expect(app.roomDetails.reserveButton).toBeDisabled();
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Impedir reserva quando a quantidade de hóspedes ultrapassa a capacidade do quarto', async ({
    app,
  }) => {
    const room = await app.db.createRoom({ capacity: 2, isActive: true });

    try {
      await app.roomDetails.goto(room.slug);
      await app.roomDetails.checkAvailability(daysFromToday(41), daysFromToday(43), 3);

      await expect(app.roomDetails.availabilityStatus).toContainText(/capacidade/i);
      await expect(app.roomDetails.reserveButton).toBeDisabled();
    } finally {
      await app.db.deleteRoom(room.id);
    }
  });

  test('Impedir reserva ao acessar detalhes de um quarto inativo', async ({ app }) => {
    const room = await app.db.createRoom({ capacity: 2, isActive: false });

    try {
      await app.roomDetails.goto(room.slug);

      await expect(app.page.getByText(/quarto inativo/i).first()).toBeVisible();
      await expect(app.roomDetails.reserveButton).toBeDisabled();
    } finally {
      await app.db.deleteRoom(room.id);
    }
  });

  test('Informar quando o quarto consultado não existir', async ({ app }) => {
    await app.roomDetails.goto(`quarto-inexistente-${uniqueId()}`);

    await expect(app.page.getByText(/404|não encontrad/i).first()).toBeVisible();
  });
});
