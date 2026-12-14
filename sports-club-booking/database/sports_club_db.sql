-- ============================================================================
-- Apex Sports Club - Badminton & Tennis Court Booking System
-- MySQL 8.0+ Database Schema & Sample Data Script
-- Database Name: sports_club_db
-- ============================================================================

DROP DATABASE IF EXISTS sports_club_db;
CREATE DATABASE sports_club_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE sports_club_db;

-- ----------------------------------------------------------------------------
-- 1. USERS TABLE (Club Members)
-- ----------------------------------------------------------------------------
CREATE TABLE users (
    user_id       INT AUTO_INCREMENT PRIMARY KEY,
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(120) NOT NULL UNIQUE,
    phone         VARCHAR(25)  NOT NULL,
    username      VARCHAR(50)  NOT NULL UNIQUE,
    password_hash VARCHAR(64)  NOT NULL,
    salt          VARCHAR(64)  NOT NULL,
    status        ENUM('ACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 2. ADMIN TABLE (Club Administrators)
-- ----------------------------------------------------------------------------
CREATE TABLE admin (
    admin_id      INT AUTO_INCREMENT PRIMARY KEY,
    full_name     VARCHAR(100) NOT NULL,
    username      VARCHAR(50)  NOT NULL UNIQUE,
    email         VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(64)  NOT NULL,
    salt          VARCHAR(64)  NOT NULL,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 3. COURTS TABLE (Badminton & Tennis Courts)
-- ----------------------------------------------------------------------------
CREATE TABLE courts (
    court_id            INT AUTO_INCREMENT PRIMARY KEY,
    court_number        VARCHAR(20)  NOT NULL UNIQUE,
    court_name          VARCHAR(100) NOT NULL,
    sport_type          ENUM('BADMINTON', 'TENNIS') NOT NULL,
    court_type          VARCHAR(80)  NOT NULL,
    price_per_hour      DECIMAL(10, 2) NOT NULL,
    availability_status ENUM('AVAILABLE', 'MAINTENANCE', 'UNAVAILABLE') NOT NULL DEFAULT 'AVAILABLE',
    image_path          VARCHAR(255) NOT NULL,
    description         VARCHAR(255) NULL,
    created_at          TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 4. BOOKINGS TABLE (Court Reservations)
-- Uses a generated column + UNIQUE index to guarantee zero double-booking
-- for active bookings (PENDING / APPROVED / CONFIRMED) on the same court,
-- date, and time slot, while allowing re-booking if CANCELLED or REJECTED.
-- ----------------------------------------------------------------------------
CREATE TABLE bookings (
    booking_id      INT AUTO_INCREMENT PRIMARY KEY,
    booking_code    VARCHAR(30)  NOT NULL UNIQUE,
    user_id         INT          NOT NULL,
    court_id        INT          NOT NULL,
    booking_date    DATE         NOT NULL,
    time_slot       VARCHAR(30)  NOT NULL,
    total_price     DECIMAL(10, 2) NOT NULL,
    booking_status  ENUM('PENDING', 'APPROVED', 'CONFIRMED', 'REJECTED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    notes           VARCHAR(255) NULL,
    active_slot_key VARCHAR(120) GENERATED ALWAYS AS (
        CASE
            WHEN booking_status IN ('PENDING', 'APPROVED', 'CONFIRMED')
                THEN CONCAT(court_id, '_', booking_date, '_', time_slot)
            ELSE NULL
        END
    ) STORED,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_bookings_user  FOREIGN KEY (user_id)  REFERENCES users(user_id)   ON DELETE CASCADE,
    CONSTRAINT fk_bookings_court FOREIGN KEY (court_id) REFERENCES courts(court_id) ON DELETE CASCADE,
    CONSTRAINT uq_active_court_slot UNIQUE (active_slot_key)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 5. PAYMENTS TABLE (Transactions & Revenue Tracking)
-- ----------------------------------------------------------------------------
CREATE TABLE payments (
    payment_id      INT AUTO_INCREMENT PRIMARY KEY,
    transaction_ref VARCHAR(40)  NOT NULL UNIQUE,
    booking_id      INT          NOT NULL UNIQUE,
    user_id         INT          NOT NULL,
    amount          DECIMAL(10, 2) NOT NULL,
    payment_method  ENUM('CREDIT_CARD', 'DEBIT_CARD', 'UPI', 'CLUB_WALLET') NOT NULL DEFAULT 'CREDIT_CARD',
    payment_status  ENUM('PAID', 'PENDING', 'REFUNDED', 'FAILED') NOT NULL DEFAULT 'PAID',
    paid_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_payments_booking FOREIGN KEY (booking_id) REFERENCES bookings(booking_id) ON DELETE CASCADE,
    CONSTRAINT fk_payments_user    FOREIGN KEY (user_id)    REFERENCES users(user_id)    ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- HELPFUL INDEXES FOR PERFORMANCE
-- ----------------------------------------------------------------------------
CREATE INDEX idx_bookings_user_date  ON bookings(user_id, booking_date);
CREATE INDEX idx_bookings_court_date ON bookings(court_id, booking_date);
CREATE INDEX idx_courts_sport_status ON courts(sport_type, availability_status);

-- ============================================================================
-- SAMPLE DATA SEEDING
-- Demo Credentials:
--   Admin  -> username: admin       | password: Admin@123
--   Member -> username: alex_morgan | password: Member@123
--   Member -> username: priya_nair  | password: Member@123
--   Member -> username: daniel_lee  | password: Member@123
-- ============================================================================

INSERT INTO admin (full_name, username, email, password_hash, salt) VALUES
('Club Director', 'admin', 'admin@apexsportsclub.com',
 'ac83700b90fc8976488c2a081112aa4618ff5f409a4df73302ce2afb9f44fe46',
 'APEX_ADMIN_SALT_2026');

INSERT INTO users (full_name, email, phone, username, password_hash, salt, status) VALUES
('Alex Morgan', 'alex.morgan@example.com', '+1-555-234-8890', 'alex_morgan',
 '6971733b11a528f24c2974ebb94397cc2a7c06e9b7051c95a29b4366530b4bf6',
 'APEX_USER_SALT_01', 'ACTIVE'),
('Priya Nair', 'priya.nair@example.com', '+1-555-391-4420', 'priya_nair',
 '944686c9310dbeefe0706813e06769c67294337870212b5fd6a97930349ebc49',
 'APEX_USER_SALT_02', 'ACTIVE'),
('Daniel Lee', 'daniel.lee@example.com', '+1-555-842-1193', 'daniel_lee',
 '83f31c7587b659143e70e02d5bc5d151ca47b4749f3c0f5b1379b149d6ffd7bc',
 'APEX_USER_SALT_03', 'ACTIVE');

INSERT INTO courts (court_number, court_name, sport_type, court_type, price_per_hour, availability_status, image_path, description) VALUES
('B-01', 'Emerald Championship Court 1', 'BADMINTON', 'Indoor Synthetic Mat (BWF Pro)', 550.00, 'AVAILABLE', '/images/badminton_court.jpg', 'Air-conditioned tournament arena with anti-glare LED lighting.'),
('B-02', 'Emerald Maple Court 2',        'BADMINTON', 'Indoor Sprung Maple Wood',        650.00, 'AVAILABLE', '/images/badminton_court.jpg', 'Shock-absorbent hardwood floor ideal for competitive singles & doubles.'),
('B-03', 'Emerald Club Court 3',         'BADMINTON', 'Indoor Acrylic Cushion',          500.00, 'MAINTENANCE', '/images/badminton_court.jpg', 'Scheduled net tension & floor resurfacing maintenance.'),
('T-01', 'Grand Slam Blue Court 1',      'TENNIS',    'Outdoor Hard Court (ITF Pro)',    1000.00, 'AVAILABLE', '/images/tennis_court.jpg', 'Tournament-grade acrylic hard surface with stadium floodlights.'),
('T-02', 'Pavilion Classic Court 2',     'TENNIS',    'Outdoor Clay-Hybrid',             1250.00, 'AVAILABLE', '/images/tennis_court.jpg', 'Low-impact clay-hybrid court shaded by east club trees.'),
('T-03', 'Indoor Dome Tennis Court 3',   'TENNIS',    'Indoor Carpet Hard Court',        1500.00, 'AVAILABLE', '/images/tennis_court.jpg', 'All-weather climate-controlled indoor tennis court.');

-- Sample Bookings (both past & upcoming relative to current date)
INSERT INTO bookings (booking_code, user_id, court_id, booking_date, time_slot, total_price, booking_status, notes) VALUES
('BK-2026-1001', 1, 1, DATE_SUB(CURDATE(), INTERVAL 5 DAY), '07:00 - 08:00', 550.00, 'CONFIRMED', 'Morning singles practice'),
('BK-2026-1002', 1, 4, DATE_ADD(CURDATE(), INTERVAL 2 DAY), '17:00 - 18:00', 1000.00, 'APPROVED',  'Evening tennis match with coach'),
('BK-2026-1003', 2, 2, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '18:00 - 19:00', 650.00, 'PENDING',   'Doubles warm-up session'),
('BK-2026-1004', 3, 5, DATE_SUB(CURDATE(), INTERVAL 2 DAY), '08:00 - 09:00', 1250.00, 'CONFIRMED', 'Weekend rally'),
('BK-2026-1005', 2, 1, DATE_ADD(CURDATE(), INTERVAL 3 DAY), '09:00 - 10:00', 550.00, 'CANCELLED', 'Rescheduled due to travel');

INSERT INTO payments (transaction_ref, booking_id, user_id, amount, payment_method, payment_status) VALUES
('TXN-900101', 1, 1, 550.00, 'CREDIT_CARD', 'PAID'),
('TXN-900102', 2, 1, 1000.00, 'UPI',         'PAID'),
('TXN-900103', 3, 2, 650.00, 'CLUB_WALLET', 'PAID'),
('TXN-900104', 4, 3, 1250.00, 'DEBIT_CARD',  'PAID'),
('TXN-900105', 5, 2, 550.00, 'CREDIT_CARD', 'REFUNDED');
