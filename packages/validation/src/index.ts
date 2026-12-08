import { z } from 'zod';

const requiredText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `Enter ${label}.`)
    .max(max, `${label} must be ${max} characters or fewer.`);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null));

export const emailSchema = z
  .email('Enter a valid email address.')
  .trim()
  .max(120)
  .transform((value) => value.toLowerCase());

export const phoneSchema = z
  .string()
  .trim()
  .min(8, 'Enter a phone number.')
  .max(20, 'Phone number must be 20 characters or fewer.')
  .refine((value) => /^[0-9+() -]+$/.test(value), {
    error: 'Enter a phone number using digits and spaces.',
  })
  .refine(
    (value) => /^(\+44\d{10}|0\d{10})$/.test(value.replace(/[^\d+]/g, '')),
    {
      error: 'Enter a UK phone number, such as 07123 456789.',
    },
  );

export const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .max(100, 'Password must be 100 characters or fewer.');

export const registrationSchema = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase().replace(/\s+/g, ''))
  .refine((value) => /^[A-Z0-9]{2,16}$/.test(value), {
    error: 'Enter a registration using letters and numbers only.',
  });

export const personSchema = z.object({
  givenName: requiredText('a first name', 80),
  familyName: requiredText('a last name', 80),
  email: emailSchema,
  phone: phoneSchema,
});

export const vehicleInputSchema = z.object({
  registrationNumber: registrationSchema,
  make: optionalText(40),
  model: optionalText(40),
  colour: optionalText(40),
  year: z
    .number()
    .int()
    .min(1900, 'Enter a year from 1900 onwards.')
    .max(2100)
    .nullable()
    .optional()
    .transform((value) => value ?? null),
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter a password.').max(100),
});

export const registerSchema = personSchema.extend({
  password: passwordSchema,
});

export const onlineBookingSchema = z.object({
  workshopServiceIds: z.array(z.uuid()).min(1, 'Choose at least one service.'),
  startsAt: z.string().refine((value) => !Number.isNaN(Date.parse(value)), {
    error: 'Choose an appointment time.',
  }),
  customer: personSchema,
  vehicle: vehicleInputSchema,
  password: passwordSchema.optional(),
});

export const manualBookingSchema = z.object({
  customerId: z.uuid().nullable(),
  customer: personSchema.nullable(),
  vehicleId: z.uuid().nullable(),
  vehicle: vehicleInputSchema.nullable(),
  workshopServiceIds: z.array(z.uuid()).min(1, 'Choose at least one service.'),
  startsAt: z.string().refine((value) => !Number.isNaN(Date.parse(value)), {
    error: 'Choose an appointment time.',
  }),
  offlineMethod: z
    .string()
    .trim()
    .min(1, 'Choose how the workshop will be paid.')
    .max(40),
  paymentStatus: z.enum(['pending', 'succeeded']),
  notes: optionalText(500),
});

export const workshopServiceUpdateSchema = z.object({
  workshopServiceId: z.uuid(),
  name: requiredText('a service name', 80),
  description: optionalText(400),
  durationMinutes: z
    .number()
    .int()
    .min(1, 'Duration must be at least 1 minute.')
    .max(1440, 'Duration must be within one day.'),
  grossPricePence: z
    .number()
    .int()
    .positive('Enter a price greater than zero.'),
  vatRateBps: z.number().int().min(0).max(10000),
  isEnabled: z.boolean(),
});

export const createServiceSchema = z.object({
  categoryId: z.uuid(),
  name: requiredText('a service name', 80),
  description: optionalText(400),
  durationMinutes: z.number().int().min(1).max(1440),
  grossPricePence: z.number().int().positive(),
  vatRateBps: z.number().int().min(0).max(10000),
});

export const hoursUpdateSchema = z.object({
  days: z
    .array(
      z.object({
        isoWeekday: z.number().int().min(1).max(7),
        isClosed: z.boolean(),
        opensAt: z
          .string()
          .regex(/^\d{2}:\d{2}$/)
          .nullable(),
        closesAt: z
          .string()
          .regex(/^\d{2}:\d{2}$/)
          .nullable(),
      }),
    )
    .length(7),
});

export const capacityUpdateSchema = z.object({
  concurrentVehicleCapacity: z.number().int().min(1).max(20),
  appointmentIntervalMinutes: z.number().int().min(5).max(240),
  reservationHoldMinutes: z.number().int().min(5).max(1440),
});

export const closureSchema = z.object({
  startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a start date.'),
  endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose an end date.'),
  reason: optionalText(120),
});

export const workshopProfileSchema = z.object({
  name: requiredText('a workshop name', 80),
  addressLine1: requiredText('an address', 120),
  addressLine2: optionalText(120),
  city: requiredText('a city', 80),
  postcode: requiredText('a postcode', 12),
  phone: phoneSchema,
  email: emailSchema,
});

export const referenceLookupSchema = z.object({
  reference: z
    .string()
    .trim()
    .min(4, 'Enter a booking reference.')
    .max(20)
    .transform((value) => value.toUpperCase()),
  email: emailSchema,
});

export function formatIssues(error: z.ZodError): string {
  return error.issues.map((issue) => issue.message).join(' ');
}
