package com.sportsclub.dao;

import com.sportsclub.db.DatabaseConnection;
import com.sportsclub.model.PaymentRecord;

import java.math.BigDecimal;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

/**
 * JDBC Data Access Object for payment transactions and club revenue metrics.
 */
public class PaymentDAO {

    public BigDecimal getTotalRevenue() throws SQLException {
        String sql = "SELECT COALESCE(SUM(amount), 0.00) FROM payments WHERE payment_status = 'PAID'";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getBigDecimal(1) : BigDecimal.ZERO;
        }
    }

    public List<PaymentRecord> getAllPayments() throws SQLException {
        String sql = "SELECT p.*, b.booking_code, u.full_name AS member_name, c.court_name "
                   + "FROM payments p "
                   + "JOIN bookings b ON p.booking_id = b.booking_id "
                   + "JOIN users u ON p.user_id = u.user_id "
                   + "JOIN courts c ON b.court_id = c.court_id "
                   + "ORDER BY p.paid_at DESC";
        List<PaymentRecord> list = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                PaymentRecord pr = new PaymentRecord();
                pr.setPaymentId(rs.getInt("payment_id"));
                pr.setTransactionRef(rs.getString("transaction_ref"));
                pr.setBookingId(rs.getInt("booking_id"));
                pr.setUserId(rs.getInt("user_id"));
                pr.setAmount(rs.getBigDecimal("amount"));
                pr.setPaymentMethod(rs.getString("payment_method"));
                pr.setPaymentStatus(rs.getString("payment_status"));
                pr.setPaidAt(rs.getTimestamp("paid_at"));
                pr.setBookingCode(rs.getString("booking_code"));
                pr.setMemberName(rs.getString("member_name"));
                pr.setCourtName(rs.getString("court_name"));
                list.add(pr);
            }
        }
        return list;
    }
}
