import { test, expect } from '../../support';
import { daysFromToday, uniqueId } from '../../support/helpers';

test.describe('Criação de reserva de hospedagem', () => {
  test('Criar reserva válida com cálculo automático e status inicial pendente', async ({ app }) => {
    const room = await app.db.createRoom({ pricePerNight: 500, capacity: 2, isActive: true });
    const email = `qa.booking.${uniqueId()}@example.com`;
    let createdCode = '';

    try {
      await app.booking.goto(room.id, daysFromToday(15), daysFromToday(17), 2);
      await expect(app.booking.summaryTotal).toContainText('1.000,00');

      await app.booking.submitBooking({
        name: 'Maria Clara QA',
        email,
        phone: '11999998888',
        document: '52998224725',
      });

      await expect(app.page).toHaveURL(/\/payment\/AUR-[A-Z0-9]{6}/);
      createdCode = app.page.url().split('/payment/')[1];

      const reservation = await app.db.findReservationByCode(createdCode);
      expect(reservation?.status).toBe('pending');
      expect(Number(reservation?.total_amount)).toBe(1000);

      const history = await app.db.findHistoryByReservationId(reservation!.id);
      expect(history.length).toBeGreaterThanOrEqual(1);
    } finally {
      if (createdCode) await app.db.deleteReservationByCode(createdCode);
      await app.db.deleteCustomerByEmail(email);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Vincular nova reserva ao cliente existente pelo mesmo e-mail', async ({ app }) => {
    const room = await app.db.createRoom({ pricePerNight: 500, capacity: 2, isActive: true });
    const customer = await app.db.createCustomer({ name: 'Cliente Antigo QA' });
    let createdCode = '';

    try {
      await app.booking.goto(room.id, daysFromToday(18), daysFromToday(20), 2);
      await app.booking.submitBooking({
        name: 'Cliente Atualizado QA',
        email: customer.email,
        phone: '11988887777',
        document: '52998224725',
      });

      await expect(app.page).toHaveURL(/\/payment\/AUR-[A-Z0-9]{6}/);
      createdCode = app.page.url().split('/payment/')[1];

      const reservation = await app.db.findReservationByCode(createdCode);
      const updatedCustomer = await app.db.findCustomerByEmail(customer.email);
      expect(reservation?.customer_id).toBe(customer.id);
      expect(updatedCustomer?.name).toBe('Cliente Atualizado QA');
    } finally {
      if (createdCode) await app.db.deleteReservationByCode(createdCode);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Validar fronteiras de datas — hoje até amanhã (1 noite) cria reserva', async ({ app }) => {
    const room = await app.db.createRoom({ pricePerNight: 400, capacity: 2, isActive: true });
    const email = `qa.boundary1.${uniqueId()}@example.com`;
    let createdCode = '';

    try {
      await app.booking.goto(room.id, daysFromToday(0), daysFromToday(1), 2);
      await app.booking.submitBooking({
        name: 'Hóspede Hoje QA',
        email,
        phone: '11999998888',
        document: '52998224725',
      });

      await expect(app.page).toHaveURL(/\/payment\/AUR-[A-Z0-9]{6}/);
      createdCode = app.page.url().split('/payment/')[1];
    } finally {
      if (createdCode) await app.db.deleteReservationByCode(createdCode);
      await app.db.deleteCustomerByEmail(email);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Validar fronteiras de datas — 30 noites cria reserva e 31 noites é rejeitada', async ({
    app,
  }) => {
    const room = await app.db.createRoom({ pricePerNight: 400, capacity: 2, isActive: true });
    const email = `qa.boundary30.${uniqueId()}@example.com`;
    let createdCode = '';

    try {
      await app.booking.goto(room.id, daysFromToday(10), daysFromToday(41), 2);
      await app.booking.submitBooking({
        name: 'Hóspede Estadia QA',
        email,
        phone: '11999998888',
        document: '52998224725',
      });

      await expect(app.booking.errorAlert).toBeVisible();
      await expect(app.page).toHaveURL(/\/booking/);

      await app.booking.checkOutInput.fill(daysFromToday(40));
      await app.booking.submitButton.click();

      await expect(app.page).toHaveURL(/\/payment\/AUR-[A-Z0-9]{6}/);
      createdCode = app.page.url().split('/payment/')[1];
    } finally {
      if (createdCode) await app.db.deleteReservationByCode(createdCode);
      await app.db.deleteCustomerByEmail(email);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Validar fronteiras de datas — antecedência de 365 dias aceita e 366 dias rejeitada', async ({
    app,
  }) => {
    const room = await app.db.createRoom({ pricePerNight: 400, capacity: 2, isActive: true });
    const email = `qa.boundary365.${uniqueId()}@example.com`;
    let createdCode = '';

    try {
      await app.booking.goto(room.id, daysFromToday(366), daysFromToday(367), 2);
      await app.booking.submitBooking({
        name: 'Hóspede Antecedência QA',
        email,
        phone: '11999998888',
        document: '52998224725',
      });

      await expect(app.booking.errorAlert).toBeVisible();
      await expect(app.page).toHaveURL(/\/booking/);

      await app.booking.checkInInput.fill(daysFromToday(365));
      await app.booking.checkOutInput.fill(daysFromToday(366));
      await app.booking.submitButton.click();

      await expect(app.page).toHaveURL(/\/payment\/AUR-[A-Z0-9]{6}/);
      createdCode = app.page.url().split('/payment/')[1];
    } finally {
      if (createdCode) await app.db.deleteReservationByCode(createdCode);
      await app.db.deleteCustomerByEmail(email);
      await app.db.deleteRoom(room.id);
    }
  });

  test('Validar dados obrigatórios do responsável — CPF ausente e CPF inválido', async ({ app }) => {
    const room = await app.db.createRoom({ pricePerNight: 400, capacity: 2, isActive: true });

    try {
      await app.booking.goto(room.id, daysFromToday(22), daysFromToday(24), 2);

      await app.booking.submitBooking({
        name: 'Hóspede Sem CPF',
        email: `qa.nocpf.${uniqueId()}@example.com`,
        phone: '11999998888',
        document: '',
      });
      await expect(app.page.getByText('CPF é obrigatório')).toBeVisible();
      await expect(app.page).toHaveURL(/\/booking/);

      await app.booking.documentInput.fill('11111111111');
      await app.booking.submitButton.click();
      await expect(app.page.getByText('CPF inválido')).toBeVisible();
      await expect(app.page).toHaveURL(/\/booking/);
    } finally {
      await app.db.deleteRoom(room.id);
    }
  });

  test('Impedir criação de reserva em período já confirmado para o quarto', async ({ app }) => {
    const room = await app.db.createRoom({ pricePerNight: 500, capacity: 2, isActive: true });
    const customer = await app.db.createCustomer();
    const reservation = await app.db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(25),
      checkOut: daysFromToday(27),
      nights: 2,
      status: 'confirmed',
    });

    try {
      await app.booking.goto(room.id, daysFromToday(25), daysFromToday(27), 2);
      await app.booking.submitBooking({
        name: 'Hóspede Conflito QA',
        email: `qa.conflict.${uniqueId()}@example.com`,
        phone: '11999998888',
        document: '52998224725',
      });

      await expect(app.booking.errorAlert).toBeVisible();
      await expect(app.booking.errorAlert).toContainText(/já possui reserva confirmada|indisponível/i);
      await expect(app.page).toHaveURL(/\/booking/);
    } finally {
      await app.db.deleteReservation(reservation.id);
      await app.db.deleteCustomer(customer.id);
      await app.db.deleteRoom(room.id);
    }
  });
});
