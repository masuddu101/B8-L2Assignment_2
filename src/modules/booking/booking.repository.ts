import { PoolClient } from "pg";
import { pool } from "../../config/db";

export interface BookingRow {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: "confirmed" | "cancelled";
  created_at: Date;
  updated_at: Date;
}

export interface BookingWithEvent {
  id: number;
  event: { id: number; title: string; date: Date; location: string };
  tickets_booked: number;
  total_price: string;
  status: "confirmed" | "cancelled";
  created_at: Date;
}

const BOOKING_COLUMNS = `id, event_id, attendee_id, tickets_booked, total_price,
  status, created_at, updated_at`;

export const bookingRepository = {
  async create(
    client: PoolClient,
    eventId: number,
    attendeeId: number,
    ticketsBooked: number,
    unitPrice: string,
  ): Promise<BookingRow> {
    // total_price is computed by PostgreSQL in NUMERIC arithmetic (no float rounding).
    const { rows } = await client.query<BookingRow>(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3::int, ($3::int * $4::numeric), 'confirmed')
       RETURNING ${BOOKING_COLUMNS}`,
      [eventId, attendeeId, ticketsBooked, unitPrice],
    );
    return rows[0];
  },

  async findByIdForUpdate(client: PoolClient, id: number): Promise<BookingRow | null> {
    const { rows } = await client.query<BookingRow>(
      `SELECT ${BOOKING_COLUMNS} FROM bookings WHERE id = $1 FOR UPDATE`,
      [id],
    );
    return rows[0] ?? null;
  },

  async findByAttendee(attendeeId: number): Promise<BookingWithEvent[]> {
    const { rows } = await pool.query<{
      id: number;
      tickets_booked: number;
      total_price: string;
      status: "confirmed" | "cancelled";
      created_at: Date;
      event_id: number;
      event_title: string;
      event_date: Date;
      event_location: string;
    }>(
      `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
              e.id AS event_id, e.title AS event_title,
              e.date AS event_date, e.location AS event_location
       FROM bookings b
       JOIN events e ON e.id = b.event_id
       WHERE b.attendee_id = $1
       ORDER BY b.created_at DESC, b.id DESC`,
      [attendeeId],
    );

    return rows.map((r) => ({
      id: r.id,
      event: {
        id: r.event_id,
        title: r.event_title,
        date: r.event_date,
        location: r.event_location,
      },
      tickets_booked: r.tickets_booked,
      total_price: r.total_price,
      status: r.status,
      created_at: r.created_at,
    }));
  },

  async markCancelled(client: PoolClient, id: number): Promise<BookingRow> {
    const { rows } = await client.query<BookingRow>(
      `UPDATE bookings SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING ${BOOKING_COLUMNS}`,
      [id],
    );
    return rows[0];
  },
};
