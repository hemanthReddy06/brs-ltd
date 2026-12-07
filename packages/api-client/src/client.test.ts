import { describe, expect, it } from 'vitest';
import { createDemoClient } from './client.ts';
import { createMemorySession } from './persistence/session.ts';
import { createMemoryStore } from './persistence/store.ts';

const summerMorning = new Date('2026-07-06T07:00:00.000Z');

function clientAt(start: Date) {
  let current = start;
  const demo = createDemoClient({
    store: createMemoryStore(() => current),
    session: createMemorySession(),
    now: () => current,
    latencyMs: 0,
  });
  return {
    demo,
    advance(minutes: number) {
      current = new Date(current.getTime() + minutes * 60_000);
    },
  };
}

async function serviceId(
  demo: ReturnType<typeof createDemoClient>,
  slug: string,
): Promise<string> {
  const categories = await demo.catalogue.listPublic();
  for (const category of categories) {
    const service = category.services.find((item) => item.slug === slug);
    if (service) return service.workshopServiceId;
  }
  throw new Error(`Missing ${slug}`);
}

describe('demo booking workflows', () => {
  it('confirms a guest booking only after the simulated provider event', async () => {
    const { demo } = clientAt(summerMorning);
    const interim = await serviceId(demo, 'interim-service');
    const dates = await demo.availability.listDates([interim]);
    const open = dates.find((date) => date.state === 'open');
    expect(open).toBeTruthy();
    const slots = await demo.availability.listSlots(open?.date ?? '', [
      interim,
    ]);
    const slot = slots[0];
    expect(slot).toBeTruthy();
    const booking = await demo.bookings.createOnline({
      workshopServiceIds: [interim],
      startsAt: slot?.startsAt,
      customer: {
        givenName: 'Helen',
        familyName: 'Guest',
        email: 'helen.guest@example.com',
        phone: '07700 900111',
      },
      vehicle: {
        registrationNumber: 'ab12 cde',
        make: 'Ford',
        model: 'Fiesta',
      },
    });
    expect(booking.status).toBe('pending_payment');
    expect(booking.registrationNumber).toBe('AB12CDE');
    expect(booking.payments[0]?.provider).toBe('demo');
    expect(booking.payments[0]?.status).toBe('pending');

    const declined = await demo.payments.completeDemoCheckout(
      booking.id,
      'failed',
      'event-decline',
    );
    expect(declined.status).toBe('pending_payment');
    expect(declined.payments[0]?.status).toBe('failed');

    const confirmed = await demo.payments.completeDemoCheckout(
      booking.id,
      'succeeded',
      'event-success',
    );
    expect(confirmed.status).toBe('confirmed');
    expect(confirmed.payments[0]?.status).toBe('succeeded');

    const duplicate = await demo.payments.completeDemoCheckout(
      booking.id,
      'succeeded',
      'event-success',
    );
    expect(duplicate.status).toBe('confirmed');
    expect(
      duplicate.payments.filter((payment) => payment.status === 'succeeded'),
    ).toHaveLength(1);
  });

  it('keeps the booked price after the catalogue changes', async () => {
    const { demo } = clientAt(summerMorning);
    const interim = await serviceId(demo, 'interim-service');
    const slots = await demo.availability.listSlots(
      (await demo.availability.listDates([interim])).find(
        (date) => date.state === 'open',
      )?.date ?? '',
      [interim],
    );
    const booking = await demo.bookings.createOnline({
      workshopServiceIds: [interim],
      startsAt: slots[0]?.startsAt,
      customer: {
        givenName: 'Nina',
        familyName: 'Price',
        email: 'nina.price@example.com',
        phone: '07700 900222',
      },
      vehicle: { registrationNumber: 'NK22PRC' },
    });
    const original = booking.totalGrossPence;
    await demo.auth.signIn({
      email: 'admin@brsconnect.example',
      password: 'Workshop-demo-1',
    });
    await demo.catalogue.updateService({
      workshopServiceId: interim,
      name: 'Interim service',
      description: 'Oil, oil filter and a multi-point inspection.',
      durationMinutes: 60,
      grossPricePence: 19900,
      vatRateBps: 2000,
      isEnabled: true,
    });
    const stored = await demo.bookings.getById(booking.id);
    expect(stored.totalGrossPence).toBe(original);
    expect(stored.items[0]?.grossPence).toBe(original);
    const quote = await demo.catalogue.quote([interim]);
    expect(quote.totalGrossPence).toBe(19900);
  });

  it('lets an administrator book manually and record an offline payment without a provider', async () => {
    const { demo } = clientAt(summerMorning);
    await demo.auth.signIn({
      email: 'admin@brsconnect.example',
      password: 'Workshop-demo-1',
    });
    const mot = await serviceId(demo, 'mot-test');
    const date = (await demo.availability.listDates([mot])).find(
      (item) => item.state === 'open',
    );
    const slots = await demo.availability.listSlots(date?.date ?? '', [mot]);
    const booking = await demo.bookings.createManual({
      customerId: null,
      customer: {
        givenName: 'Owen',
        familyName: 'Walkin',
        email: 'owen.walkin@example.com',
        phone: '07700 900333',
      },
      vehicleId: null,
      vehicle: { registrationNumber: 'OW18WLK' },
      workshopServiceIds: [mot],
      startsAt: slots[0]?.startsAt,
      offlineMethod: 'Cash',
      paymentStatus: 'pending',
      notes: 'Waiting on the key',
    });
    expect(booking.status).toBe('confirmed');
    expect(booking.payments[0]?.method).toBe('offline');
    expect(booking.payments[0]?.provider).toBeNull();
    const paid = await demo.payments.recordOffline(booking.id, 'Cash');
    expect(paid.status).toBe('confirmed');
    expect(paid.payments[0]?.status).toBe('succeeded');
    const again = await demo.availability.listSlots(date?.date ?? '', [mot]);
    expect(again.some((slot) => slot.startsAt === slots[0]?.startsAt)).toBe(
      false,
    );
  });

  it('frees an unpaid hold and refuses payment when the slot has been taken', async () => {
    const { demo, advance } = clientAt(summerMorning);
    await demo.auth.signIn({
      email: 'admin@brsconnect.example',
      password: 'Workshop-demo-1',
    });
    await demo.settings.updateCapacity({
      concurrentVehicleCapacity: 1,
      appointmentIntervalMinutes: 30,
      reservationHoldMinutes: 5,
    });
    await demo.auth.signOut();
    const interim = await serviceId(demo, 'interim-service');
    const date = (await demo.availability.listDates([interim])).find(
      (item) => item.state === 'open',
    );
    const slots = await demo.availability.listSlots(date?.date ?? '', [
      interim,
    ]);
    const startsAt = slots.at(-1)?.startsAt;
    const held = await demo.bookings.createOnline({
      workshopServiceIds: [interim],
      startsAt,
      customer: {
        givenName: 'Late',
        familyName: 'Payer',
        email: 'late.payer@example.com',
        phone: '07700 900444',
      },
      vehicle: { registrationNumber: 'LT22PAY' },
    });
    advance(6);
    await demo.auth.signIn({
      email: 'admin@brsconnect.example',
      password: 'Workshop-demo-1',
    });
    const taken = await demo.bookings.createManual({
      customerId: null,
      customer: {
        givenName: 'Second',
        familyName: 'Car',
        email: 'second.car@example.com',
        phone: '07700 900555',
      },
      vehicleId: null,
      vehicle: { registrationNumber: 'SC22CAR' },
      workshopServiceIds: [interim],
      startsAt,
      offlineMethod: 'Bank transfer',
      paymentStatus: 'succeeded',
    });
    expect(taken.status).toBe('confirmed');
    const paidLate = await demo.payments.applyProviderEvent({
      bookingId: held.id,
      eventId: 'late-success',
      eventType: 'payment_succeeded',
      amountPence: held.totalGrossPence,
      currency: 'GBP',
    });
    expect(paidLate.status).toBe('expired');
    expect(paidLate.payments[0]?.status).toBe('succeeded');
    expect(
      paidLate.exceptions.some(
        (item) => item.reason === 'slot_unavailable_after_payment',
      ),
    ).toBe(true);
  });

  it('rejects a provider amount that does not match the booking', async () => {
    const { demo } = clientAt(summerMorning);
    const mot = await serviceId(demo, 'mot-test');
    const date = (await demo.availability.listDates([mot])).find(
      (item) => item.state === 'open',
    );
    const slots = await demo.availability.listSlots(date?.date ?? '', [mot]);
    const booking = await demo.bookings.createOnline({
      workshopServiceIds: [mot],
      startsAt: slots[0]?.startsAt,
      customer: {
        givenName: 'Wrong',
        familyName: 'Amount',
        email: 'wrong.amount@example.com',
        phone: '07700 900666',
      },
      vehicle: { registrationNumber: 'WA22AMT' },
    });
    const result = await demo.payments.applyProviderEvent({
      bookingId: booking.id,
      eventId: 'bad-amount',
      eventType: 'payment_succeeded',
      amountPence: 1,
      currency: 'GBP',
    });
    expect(result.status).toBe('pending_payment');
    expect(
      result.exceptions.some((item) => item.reason === 'amount_mismatch'),
    ).toBe(true);
  });
});
