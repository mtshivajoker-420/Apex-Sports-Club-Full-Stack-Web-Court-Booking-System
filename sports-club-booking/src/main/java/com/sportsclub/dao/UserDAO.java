package com.sportsclub.dao;

import com.sportsclub.db.DatabaseConnection;
import com.sportsclub.model.Admin;
import com.sportsclub.model.User;
import com.sportsclub.util.PasswordUtil;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

/**
 * JDBC Data Access Object for members (users) and administrators (admin).
 */
public class UserDAO {

    public boolean usernameExists(String username) throws SQLException {
        String sql = "SELECT 1 FROM users WHERE username = ? LIMIT 1";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, username.trim());
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        }
    }

    public boolean emailExists(String email) throws SQLException {
        String sql = "SELECT 1 FROM users WHERE email = ? LIMIT 1";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, email.trim().toLowerCase());
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        }
    }

    public boolean registerUser(String fullName, String email, String phone,
                                String username, String plainPassword) throws SQLException {
        String salt = PasswordUtil.generateSalt();
        String hash = PasswordUtil.hashPassword(plainPassword, salt);

        String sql = "INSERT INTO users (full_name, email, phone, username, password_hash, salt, status) "
                   + "VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE')";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, fullName.trim());
            ps.setString(2, email.trim().toLowerCase());
            ps.setString(3, phone.trim());
            ps.setString(4, username.trim());
            ps.setString(5, hash);
            ps.setString(6, salt);
            return ps.executeUpdate() > 0;
        }
    }

    public User authenticateUser(String username, String plainPassword) throws SQLException {
        String sql = "SELECT user_id, full_name, email, phone, username, password_hash, salt, status, created_at "
                   + "FROM users WHERE username = ? LIMIT 1";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, username.trim());
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    String salt = rs.getString("salt");
                    String hash = rs.getString("password_hash");
                    if (PasswordUtil.verifyPassword(plainPassword, salt, hash)) {
                        User user = new User();
                        user.setUserId(rs.getInt("user_id"));
                        user.setFullName(rs.getString("full_name"));
                        user.setEmail(rs.getString("email"));
                        user.setPhone(rs.getString("phone"));
                        user.setUsername(rs.getString("username"));
                        user.setStatus(rs.getString("status"));
                        user.setCreatedAt(rs.getTimestamp("created_at"));
                        return user;
                    }
                }
            }
        }
        return null;
    }

    public Admin authenticateAdmin(String username, String plainPassword) throws SQLException {
        String sql = "SELECT admin_id, full_name, username, email, password_hash, salt, created_at "
                   + "FROM admin WHERE username = ? LIMIT 1";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, username.trim());
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    String salt = rs.getString("salt");
                    String hash = rs.getString("password_hash");
                    if (PasswordUtil.verifyPassword(plainPassword, salt, hash)) {
                        Admin admin = new Admin();
                        admin.setAdminId(rs.getInt("admin_id"));
                        admin.setFullName(rs.getString("full_name"));
                        admin.setUsername(rs.getString("username"));
                        admin.setEmail(rs.getString("email"));
                        admin.setCreatedAt(rs.getTimestamp("created_at"));
                        return admin;
                    }
                }
            }
        }
        return null;
    }

    /**
     * Verifies username + email and resets the member's password with a fresh salt.
     */
    public boolean resetPassword(String username, String email, String newPlainPassword) throws SQLException {
        String verifySql = "SELECT user_id FROM users WHERE username = ? AND LOWER(email) = LOWER(?) LIMIT 1";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement verifyPs = conn.prepareStatement(verifySql)) {
            verifyPs.setString(1, username.trim());
            verifyPs.setString(2, email.trim());
            try (ResultSet rs = verifyPs.executeQuery()) {
                if (!rs.next()) {
                    return false;
                }
                int userId = rs.getInt("user_id");
                String newSalt = PasswordUtil.generateSalt();
                String newHash = PasswordUtil.hashPassword(newPlainPassword, newSalt);
                String updateSql = "UPDATE users SET password_hash = ?, salt = ? WHERE user_id = ?";
                try (PreparedStatement updatePs = conn.prepareStatement(updateSql)) {
                    updatePs.setString(1, newHash);
                    updatePs.setString(2, newSalt);
                    updatePs.setInt(3, userId);
                    return updatePs.executeUpdate() > 0;
                }
            }
        }
    }

    public List<User> getAllUsers() throws SQLException {
        List<User> list = new ArrayList<>();
        String sql = "SELECT user_id, full_name, email, phone, username, status, created_at "
                   + "FROM users ORDER BY created_at DESC";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                list.add(new User(
                        rs.getInt("user_id"),
                        rs.getString("full_name"),
                        rs.getString("email"),
                        rs.getString("phone"),
                        rs.getString("username"),
                        rs.getString("status"),
                        rs.getTimestamp("created_at")
                ));
            }
        }
        return list;
    }

    public boolean updateUserStatus(int userId, String status) throws SQLException {
        String sql = "UPDATE users SET status = ? WHERE user_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, status);
            ps.setInt(2, userId);
            return ps.executeUpdate() > 0;
        }
    }

    public boolean deleteUser(int userId) throws SQLException {
        String sql = "DELETE FROM users WHERE user_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, userId);
            return ps.executeUpdate() > 0;
        }
    }

    public int getTotalRegisteredUsersCount() throws SQLException {
        String sql = "SELECT COUNT(*) FROM users";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }
}
