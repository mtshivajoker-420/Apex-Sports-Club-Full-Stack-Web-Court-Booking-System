package com.sportsclub.dao;

import com.sportsclub.db.DatabaseConnection;
import com.sportsclub.model.Court;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

/**
 * JDBC Data Access Object for Badminton and Tennis courts.
 */
public class CourtDAO {

    public List<Court> getAllCourts() throws SQLException {
        return queryCourts("SELECT * FROM courts ORDER BY sport_type, court_number", null);
    }

    public List<Court> getCourtsBySport(String sportType) throws SQLException {
        return queryCourts("SELECT * FROM courts WHERE sport_type = ? ORDER BY court_number", sportType);
    }

    public List<Court> getAvailableCourtsBySport(String sportType) throws SQLException {
        return queryCourts(
                "SELECT * FROM courts WHERE sport_type = ? AND availability_status = 'AVAILABLE' ORDER BY court_number",
                sportType
        );
    }

    public List<Court> getAvailableCourts() throws SQLException {
        return queryCourts(
                "SELECT * FROM courts WHERE availability_status = 'AVAILABLE' ORDER BY sport_type, court_number",
                null
        );
    }

    private List<Court> queryCourts(String sql, String param) throws SQLException {
        List<Court> list = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            if (param != null) {
                ps.setString(1, param);
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapRow(rs));
                }
            }
        }
        return list;
    }

    public boolean addCourt(Court court) throws SQLException {
        String sql = "INSERT INTO courts (court_number, court_name, sport_type, court_type, "
                   + "price_per_hour, availability_status, image_path, description) "
                   + "VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, court.getCourtNumber().trim());
            ps.setString(2, court.getCourtName().trim());
            ps.setString(3, court.getSportType());
            ps.setString(4, court.getCourtType().trim());
            ps.setBigDecimal(5, court.getPricePerHour());
            ps.setString(6, court.getAvailabilityStatus());
            ps.setString(7, court.getImagePath());
            ps.setString(8, court.getDescription());
            return ps.executeUpdate() > 0;
        }
    }

    public boolean updateCourt(Court court) throws SQLException {
        String sql = "UPDATE courts SET court_number = ?, court_name = ?, sport_type = ?, court_type = ?, "
                   + "price_per_hour = ?, availability_status = ?, image_path = ?, description = ? "
                   + "WHERE court_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, court.getCourtNumber().trim());
            ps.setString(2, court.getCourtName().trim());
            ps.setString(3, court.getSportType());
            ps.setString(4, court.getCourtType().trim());
            ps.setBigDecimal(5, court.getPricePerHour());
            ps.setString(6, court.getAvailabilityStatus());
            ps.setString(7, court.getImagePath());
            ps.setString(8, court.getDescription());
            ps.setInt(9, court.getCourtId());
            return ps.executeUpdate() > 0;
        }
    }

    public boolean deleteCourt(int courtId) throws SQLException {
        String sql = "DELETE FROM courts WHERE court_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, courtId);
            return ps.executeUpdate() > 0;
        }
    }

    private Court mapRow(ResultSet rs) throws SQLException {
        Court c = new Court();
        c.setCourtId(rs.getInt("court_id"));
        c.setCourtNumber(rs.getString("court_number"));
        c.setCourtName(rs.getString("court_name"));
        c.setSportType(rs.getString("sport_type"));
        c.setCourtType(rs.getString("court_type"));
        c.setPricePerHour(rs.getBigDecimal("price_per_hour"));
        c.setAvailabilityStatus(rs.getString("availability_status"));
        c.setImagePath(rs.getString("image_path"));
        c.setDescription(rs.getString("description"));
        c.setCreatedAt(rs.getTimestamp("created_at"));
        return c;
    }
}
