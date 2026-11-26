CREATE TABLE IF NOT EXISTS hotel (
  id              BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name            VARCHAR(120)  NOT NULL,
  location        VARCHAR(80)   NOT NULL,
  description     VARCHAR(600)  NOT NULL,
  amenities       VARCHAR(300)  NOT NULL,
  price_per_night DECIMAL(10,2) NOT NULL,
  total_rooms     INT           NOT NULL,
  CONSTRAINT chk_hotel_price CHECK (price_per_night > 0),
  CONSTRAINT chk_hotel_rooms CHECK (total_rooms > 0)
);

CREATE TABLE IF NOT EXISTS room_inventory (
  id           BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  hotel_id     BIGINT NOT NULL,
  night        DATE   NOT NULL,
  booked_count INT    NOT NULL DEFAULT 0,
  UNIQUE KEY uq_inventory_hotel_night (hotel_id, night),
  CONSTRAINT fk_inventory_hotel FOREIGN KEY (hotel_id) REFERENCES hotel (id),
  CONSTRAINT chk_inventory_booked CHECK (booked_count >= 0)
);

CREATE TABLE IF NOT EXISTS booking (
  id             BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
  reference      VARCHAR(20)   NOT NULL,
  hotel_id       BIGINT        NOT NULL,
  hotel_name     VARCHAR(120)  NOT NULL,
  hotel_location VARCHAR(80)   NOT NULL,
  guest_name     VARCHAR(100)  NOT NULL,
  email          VARCHAR(160)  NOT NULL,
  check_in       DATE          NOT NULL,
  check_out      DATE          NOT NULL,
  nights         INT           NOT NULL,
  total_amount   DECIMAL(12,2) NOT NULL,
  status         VARCHAR(12)   NOT NULL,
  refund_amount  DECIMAL(12,2) NULL,
  created_at     DATETIME(6)   NOT NULL,
  cancelled_at   DATETIME(6)   NULL,
  UNIQUE KEY uq_booking_reference (reference),
  KEY idx_booking_email (email),
  CONSTRAINT fk_booking_hotel FOREIGN KEY (hotel_id) REFERENCES hotel (id),
  CONSTRAINT chk_booking_dates CHECK (check_out > check_in)
);
