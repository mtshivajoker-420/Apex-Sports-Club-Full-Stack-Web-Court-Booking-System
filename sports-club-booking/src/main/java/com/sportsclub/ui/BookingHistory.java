package com.sportsclub.ui;

import com.sportsclub.dao.BookingDAO;
import com.sportsclub.model.Booking;
import com.sportsclub.model.User;
import com.sportsclub.util.UITheme;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import javax.swing.table.DefaultTableModel;
import java.awt.*;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * Member Booking History panel: view Upcoming & Previous bookings, check status,
 * view confirmation details, and cancel upcoming reservations.
 */
public class BookingHistory extends JPanel {

    private final BookingDAO bookingDAO = new BookingDAO();
    private final User currentUser;

    private JComboBox<String> filterCombo;
    private JTable bookingTable;
    private DefaultTableModel tableModel;
    private List<Booking> allUserBookings = new ArrayList<>();
    private List<Booking> displayedBookings = new ArrayList<>();

    public BookingHistory(User currentUser) {
        this.currentUser = currentUser;
        initUI();
        refreshBookings();
    }

    private void initUI() {
        setLayout(new BorderLayout(0, 14));
        setBackground(UITheme.BG_CANVAS);
        setBorder(new EmptyBorder(18, 22, 18, 22));

        JPanel toolbar = UITheme.createCardPanel();
        toolbar.setLayout(new BorderLayout());

        JPanel left = new JPanel(new FlowLayout(FlowLayout.LEFT, 12, 0));
        left.setOpaque(false);
        JLabel title = new JLabel("My Bookings & History");
        title.setFont(UITheme.FONT_TITLE);
        title.setForeground(UITheme.DARK_BLUE);

        filterCombo = new JComboBox<>(new String[]{"ALL BOOKINGS", "UPCOMING", "PREVIOUS / PAST", "CANCELLED / REJECTED"});
        UITheme.styleInputComponent(filterCombo);
        filterCombo.addActionListener(e -> applyFilter());

        JButton refreshBtn = UITheme.createOutlineButton("Refresh");
        refreshBtn.addActionListener(e -> refreshBookings());

        left.add(title);
        left.add(Box.createHorizontalStrut(10));
        left.add(new JLabel("Filter:"));
        left.add(filterCombo);
        left.add(refreshBtn);

        JPanel right = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 0));
        right.setOpaque(false);

        JButton receiptBtn = UITheme.createNavyButton("View Booking Details");
        receiptBtn.addActionListener(e -> showSelectedDetails());

        JButton cancelBtn = UITheme.createDangerButton("Cancel Selected Booking");
        cancelBtn.addActionListener(e -> cancelSelectedBooking());

        right.add(receiptBtn);
        right.add(cancelBtn);

        toolbar.add(left, BorderLayout.WEST);
        toolbar.add(right, BorderLayout.EAST);

        tableModel = new DefaultTableModel(
                new String[]{"Booking ID", "Court", "Sport", "Date", "Time Slot", "Price", "Booking Status", "Payment", "Txn Ref"}, 0
        ) {
            @Override
            public boolean isCellEditable(int row, int column) {
                return false;
            }
        };

        bookingTable = new JTable(tableModel);
        UITheme.styleTable(bookingTable);

        JScrollPane scroll = new JScrollPane(bookingTable);
        scroll.setBorder(BorderFactory.createLineBorder(UITheme.BORDER_LIGHT));

        add(toolbar, BorderLayout.NORTH);
        add(scroll, BorderLayout.CENTER);
    }

    public void refreshBookings() {
        try {
            allUserBookings = bookingDAO.getBookingsByUser(currentUser.getUserId());
            applyFilter();
        } catch (SQLException ex) {
            UITheme.showError(this, "Error loading your bookings: " + ex.getMessage());
        }
    }

    private void applyFilter() {
        tableModel.setRowCount(0);
        displayedBookings.clear();
        String filter = (String) filterCombo.getSelectedItem();
        LocalDate today = LocalDate.now();

        for (Booking b : allUserBookings) {
            LocalDate bDate = b.getBookingDate().toLocalDate();
            String status = b.getBookingStatus();
            boolean isInactive = "CANCELLED".equalsIgnoreCase(status) || "REJECTED".equalsIgnoreCase(status);

            boolean match = switch (filter) {
                case "UPCOMING" -> !bDate.isBefore(today) && !isInactive;
                case "PREVIOUS / PAST" -> bDate.isBefore(today) && !isInactive;
                case "CANCELLED / REJECTED" -> isInactive;
                default -> true;
            };
            if (!match) continue;

            displayedBookings.add(b);
            tableModel.addRow(new Object[]{
                    b.getBookingCode(),
                    b.getCourtNumber() + " - " + b.getCourtName(),
                    b.getSportType(),
                    b.getBookingDate(),
                    b.getTimeSlot(),
                    "₹" + b.getTotalPrice(),
                    b.getBookingStatus(),
                    b.getPaymentStatus(),
                    b.getTransactionRef()
            });
        }
    }

    private void showSelectedDetails() {
        int row = bookingTable.getSelectedRow();
        if (row < 0) {
            UITheme.showError(this, "Please select a booking row to view details.");
            return;
        }
        Booking b = displayedBookings.get(row);
        String msg = String.format(
                "Booking Code: %s%nCourt: %s - %s (%s)%nDate: %s%nTime Slot: %s%nTotal Paid: ₹%s%nBooking Status: %s%nPayment Status: %s (%s)%nNotes: %s",
                b.getBookingCode(),
                b.getCourtNumber(), b.getCourtName(), b.getSportType(),
                b.getBookingDate(), b.getTimeSlot(), b.getTotalPrice(),
                b.getBookingStatus(), b.getPaymentStatus(), b.getTransactionRef(),
                (b.getNotes() == null || b.getNotes().isBlank()) ? "None" : b.getNotes()
        );
        JOptionPane.showMessageDialog(this, msg, "Booking Confirmation Details", JOptionPane.INFORMATION_MESSAGE);
    }

    private void cancelSelectedBooking() {
        int row = bookingTable.getSelectedRow();
        if (row < 0) {
            UITheme.showError(this, "Please select an upcoming booking to cancel.");
            return;
        }
        Booking b = displayedBookings.get(row);
        if ("CANCELLED".equalsIgnoreCase(b.getBookingStatus()) || "REJECTED".equalsIgnoreCase(b.getBookingStatus())) {
            UITheme.showError(this, "This booking is already " + b.getBookingStatus().toLowerCase() + ".");
            return;
        }
        if (b.getBookingDate().toLocalDate().isBefore(LocalDate.now())) {
            UITheme.showError(this, "Past bookings cannot be cancelled.");
            return;
        }

        int confirm = JOptionPane.showConfirmDialog(
                this,
                "Cancel booking " + b.getBookingCode() + " on " + b.getBookingDate() + " (" + b.getTimeSlot() + ")?\n"
                        + "Your payment will be marked as REFUNDED and the slot released.",
                "Confirm Cancellation",
                JOptionPane.YES_NO_OPTION,
                JOptionPane.WARNING_MESSAGE
        );

        if (confirm == JOptionPane.YES_OPTION) {
            try {
                if (bookingDAO.cancelUserBooking(b.getBookingId(), currentUser.getUserId())) {
                    UITheme.showSuccess(this, "Booking " + b.getBookingCode() + " cancelled successfully.");
                    refreshBookings();
                } else {
                    UITheme.showError(this, "Unable to cancel booking.");
                }
            } catch (SQLException ex) {
                UITheme.showError(this, "Database error cancelling booking: " + ex.getMessage());
            }
        }
    }
}
