export const schemaSql = `
CREATE TABLE IF NOT EXISTS users (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(255) NOT NULL CHECK (char_length(btrim(name)) > 0),
  email      VARCHAR(255) NOT NULL UNIQUE,
  password   VARCHAR(255) NOT NULL,
  role       VARCHAR(20)  NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS events (
  id              SERIAL PRIMARY KEY,
  title           VARCHAR(255)  NOT NULL CHECK (char_length(btrim(title)) > 0),
  description     TEXT          NOT NULL CHECK (char_length(btrim(description)) > 0),
  category        VARCHAR(100)  NOT NULL CHECK (char_length(btrim(category)) > 0),
  date            TIMESTAMPTZ   NOT NULL,
  location        VARCHAR(500)  NOT NULL CHECK (char_length(btrim(location)) > 0),
  total_seats     INTEGER       NOT NULL CHECK (total_seats > 0),
  available_seats INTEGER       NOT NULL CHECK (available_seats >= 0),
  price           NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  organizer_id    INTEGER       NOT NULL REFERENCES users(id),
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  CONSTRAINT events_available_lte_total CHECK (available_seats <= total_seats)
);

CREATE TABLE IF NOT EXISTS bookings (
  id             SERIAL PRIMARY KEY,
  event_id       INTEGER       NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  attendee_id    INTEGER       NOT NULL REFERENCES users(id),
  tickets_booked INTEGER       NOT NULL CHECK (tickets_booked > 0),
  total_price    NUMERIC(18,2) NOT NULL CHECK (total_price >= 0),
  status         VARCHAR(20)   NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_organizer_id ON events(organizer_id);
CREATE INDEX IF NOT EXISTS idx_events_created_at   ON events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_event_id    ON bookings(event_id);
CREATE INDEX IF NOT EXISTS idx_bookings_attendee_id ON bookings(attendee_id);
`;
