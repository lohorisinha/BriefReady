import { z } from 'zod'

export const ItemSchema = z.object({
  decision_id: z.string().min(1).max(60),
  status: z.enum(['confirmed', 'unclear']),
  value: z.string().max(200),
  quote: z.string().min(1).max(300),
})

export const ExtractionSchema = z.object({
  items: z.array(ItemSchema).max(40),
})