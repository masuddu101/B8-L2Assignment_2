import { PoolClient } from "pg";
import { Queryable, pool } from "../../config/db";
import { CreateEventInput, UpdateEventInput } from "./event.schema";

export interface EventRow {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string; // NUMERIC is returned as string by pg, e.g. "1500.00"
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface EventWithOrganizer extends EventRow {
  organizer: { id: number; name: string; email: string };
}

const EVENT_COLUMNS = `id, title, description, category, date, location,
  total_seats, available_seats, price, organizer_id, created_at, updated_at`;

// Fixed whitelist of updatable columns: only these names are ever placed in SQL text.
const UPDATABLE_COLUMNS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price",
] as const;

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export const eventRepository = {
  async create(input: CreateEventInput, organizerId: number): Promise<EventRow> {
    const { rows } = await pool.query<EventRow>(
      `INSERT INTO events
         (title, description, category, date, location,
          total_seats, available_seats, price, organizer_id)
       VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
       RETURNING ${EVENT_COLUMNS}`,
      [
        input.title,
        input.description,
        input.category,
        input.date,
        input.location,
        input.total_seats,
        input.price,
        organizerId,
      ],
    );
    return rows[0];
  },

  async findAll(search?: string): Promise<EventRow[]> {
    if (search) {
      const { rows } = await pool.query<EventRow>(
        `SELECT ${EVENT_COLUMNS} FROM events
         WHERE title ILIKE $1 OR description ILIKE $1
         ORDER BY created_at DESC, id DESC`,
        [`%${escapeLike(search)}%`],
      );
      return rows;
    }
    const { rows } = await pool.query<EventRow>(
      `SELECT ${EVENT_COLUMNS} FROM events ORDER BY created_at DESC, id DESC`,
    );
    return rows;
  },

  async findByIdWithOrganizer(id: number): Promise<EventWithOrganizer | null> {
    const { rows } = await pool.query<
      EventRow & { org_id: number; org_name: string; org_email: string }
    >(
      `SELECT e.id, e.title, e.description, e.category, e.date, e.location,
              e.total_seats, e.available_seats, e.price, e.organizer_id,
              e.created_at, e.updated_at,
              u.id AS org_id, u.name AS org_name, u.email AS org_email
       FROM events e
       JOIN users u ON u.id = e.organizer_id
       WHERE e.id = $1`,
      [id],
    );
    const row = rows[0];
    if (!row) return null;
    const { org_id, org_name, org_email, ...event } = row;
    return {
      ...event,
      organizer: { id: org_id, name: org_name, email: org_email },
    };
  },

  /** Locks the event row for the duration of the surrounding transaction. */
  async findByIdForUpdate(client: PoolClient, id: number): Promise<EventRow | null> {
    const { rows } = await client.query<EventRow>(
      `SELECT ${EVENT_COLUMNS} FROM events WHERE id = $1 FOR UPDATE`,
      [id],
    );
    return rows[0] ?? null;
  },

  async countConfirmedTickets(db: Queryable, eventId: number): Promise<number> {
    const { rows } = await db.query<{ sold: number }>(
      `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
       FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId],
    );
    return rows[0].sold;
  },

  async countConfirmedBookings(db: Queryable, eventId: number): Promise<number> {
    const { rows } = await db.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total
       FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId],
    );
    return rows[0].total;
  },

  async update(
    client: PoolClient,
    id: number,
    input: UpdateEventInput,
    availableSeats?: number,
  ): Promise<EventRow> {
    const sets: string[] = [];
    const values: unknown[] = [];

    for (const column of UPDATABLE_COLUMNS) {
      const value = input[column];
      if (value !== undefined) {
        values.push(value);
        sets.push(`${column} = $${values.length}`);
      }
    }
    if (availableSeats !== undefined) {
      values.push(availableSeats);
      sets.push(`available_seats = $${values.length}`);
    }
    sets.push("updated_at = NOW()");

    values.push(id);
    const { rows } = await client.query<EventRow>(
      `UPDATE events SET ${sets.join(", ")}
       WHERE id = $${values.length}
       RETURNING ${EVENT_COLUMNS}`,
      values,
    );
    return rows[0];
  },

  /** delta < 0 reserves seats, delta > 0 releases them. */
  async adjustAvailableSeats(
    client: PoolClient,
    id: number,
    delta: number,
  ): Promise<void> {
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1, updated_at = NOW()
       WHERE id = $2`,
      [delta, id],
    );
  },

  async delete(client: PoolClient, id: number): Promise<void> {
    await client.query(`DELETE FROM events WHERE id = $1`, [id]);
  },
};
