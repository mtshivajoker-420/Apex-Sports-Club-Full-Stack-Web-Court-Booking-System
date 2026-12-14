package com.sportsclub.ui;

import com.sportsclub.dao.BookingDAO;
import com.sportsclub.model.Booking;
import com.sportsclub.model.Court;
import com.sportsclub.model.User;
import com.sportsclub.util.UITheme;
import com.sportsclub.util.ValidationUtil;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import java.awt.*;
import java.sql.SQLException;
import java.time.LocalDate;

/**
 * Payment processing dialog and clear Booking Confirmation receipt screen.
 */
public class Payment extends JDialog {

    private final BookingDAO bookingDAO = new BookingDAO();
    private final User currentUser;
    private final Court selectedCourt;
    private final LocalDate bookingDate;
    private final String timeSlot;
    private final String notes;

    private Booking confirmedBooking;

    private JComboBox<String> methodCombo;
    private JTextField accountRefField;
    private JLabel accountRefLabel;
    private CardLayout cardLayout;
    private JPanel cardContainer;

    public Payment(Window owner, User currentUser, Court selectedCourt,
                   LocalDate bookingDate, String timeSlot, String notes) {
        super(owner, "Apex Sports Club - Payment & Confirmation", ModalityType.APPLICATION_MODAL);
        this.currentUser = currentUser;
        this.selectedCourt = selectedCourt;
        this.bookingDate = bookingDate;
        this.timeSlot = timeSlot;
        this.notes = notes;
        initUI();
    }

    private void initUI() {
        setSize(560, 520);
        setResizable(false);
        setLocationRelativeTo(getOwner());

        cardLayout = new CardLayout();
        cardContainer = new JPanel(cardLayout);
        cardContainer.add(buildCheckoutPanel(), "CHECKOUT");

        setContentPane(cardContainer);
    }

