package com.sportsclub.dao;

import com.sportsclub.db.DatabaseConnection;
import com.sportsclub.model.Booking;

import java.math.BigDecimal;
import java.sql.*;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;

/**
 * JDBC Data Access Object for court bookings with transactional double-booking prevention.
 */
public class BookingDAO {

    public static final String[] STANDARD_TIME_SLOTS = {
            "06:00 - 07:00", "07:00 - 08:00", "08:00 - 09:00", "09:00 - 10:00",
            "10:00 - 11:00", "11:00 - 12:00", "14:00 - 15:00", "15:00 - 16:00",
            "16:00 - 17:00", "17:00 - 18:00", "18:00 - 19:00", "19:00 - 20:00",
            "20:00 - 21:00", "21:00 - 22:00"
    };

    /**
     * Returns already booked (active) time slots for a given court & date.
     */
    public Set<String> getBookedTimeSlots(int courtId, LocalDate date) throws SQLException {
        Set<String> booked = new HashSet<>();
        String sql = "SELECT time_slot FROM bookings "
                   + "WHERE court_id = ? AND booking_date = ? "
                   + "AND booking_status IN ('PENDING', 'APPROVED', 'CONFIRMED')";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, courtId);
            ps.setDate(2, Date.valueOf(date));
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    booked.add(rs.getString("time_slot"));
                }
            }
        }
        return booked;
    }

    public boolean isSlotAvailable(int courtId, LocalDate date, String timeSlot) throws SQLException {
        String sql = "SELECT 1 FROM bookings WHERE court_id = ? AND booking_date = ? AND time_slot = ? "
                   + "AND booking_status IN ('PENDING', 'APPROVED', 'CONFIRMED') LIMIT 1";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, courtId);
            ps.setDate(2, Date.valueOf(date));
            ps.setString(3, timeSlot);
            try (ResultSet rs = ps.executeQuery()) {
                return !rs.next();
            }
        }
    }

    /**
     * Atomically creates a booking and its payment record inside a single JDBC transaction,
     * preventing race-condition double bookings.
     */
    public Booking createBookingWithPayment(int userId, int courtId, LocalDate date, String timeSlot,
                                            BigDecimal amount, String paymentMethod, String notes) throws SQLException {
        String checkCourtSql = "SELECT availability_status, court_number, court_name, sport_type "
                             + "FROM courts WHERE court_id = ? FOR UPDATE";
        String checkSlotSql = "SELECT 1 FROM bookings WHERE court_id = ? AND booking_date = ? AND time_slot = ? "
                            + "AND booking_status IN ('PENDING', 'APPROVED', 'CONFIRMED') FOR UPDATE";
        String insertBookingSql = "INSERT INTO bookings (booking_code, user_id, court_id, booking_date, "
                                + "time_slot, total_price, booking_status, notes) "
                                + "VALUES (?, ?, ?, ?, ?, ?, 'CONFIRMED', ?)";
        String insertPaymentSql = "INSERT INTO payments (transaction_ref, booking_id, user_id, amount, "
                                + "payment_method, payment_status) VALUES (?, ?, ?, ?, ?, 'PAID')";

        Connection conn = null;
        try {
            conn = DatabaseConnection.getConnection();
            conn.setAutoCommit(false);

            String courtNumber;
            String courtName;
            String sportType;

            try (PreparedStatement psCourt = conn.prepareStatement(checkCourtSql)) {
                psCourt.setInt(1, courtId);
                try (ResultSet rs = psCourt.executeQuery()) {
                    if (!rs.next()) {
                        throw new SQLException("Selected court no longer exists.");
                    }
                    if (!"AVAILABLE".equalsIgnoreCase(rs.getString("availability_status"))) {
                        throw new SQLException("Selected court is currently unavailable for booking.");
                    }
                    courtNumber = rs.getString("court_number");
                    courtName = rs.getString("court_name");
                    sportType = rs.getString("sport_type");
                }
            }

            try (PreparedStatement psSlot = conn.prepareStatement(checkSlotSql)) {
                psSlot.setInt(1, courtId);
                psSlot.setDate(2, Date.valueOf(date));
                psSlot.setString(3, timeSlot);
                try (ResultSet rs = psSlot.executeQuery()) {
                    if (rs.next()) {
                        throw new SQLException("This court is already booked for " + date + " (" + timeSlot + ").");
                    }
                }
            }

            String bookingCode = generateBookingCode(date);
            String txnRef = generateTransactionRef();
            int bookingId;

            try (PreparedStatement psInsert = conn.prepareStatement(insertBookingSql, Statement.RETURN_GENERATED_KEYS)) {
                psInsert.setString(1, bookingCode);
                psInsert.setInt(2, userId);
                psInsert.setInt(3, courtId);
                psInsert.setDate(4, Date.valueOf(date));
                psInsert.setString(5, timeSlot);
                psInsert.setBigDecimal(6, amount);
                psInsert.setString(7, notes == null ? "" : notes.trim());
                psInsert.executeUpdate();
                try (ResultSet keys = psInsert.getGeneratedKeys()) {
                    if (!keys.next()) {
                        throw new SQLException("Failed to retrieve generated booking ID.");
                    }
                    bookingId = keys.getInt(1);
                }
            }

            try (PreparedStatement psPay = conn.prepareStatement(insertPaymentSql)) {
                psPay.setString(1, txnRef);
                psPay.setInt(2, bookingId);
                psPay.setInt(3, userId);
                psPay.setBigDecimal(4, amount);
                psPay.setString(5, paymentMethod);
                psPay.executeUpdate();
            }

            conn.commit();

            Booking result = new Booking();
            result.setBookingId(bookingId);
            result.setBookingCode(bookingCode);
            result.setUserId(userId);
            result.setCourtId(courtId);
            result.setBookingDate(Date.valueOf(date));
            result.setTimeSlot(timeSlot);
            result.setTotalPrice(amount);
            result.setBookingStatus("CONFIRMED");
            result.setCourtNumber(courtNumber);
            result.setCourtName(courtName);
            result.setSportType(sportType);
            result.setPaymentStatus("PAID");
            result.setTransactionRef(txnRef);
            return result;

        } catch (SQLException ex) {
            if (conn != null) {
                try {
                    conn.rollback();
                } catch (SQLException ignored) {
                }
            }
            throw ex;
        } finally {
            if (conn != null) {
                try {
                    conn.setAutoCommit(true);
                    conn.close();
                } catch (SQLException ignored) {
                }
            }
        }
    }

    public List<Booking> getBookingsByUser(int userId) throws SQLException {
        String sql = "SELECT b.*, u.username, u.full_name, c.court_number, c.court_name, c.sport_type, "
                   + "COALESCE(p.payment_status, 'PENDING') AS payment_status, "
                   + "COALESCE(p.transaction_ref, '-') AS transaction_ref "
                   + "FROM bookings b "
                   + "JOIN users u ON b.user_id = u.user_id "
                   + "JOIN courts c ON b.court_id = c.court_id "
                   + "LEFT JOIN payments p ON b.booking_id = p.booking_id "
                   + "WHERE b.user_id = ? "
                   + "ORDER BY b.booking_date DESC, b.time_slot ASC";
        List<Booking> list = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapRow(rs));
                }
            }
        }
        return list;
    }

    public List<Booking> getAllBookings() throws SQLException {
        String sql = "SELECT b.*, u.username, u.full_name, c.court_number, c.court_name, c.sport_type, "
                   + "COALESCE(p.payment_status, 'PENDING') AS payment_status, "
                   + "COALESCE(p.transaction_ref, '-') AS transaction_ref "
                   + "FROM bookings b "
                   + "JOIN users u ON b.user_id = u.user_id "
                   + "JOIN courts c ON b.court_id = c.court_id "
                   + "LEFT JOIN payments p ON b.booking_id = p.booking_id "
                   + "ORDER BY b.created_at DESC";
        List<Booking> list = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                list.add(mapRow(rs));
            }
        }
        return list;
    }

    public boolean cancelUserBooking(int bookingId, int userId) throws SQLException {
        Connection conn = null;
        try {
            conn = DatabaseConnection.getConnection();
            conn.setAutoCommit(false);

            String updateBooking = "UPDATE bookings SET booking_status = 'CANCELLED' "
                                 + "WHERE booking_id = ? AND user_id = ? "
                                 + "AND booking_status IN ('PENDING', 'APPROVED', 'CONFIRMED')";
            int updated;
            try (PreparedStatement ps = conn.prepareStatement(updateBooking)) {
                ps.setInt(1, bookingId);
                ps.setInt(2, userId);
                updated = ps.executeUpdate();
            }
            if (updated == 0) {
                conn.rollback();
                return false;
            }

            String refundPayment = "UPDATE payments SET payment_status = 'REFUNDED' "
                                 + "WHERE booking_id = ? AND payment_status = 'PAID'";
            try (PreparedStatement ps = conn.prepareStatement(refundPayment)) {
                ps.setInt(1, bookingId);
                ps.executeUpdate();
            }

            conn.commit();
            return true;
        } catch (SQLException ex) {
            if (conn != null) {
                try { conn.rollback(); } catch (SQLException ignored) {}
            }
            throw ex;
        } finally {
            if (conn != null) {
                try { conn.setAutoCommit(true); conn.close(); } catch (SQLException ignored) {}
            }
        }
    }

    public boolean updateBookingStatusByAdmin(int bookingId, String newStatus) throws SQLException {
        Connection conn = null;
        try {
            conn = DatabaseConnection.getConnection();
            conn.setAutoCommit(false);

            String sql = "UPDATE bookings SET booking_status = ? WHERE booking_id = ?";
            int updated;
            try (PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, newStatus);
                ps.setInt(2, bookingId);
                updated = ps.executeUpdate();
            }
            if (updated > 0 && "REJECTED".equalsIgnoreCase(newStatus)) {
                try (PreparedStatement psPay = conn.prepareStatement(
                        "UPDATE payments SET payment_status = 'REFUNDED' WHERE booking_id = ? AND payment_status = 'PAID'")) {
                    psPay.setInt(1, bookingId);
                    psPay.executeUpdate();
                }
            }
            conn.commit();
            return updated > 0;
        } catch (SQLException ex) {
            if (conn != null) {
                try { conn.rollback(); } catch (SQLException ignored) {}
            }
            throw ex;
        } finally {
            if (conn != null) {
                try { conn.setAutoCommit(true); conn.close(); } catch (SQLException ignored) {}
            }
        }
    }

    private String generateBookingCode(LocalDate date) {
        int suffix = ThreadLocalRandom.current().nextInt(1000, 9999);
        return "BK-" + date.getYear() + "-" + suffix + (System.currentTimeMillis() % 100);
    }

    private String generateTransactionRef() {
        int rand = ThreadLocalRandom.current().nextInt(100000, 999999);
        return "TXN-" + rand;
    }

    private Booking mapRow(ResultSet rs) throws SQLException {
        Booking b = new Booking();
        b.setBookingId(rs.getInt("booking_id"));
        b.setBookingCode(rs.getString("booking_code"));
        b.setUserId(rs.getInt("user_id"));
        b.setCourtId(rs.getInt("court_id"));
        b.setBookingDate(rs.getDate("booking_date"));
        b.setTimeSlot(rs.getString("time_slot"));
        b.setTotalPrice(rs.getBigDecimal("total_price"));
        b.setBookingStatus(rs.getString("booking_status"));
        b.setNotes(rs.getString("notes"));
        b.setCreatedAt(rs.getTimestamp("created_at"));
        b.setUserName(rs.getString("username"));
        b.setUserFullName(rs.getString("full_name"));
        b.setCourtNumber(rs.getString("court_number"));
        b.setCourtName(rs.getString("court_name"));
        b.setSportType(rs.getString("sport_type"));
        b.setPaymentStatus(rs.getString("payment_status"));
        b.setTransactionRef(rs.getString("transaction_ref"));
        return b;
    }
}
