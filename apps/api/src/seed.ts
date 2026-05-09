import { IsNull } from 'typeorm';

import { AppDataSource } from './data-source';
import { Skill } from './entities/skill.entity';

interface LibrarySkillSeed {
  slug: string;
  name: string;
  description: string;
  prompt: string;
}

const LIBRARY: LibrarySkillSeed[] = [
  {
    slug: 'flight-itinerary',
    name: 'Flight Itinerary',
    description: 'Extract flight booking details from airline confirmations.',
    prompt: `Extract flight booking details. Return a JSON object with these fields when present:
- airline (string)
- flight_number (string, e.g. AA1234)
- confirmation_code (string)
- passengers (array of strings, full names)
- departure: { airport_code, airport_name, datetime_iso, terminal, gate }
- arrival:   { airport_code, airport_name, datetime_iso, terminal }
- seat (string)
- cabin_class (string: economy | premium_economy | business | first)
- total_price (number)
- currency (3-letter code)
For round-trips, return an array under "segments" with one object per leg.
Use null for any field not present in the email. Never invent data.`,
  },
  {
    slug: 'hotel-reservation',
    name: 'Hotel Reservation',
    description: 'Extract hotel booking details (check-in/out, room, guests).',
    prompt: `Extract hotel reservation details. Return a JSON object with:
- hotel_name (string)
- address (string, full)
- city, country (string)
- check_in_date (YYYY-MM-DD)
- check_in_time (HH:MM, optional)
- check_out_date (YYYY-MM-DD)
- check_out_time (HH:MM, optional)
- nights (integer)
- room_type (string)
- guests (integer)
- breakfast_included (boolean | null)
- confirmation_code (string)
- total_price (number)
- currency (3-letter code)
- cancellation_policy (string)
Use null for missing fields. Never invent data.`,
  },
  {
    slug: 'invoice',
    name: 'Generic Invoice',
    description: 'Extract invoice header, line items, and totals.',
    prompt: `Extract invoice details from this email. Return a JSON object with:
- vendor (string)
- vendor_address (string)
- invoice_number (string)
- issue_date (YYYY-MM-DD)
- due_date (YYYY-MM-DD)
- currency (3-letter code)
- subtotal (number)
- tax (number)
- total (number)
- line_items: array of { description, quantity, unit_price, amount }
- payment_status (paid | unpaid | overdue | unknown)
- payment_terms (string, e.g. "Net 30")
Use null when a field is not present. Never invent data.`,
  },
  {
    slug: 'receipt',
    name: 'Generic Receipt',
    description: 'Extract receipt details from a transactional email.',
    prompt: `Extract receipt details. Return a JSON object with:
- merchant (string)
- transaction_date (YYYY-MM-DD)
- transaction_time (HH:MM, optional)
- order_number (string)
- payment_method (string)
- last4 (4-digit string, if a card was used)
- subtotal (number)
- tax (number)
- tip (number, if any)
- total (number)
- currency (3-letter code)
- items: array of { name, quantity, price }
Use null for missing fields. Never invent data.`,
  },
  {
    slug: 'order-confirmation',
    name: 'E-commerce Order',
    description: 'Extract order details from e-commerce confirmation emails.',
    prompt: `Extract e-commerce order details. Return a JSON object with:
- store (string)
- order_number (string)
- order_date (ISO datetime)
- shipping_address: { name, line1, line2, city, region, postal_code, country }
- items: array of { sku, name, quantity, unit_price, total, image_url? }
- subtotal (number)
- shipping (number)
- tax (number)
- discount (number)
- total (number)
- currency (3-letter code)
- estimated_delivery_date (YYYY-MM-DD, optional)
- tracking_number (string, optional)
- tracking_url (string, optional)
Use null for missing fields. Never invent data.`,
  },
  {
    slug: 'meeting-invite',
    name: 'Meeting / Calendar Invite',
    description: 'Extract meeting details (start, end, location, agenda).',
    prompt: `Extract meeting details from this email. Return a JSON object with:
- title (string)
- organizer (string, full name and/or email)
- start_iso (ISO datetime with timezone)
- end_iso (ISO datetime with timezone)
- location (string, physical or virtual)
- video_url (string, if a video link is present)
- attendees: array of { name?, email }
- agenda (string)
- description (string)
Use null for missing fields. Never invent data.`,
  },
];

async function seed() {
  await AppDataSource.initialize();

  const skillRepo = AppDataSource.getRepository(Skill);

  for (const item of LIBRARY) {
    const existing = await skillRepo.findOneBy({
      isLibrary: true,
      librarySlug: item.slug,
      userId: IsNull(),
    });
    if (existing) {
      // Refresh prompt/name in case we tweaked them.
      existing.name = item.name;
      existing.description = item.description;
      existing.prompt = item.prompt;
      await skillRepo.save(existing);
    } else {
      await skillRepo.save({
        userId: null,
        name: item.name,
        description: item.description,
        prompt: item.prompt,
        isLibrary: true,
        librarySlug: item.slug,
        version: 1,
      });
    }
  }

  console.log(`Seeded ${LIBRARY.length} library skills`);
  await AppDataSource.destroy();
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