    private JPanel buildCheckoutPanel() {
        JPanel root = new JPanel(new BorderLayout(0, 14));
        root.setBackground(UITheme.BG_CANVAS);
        root.setBorder(new EmptyBorder(20, 24, 20, 24));

        // Header
        JPanel header = new JPanel(new BorderLayout());
        header.setBackground(UITheme.DARK_BLUE);
        header.setBorder(new EmptyBorder(14, 18, 14, 18));
        JLabel title = new JLabel("Complete Court Payment");
        title.setFont(UITheme.FONT_TITLE);
        title.setForeground(UITheme.PURE_WHITE);
        JLabel amountLbl = new JLabel("₹" + selectedCourt.getPricePerHour());
        amountLbl.setFont(UITheme.FONT_HERO);
        amountLbl.setForeground(new Color(120, 245, 178));
        header.add(title, BorderLayout.WEST);
        header.add(amountLbl, BorderLayout.EAST);

        // Booking Summary Card
        JPanel summary = UITheme.createCardPanel();
        summary.setLayout(new GridLayout(0, 2, 10, 8));
        addSummaryRow(summary, "Member:", currentUser.getFullName() + " (" + currentUser.getUsername() + ")");
        addSummaryRow(summary, "Sport & Court:", selectedCourt.getSportType() + " - " + selectedCourt.getCourtName());
        addSummaryRow(summary, "Court Number:", selectedCourt.getCourtNumber());
        addSummaryRow(summary, "Booking Date:", bookingDate.toString());
        addSummaryRow(summary, "Time Slot:", timeSlot);
        addSummaryRow(summary, "Rate / Hour:", "₹" + selectedCourt.getPricePerHour());

        // Payment Form
        JPanel payForm = UITheme.createCardPanel();
        payForm.setLayout(new GridLayout(0, 1, 6, 8));

        JLabel methodLbl = new JLabel("Select Payment Method");
        methodLbl.setFont(UITheme.FONT_SMALL_BOLD);
        methodLbl.setForeground(UITheme.TEXT_PRIMARY);

        methodCombo = new JComboBox<>(new String[]{"CREDIT_CARD", "DEBIT_CARD", "UPI", "CLUB_WALLET"});
        UITheme.styleInputComponent(methodCombo);
        methodCombo.addActionListener(e -> updateMethodHint());

        accountRefLabel = new JLabel("Card Number (last 4 or 16 digits)");
        accountRefLabel.setFont(UITheme.FONT_SMALL_BOLD);
        accountRefLabel.setForeground(UITheme.TEXT_PRIMARY);

        accountRefField = UITheme.createTextField(20);
        accountRefField.setText("4532 •••• •••• 8891");

        payForm.add(methodLbl);
        payForm.add(methodCombo);
        payForm.add(accountRefLabel);
        payForm.add(accountRefField);

        JPanel center = new JPanel(new BorderLayout(0, 12));
        center.setOpaque(false);
        center.add(summary, BorderLayout.NORTH);
        center.add(payForm, BorderLayout.CENTER);

        // Buttons
        JPanel footer = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 0));
        footer.setOpaque(false);

        JButton cancelBtn = UITheme.createOutlineButton("Cancel");
        cancelBtn.addActionListener(e -> dispose());

        JButton payConfirmBtn = UITheme.createPrimaryButton("Pay ₹" + selectedCourt.getPricePerHour() + " & Confirm Booking");
        payConfirmBtn.addActionListener(e -> processPaymentAndBooking());

        footer.add(cancelBtn);
        footer.add(payConfirmBtn);

        root.add(header, BorderLayout.NORTH);
        root.add(center, BorderLayout.CENTER);
        root.add(footer, BorderLayout.SOUTH);
        return root;
    }

    private void updateMethodHint() {
        String selected = (String) methodCombo.getSelectedItem();
        if ("UPI".equals(selected)) {
            accountRefLabel.setText("UPI ID (e.g. member@upi)");
            accountRefField.setText("member@okbank");
        } else if ("CLUB_WALLET".equals(selected)) {
            accountRefLabel.setText("Club Membership Wallet ID");
            accountRefField.setText("WALLET-" + currentUser.getUserId() + "001");
        } else {
            accountRefLabel.setText("Card Number (4-19 digits)");
            accountRefField.setText("4532 8810 2294 8891");
        }
    }

    private void processPaymentAndBooking() {
        String method = (String) methodCombo.getSelectedItem();
        String refInput = accountRefField.getText().trim();

        if (ValidationUtil.isBlank(refInput) || refInput.length() < 4) {
            UITheme.showError(this, "Please enter valid payment account/card details.");
            return;
        }

        try {
            confirmedBooking = bookingDAO.createBookingWithPayment(
                    currentUser.getUserId(),
                    selectedCourt.getCourtId(),
                    bookingDate,
                    timeSlot,
                    selectedCourt.getPricePerHour(),
                    method,
                    notes
            );
            cardContainer.add(buildConfirmationPanel(confirmedBooking, method), "CONFIRMED");
            cardLayout.show(cardContainer, "CONFIRMED");
        } catch (SQLException ex) {
            UITheme.showError(this, "Booking could not be completed:\n" + ex.getMessage());
        }
    }

    private JPanel buildConfirmationPanel(Booking booking, String method) {
        JPanel root = new JPanel(new BorderLayout(0, 16));
        root.setBackground(UITheme.PURE_WHITE);
        root.setBorder(new EmptyBorder(24, 28, 24, 28));

        JPanel banner = new JPanel(new BorderLayout());
        banner.setBackground(UITheme.EMERALD_GREEN);
        banner.setBorder(new EmptyBorder(18, 20, 18, 20));

        JLabel okTitle = new JLabel("BOOKING CONFIRMED");
        okTitle.setFont(UITheme.FONT_HERO);
        okTitle.setForeground(UITheme.PURE_WHITE);
        JLabel okSub = new JLabel("Your court reservation is locked in and payment has been recorded.");
        okSub.setFont(UITheme.FONT_BODY);
        okSub.setForeground(new Color(230, 255, 240));

        JPanel textWrap = new JPanel(new GridLayout(2, 1, 0, 4));
        textWrap.setOpaque(false);
        textWrap.add(okTitle);
        textWrap.add(okSub);
        banner.add(textWrap, BorderLayout.CENTER);

        JPanel receipt = UITheme.createCardPanel();
        receipt.setLayout(new GridLayout(0, 2, 12, 10));
        addSummaryRow(receipt, "Booking ID:", booking.getBookingCode() + " (#" + booking.getBookingId() + ")");
        addSummaryRow(receipt, "Transaction Ref:", booking.getTransactionRef());
        addSummaryRow(receipt, "Member:", currentUser.getFullName());
        addSummaryRow(receipt, "Court:", booking.getCourtNumber() + " - " + booking.getCourtName());
        addSummaryRow(receipt, "Sport:", booking.getSportType());
        addSummaryRow(receipt, "Date:", booking.getBookingDate().toString());
        addSummaryRow(receipt, "Time Slot:", booking.getTimeSlot());
        addSummaryRow(receipt, "Amount Paid:", "₹" + booking.getTotalPrice() + " (" + method + ")");
        addSummaryRow(receipt, "Booking Status:", booking.getBookingStatus());
        addSummaryRow(receipt, "Payment Status:", booking.getPaymentStatus());

        JPanel footer = new JPanel(new FlowLayout(FlowLayout.RIGHT));
        footer.setOpaque(false);
        JButton doneBtn = UITheme.createNavyButton("Done & Return to Dashboard");
        doneBtn.addActionListener(e -> dispose());
        footer.add(doneBtn);

        root.add(banner, BorderLayout.NORTH);
        root.add(receipt, BorderLayout.CENTER);
        root.add(footer, BorderLayout.SOUTH);
        return root;
    }

    private void addSummaryRow(JPanel panel, String key, String value) {
        JLabel k = new JLabel(key);
        k.setFont(UITheme.FONT_SMALL_BOLD);
        k.setForeground(UITheme.TEXT_MUTED);
        JLabel v = new JLabel(value);
        v.setFont(UITheme.FONT_BODY_BOLD);
        v.setForeground(UITheme.DARK_BLUE);
        panel.add(k);
        panel.add(v);
    }

    public Booking getConfirmedBooking() {
        return confirmedBooking;
    }
}
