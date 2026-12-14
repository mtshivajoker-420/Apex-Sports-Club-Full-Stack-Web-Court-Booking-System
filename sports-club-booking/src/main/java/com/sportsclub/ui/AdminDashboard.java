package com.sportsclub.ui;

import com.sportsclub.dao.BookingDAO;
import com.sportsclub.dao.CourtDAO;
import com.sportsclub.dao.PaymentDAO;
import com.sportsclub.dao.UserDAO;
import com.sportsclub.model.Admin;
import com.sportsclub.model.Booking;
import com.sportsclub.model.PaymentRecord;
import com.sportsclub.model.User;
import com.sportsclub.util.UITheme;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import javax.swing.table.DefaultTableModel;
import java.awt.*;
import java.math.BigDecimal;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

/**
 * Administrator Control Center:
 * View total users & revenue, manage courts (add/update/delete),
 * approve/reject bookings, manage member accounts, and inspect payment history.
 */
public class AdminDashboard extends JFrame {

    private final Admin currentAdmin;
    private final UserDAO userDAO = new UserDAO();
    private final CourtDAO courtDAO = new CourtDAO();
    private final BookingDAO bookingDAO = new BookingDAO();
    private final PaymentDAO paymentDAO = new PaymentDAO();

    private JLabel totalUsersLbl;
    private JLabel totalCourtsLbl;
    private JLabel totalBookingsLbl;
    private JLabel totalRevenueLbl;

    private CourtManagement courtManagementPanel;

    private JTable bookingsTable;
    private DefaultTableModel bookingsModel;
    private JComboBox<String> bookingStatusFilter;
    private List<Booking> allBookings = new ArrayList<>();
    private List<Booking> displayedBookings = new ArrayList<>();

    private JTable usersTable;
    private DefaultTableModel usersModel;

    private JTable paymentsTable;
    private DefaultTableModel paymentsModel;

    public AdminDashboard(Admin currentAdmin) {
        this.currentAdmin = currentAdmin;
        initUI();
        refreshAllData();
    }

    private void initUI() {
        setTitle("Apex Sports Club - Admin Console (" + currentAdmin.getFullName() + ")");
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        setSize(1260, 800);
        setMinimumSize(new Dimension(1080, 700));
        setLocationRelativeTo(null);

        JPanel root = new JPanel(new BorderLayout());
        root.setBackground(UITheme.BG_CANVAS);
        root.add(buildNavbar(), BorderLayout.NORTH);

        JPanel body = new JPanel(new BorderLayout(0, 14));
        body.setBackground(UITheme.BG_CANVAS);
        body.setBorder(new EmptyBorder(16, 20, 16, 20));
        body.add(buildKpiRow(), BorderLayout.NORTH);

        JTabbedPane tabs = new JTabbedPane();
        tabs.setFont(UITheme.FONT_BODY_BOLD);

        courtManagementPanel = new CourtManagement(true, null);

        tabs.addTab("  All Bookings & Approvals  ", buildBookingsTab());
        tabs.addTab("  Manage Courts  ", courtManagementPanel);
        tabs.addTab("  Manage Users  ", buildUsersTab());
        tabs.addTab("  Booking History & Revenue  ", buildRevenueTab());

        tabs.addChangeListener(e -> refreshAllData());

        body.add(tabs, BorderLayout.CENTER);
        root.add(body, BorderLayout.CENTER);
        setContentPane(root);
    }

