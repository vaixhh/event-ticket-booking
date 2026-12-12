import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z.number().int('Ticket count must be a whole number').min(1, 'At least 1 ticket is required'),
});