    private JPanel buildNavbar() {
        JPanel nav = new JPanel(new BorderLayout());
        nav.setBackground(UITheme.DARK_BLUE);
        nav.setBorder(new EmptyBorder(12, 24, 12, 24));

        JPanel left = new JPanel(new FlowLayout(FlowLayout.LEFT, 12, 0));
        left.setOpaque(false);
        left.add(new JLabel(UITheme.createClubBadgeIcon(36)));

        JPanel info = new JPanel(new GridLayout(2, 1));
        info.setOpaque(false);
        JLabel title = new JLabel("Apex Sports Club — Administrator Console");
        title.setFont(UITheme.FONT_SUBTITLE);
        title.setForeground(UITheme.PURE_WHITE);
        JLabel sub = new JLabel("Signed in as: " + currentAdmin.getFullName() + " (@" + currentAdmin.getUsername() + ")");
        sub.setFont(UITheme.FONT_SMALL);
        sub.setForeground(new Color(175, 224, 198));
        info.add(title);
        info.add(sub);
        left.add(info);

        JPanel right = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 0));
        right.setOpaque(false);
        JButton refreshAllBtn = UITheme.createPrimaryButton("Refresh All Data");
        refreshAllBtn.addActionListener(e -> refreshAllData());
        JButton logoutBtn = UITheme.createDangerButton("Logout");
        logoutBtn.addActionListener(e -> {
            dispose();
            new Login(true).setVisible(true);
        });
        right.add(refreshAllBtn);
        right.add(logoutBtn);

        nav.add(left, BorderLayout.WEST);
        nav.add(right, BorderLayout.EAST);
        return nav;
    }

    private JPanel buildKpiRow() {
        JPanel row = new JPanel(new GridLayout(1, 4, 16, 0));
        row.setOpaque(false);

        totalUsersLbl = new JLabel("0");
        totalCourtsLbl = new JLabel("0");
        totalBookingsLbl = new JLabel("0");
        totalRevenueLbl = new JLabel("₹0.00");

        row.add(createKpiCard("Total Registered Users", totalUsersLbl, UITheme.DARK_BLUE));
        row.add(createKpiCard("Total Club Courts", totalCourtsLbl, UITheme.NAVY_BLUE));
        row.add(createKpiCard("Total Bookings", totalBookingsLbl, UITheme.INFO_BLUE));
        row.add(createKpiCard("Total Collected Revenue", totalRevenueLbl, UITheme.EMERALD_GREEN));
        return row;
    }

    private JPanel createKpiCard(String label, JLabel valueLbl, Color accent) {
        JPanel card = UITheme.createCardPanel();
        card.setLayout(new BorderLayout(0, 6));
        card.setBorder(BorderFactory.createCompoundBorder(
                BorderFactory.createMatteBorder(0, 5, 0, 0, accent),
                new EmptyBorder(14, 18, 14, 18)
        ));
        JLabel title = new JLabel(label);
        title.setFont(UITheme.FONT_SMALL_BOLD);
        title.setForeground(UITheme.TEXT_MUTED);
        valueLbl.setFont(new Font("SansSerif", Font.BOLD, 26));
        valueLbl.setForeground(accent);
        card.add(title, BorderLayout.NORTH);
        card.add(valueLbl, BorderLayout.CENTER);
        return card;
    }

    private JPanel buildBookingsTab() {
        JPanel panel = new JPanel(new BorderLayout(0, 12));
        panel.setBackground(UITheme.BG_CANVAS);
        panel.setBorder(new EmptyBorder(14, 4, 4, 4));

        JPanel bar = UITheme.createCardPanel();
        bar.setLayout(new BorderLayout());

        JPanel left = new JPanel(new FlowLayout(FlowLayout.LEFT, 10, 0));
        left.setOpaque(false);
        bookingStatusFilter = new JComboBox<>(new String[]{"ALL", "PENDING", "CONFIRMED", "APPROVED", "REJECTED", "CANCELLED"});
        UITheme.styleInputComponent(bookingStatusFilter);
        bookingStatusFilter.addActionListener(e -> renderBookingsTable());
        left.add(new JLabel("Filter Status:"));
        left.add(bookingStatusFilter);

        JPanel right = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 0));
        right.setOpaque(false);
        JButton approveBtn = UITheme.createPrimaryButton("Approve Selected");
        approveBtn.addActionListener(e -> updateSelectedBookingStatus("APPROVED"));
        JButton rejectBtn = UITheme.createDangerButton("Reject Selected");
        rejectBtn.addActionListener(e -> updateSelectedBookingStatus("REJECTED"));
        right.add(approveBtn);
        right.add(rejectBtn);

        bar.add(left, BorderLayout.WEST);
        bar.add(right, BorderLayout.EAST);

        bookingsModel = new DefaultTableModel(
                new String[]{"Code", "Member", "Court", "Sport", "Date", "Time Slot", "Amount", "Status", "Payment"}, 0
        ) {
            @Override
            public boolean isCellEditable(int row, int column) {
                return false;
            }
        };
        bookingsTable = new JTable(bookingsModel);
        UITheme.styleTable(bookingsTable);

        panel.add(bar, BorderLayout.NORTH);
        panel.add(new JScrollPane(bookingsTable), BorderLayout.CENTER);
        return panel;
    }

    private JPanel buildUsersTab() {
        JPanel panel = new JPanel(new BorderLayout(0, 12));
        panel.setBackground(UITheme.BG_CANVAS);
        panel.setBorder(new EmptyBorder(14, 4, 4, 4));

        JPanel bar = UITheme.createCardPanel();
        bar.setLayout(new BorderLayout());
        JLabel title = new JLabel("Registered Club Members");
        title.setFont(UITheme.FONT_SUBTITLE);
        title.setForeground(UITheme.DARK_BLUE);

        JPanel btns = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 0));
        btns.setOpaque(false);
        JButton activateBtn = UITheme.createPrimaryButton("Activate User");
        activateBtn.addActionListener(e -> setSelectedUserStatus("ACTIVE"));
        JButton suspendBtn = UITheme.createNavyButton("Suspend User");
        suspendBtn.addActionListener(e -> setSelectedUserStatus("SUSPENDED"));
        JButton deleteBtn = UITheme.createDangerButton("Delete User");
        deleteBtn.addActionListener(e -> deleteSelectedUser());
        btns.add(activateBtn);
        btns.add(suspendBtn);
        btns.add(deleteBtn);

        bar.add(title, BorderLayout.WEST);
        bar.add(btns, BorderLayout.EAST);

        usersModel = new DefaultTableModel(
                new String[]{"ID", "Full Name", "Username", "Email", "Phone", "Status", "Joined"}, 0
        ) {
            @Override
            public boolean isCellEditable(int row, int column) {
                return false;
            }
        };
        usersTable = new JTable(usersModel);
        UITheme.styleTable(usersTable);

        panel.add(bar, BorderLayout.NORTH);
        panel.add(new JScrollPane(usersTable), BorderLayout.CENTER);
        return panel;
    }

    private JPanel buildRevenueTab() {
        JPanel panel = new JPanel(new BorderLayout(0, 12));
        panel.setBackground(UITheme.BG_CANVAS);
        panel.setBorder(new EmptyBorder(14, 4, 4, 4));

        JPanel bar = UITheme.createCardPanel();
        bar.setLayout(new BorderLayout());
        JLabel title = new JLabel("Payments & Club Revenue Ledger");
        title.setFont(UITheme.FONT_SUBTITLE);
        title.setForeground(UITheme.DARK_BLUE);
        JLabel note = new JLabel("Includes all PAID and REFUNDED transactions across Badminton & Tennis bookings.");
        note.setFont(UITheme.FONT_SMALL);
        note.setForeground(UITheme.TEXT_MUTED);
        bar.add(title, BorderLayout.WEST);
        bar.add(note, BorderLayout.EAST);

        paymentsModel = new DefaultTableModel(
                new String[]{"Txn Ref", "Booking Code", "Member", "Court", "Method", "Amount", "Payment Status", "Timestamp"}, 0
        ) {
            @Override
            public boolean isCellEditable(int row, int column) {
                return false;
            }
        };
        paymentsTable = new JTable(paymentsModel);
        UITheme.styleTable(paymentsTable);

        panel.add(bar, BorderLayout.NORTH);
        panel.add(new JScrollPane(paymentsTable), BorderLayout.CENTER);
        return panel;
    }

    public void refreshAllData() {
        try {
            int usersCount = userDAO.getTotalRegisteredUsersCount();
            int courtsCount = courtDAO.getAllCourts().size();
            allBookings = bookingDAO.getAllBookings();
            BigDecimal revenue = paymentDAO.getTotalRevenue();

            totalUsersLbl.setText(String.valueOf(usersCount));
            totalCourtsLbl.setText(String.valueOf(courtsCount));
            totalBookingsLbl.setText(String.valueOf(allBookings.size()));
            totalRevenueLbl.setText("₹" + revenue.toPlainString());

            renderBookingsTable();
            loadUsersTable();
            loadPaymentsTable();
            courtManagementPanel.refreshCourts();
        } catch (SQLException ex) {
            UITheme.showError(this, "Error loading admin metrics from MySQL: " + ex.getMessage());
        }
    }

    private void renderBookingsTable() {
        if (bookingsModel == null) return;
        bookingsModel.setRowCount(0);
        displayedBookings.clear();
        String filter = (String) bookingStatusFilter.getSelectedItem();

        for (Booking b : allBookings) {
            if (!"ALL".equals(filter) && !b.getBookingStatus().equalsIgnoreCase(filter)) {
                continue;
            }
            displayedBookings.add(b);
            bookingsModel.addRow(new Object[]{
                    b.getBookingCode(),
                    b.getUserFullName() + " (@" + b.getUserName() + ")",
                    b.getCourtNumber() + " - " + b.getCourtName(),
                    b.getSportType(),
                    b.getBookingDate(),
                    b.getTimeSlot(),
                    "₹" + b.getTotalPrice(),
                    b.getBookingStatus(),
                    b.getPaymentStatus()
            });
        }
    }

    private void loadUsersTable() throws SQLException {
        usersModel.setRowCount(0);
        for (User u : userDAO.getAllUsers()) {
            usersModel.addRow(new Object[]{
                    u.getUserId(),
                    u.getFullName(),
                    u.getUsername(),
                    u.getEmail(),
                    u.getPhone(),
                    u.getStatus(),
                    u.getCreatedAt()
            });
        }
    }

    private void loadPaymentsTable() throws SQLException {
        paymentsModel.setRowCount(0);
        for (PaymentRecord p : paymentDAO.getAllPayments()) {
            paymentsModel.addRow(new Object[]{
                    p.getTransactionRef(),
                    p.getBookingCode(),
                    p.getMemberName(),
                    p.getCourtName(),
                    p.getPaymentMethod(),
                    "₹" + p.getAmount(),
                    p.getPaymentStatus(),
                    p.getPaidAt()
            });
        }
    }

    private void updateSelectedBookingStatus(String newStatus) {
        int row = bookingsTable.getSelectedRow();
        if (row < 0) {
            UITheme.showError(this, "Please select a booking from the table first.");
            return;
        }
        Booking selected = displayedBookings.get(row);
        try {
            if (bookingDAO.updateBookingStatusByAdmin(selected.getBookingId(), newStatus)) {
                UITheme.showSuccess(this, "Booking " + selected.getBookingCode() + " marked as " + newStatus + ".");
                refreshAllData();
            }
        } catch (SQLException ex) {
            UITheme.showError(this, "Failed to update booking status: " + ex.getMessage());
        }
    }

    private void setSelectedUserStatus(String status) {
        int row = usersTable.getSelectedRow();
        if (row < 0) {
            UITheme.showError(this, "Please select a member row first.");
            return;
        }
        int userId = (int) usersModel.getValueAt(row, 0);
        try {
            if (userDAO.updateUserStatus(userId, status)) {
                UITheme.showSuccess(this, "Member status updated to " + status + ".");
                refreshAllData();
            }
        } catch (SQLException ex) {
            UITheme.showError(this, "Database error updating member status: " + ex.getMessage());
        }
    }

    private void deleteSelectedUser() {
        int row = usersTable.getSelectedRow();
        if (row < 0) {
            UITheme.showError(this, "Please select a member row to delete.");
            return;
        }
        int userId = (int) usersModel.getValueAt(row, 0);
        String name = String.valueOf(usersModel.getValueAt(row, 1));
        int confirm = JOptionPane.showConfirmDialog(
                this,
                "Delete member '" + name + "' and all of their bookings/payments?",
                "Confirm Delete User",
                JOptionPane.YES_NO_OPTION,
                JOptionPane.WARNING_MESSAGE
        );
        if (confirm == JOptionPane.YES_OPTION) {
            try {
                if (userDAO.deleteUser(userId)) {
                    UITheme.showSuccess(this, "Member deleted successfully.");
                    refreshAllData();
                }
            } catch (SQLException ex) {
                UITheme.showError(this, "Database error deleting member: " + ex.getMessage());
            }
        }
    }
}
