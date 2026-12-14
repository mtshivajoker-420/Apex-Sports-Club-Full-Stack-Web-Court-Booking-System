package com.sportsclub.ui;

import com.sportsclub.dao.BookingDAO;
import com.sportsclub.dao.CourtDAO;
import com.sportsclub.model.Court;
import com.sportsclub.model.User;
import com.sportsclub.util.UITheme;
import com.sportsclub.util.ValidationUtil;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import java.awt.*;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import java.util.List;

/**
 * Interactive Court Booking workflow:
 * Select Sport -> Select Court -> Select Date -> Choose Available Time Slot -> Confirm & Pay.
 */
public class CourtBooking extends JPanel {

    private final CourtDAO courtDAO = new CourtDAO();
    private final BookingDAO bookingDAO = new BookingDAO();
    private final User currentUser;
    private final Runnable onBookingCompleted;

    private JComboBox<String> sportCombo;
    private JComboBox<Court> courtCombo;
    private JSpinner dateSpinner;
    private JPanel slotGridPanel;
    private JTextField notesField;

    private JLabel courtImagePreview;
    private JLabel courtMetaLabel;
    private JLabel priceValueLabel;
    private JLabel selectedSlotLabel;

    private String selectedTimeSlot;
    private final List<JToggleButton> slotButtons = new ArrayList<>();

    public CourtBooking(User currentUser, Runnable onBookingCompleted) {
        this.currentUser = currentUser;
        this.onBookingCompleted = onBookingCompleted;
        initUI();
        loadCourtsForSelectedSport();
    }

    private void initUI() {
        setLayout(new BorderLayout(18, 0));
        setBackground(UITheme.BG_CANVAS);
        setBorder(new EmptyBorder(18, 22, 18, 22));

        // Left: Step-by-step selection panel
        JPanel leftCard = UITheme.createCardPanel();
        leftCard.setLayout(new BorderLayout(0, 14));

        JLabel title = new JLabel("Book a Badminton or Tennis Court");
        title.setFont(UITheme.FONT_TITLE);
        title.setForeground(UITheme.DARK_BLUE);

        JPanel formRow = new JPanel(new GridLayout(2, 2, 14, 12));
        formRow.setOpaque(false);

        sportCombo = new JComboBox<>(new String[]{"BADMINTON", "TENNIS"});
        UITheme.styleInputComponent(sportCombo);
        sportCombo.addActionListener(e -> loadCourtsForSelectedSport());

        courtCombo = new JComboBox<>();
        UITheme.styleInputComponent(courtCombo);
        courtCombo.addActionListener(e -> {
            updateCourtPreview();
            refreshAvailableSlots();
        });

        Date today = new Date();
        SpinnerDateModel dateModel = new SpinnerDateModel(today, null, null, Calendar.DAY_OF_MONTH);
        dateSpinner = new JSpinner(dateModel);
        JSpinner.DateEditor editor = new JSpinner.DateEditor(dateSpinner, "yyyy-MM-dd");
        dateSpinner.setEditor(editor);
        UITheme.styleInputComponent(dateSpinner);
        dateSpinner.addChangeListener(e -> refreshAvailableSlots());

        notesField = UITheme.createTextField(16);

        formRow.add(wrapLabeledField("1. Select Sport Type", sportCombo));
        formRow.add(wrapLabeledField("2. Select Court", courtCombo));
        formRow.add(wrapLabeledField("3. Select Booking Date (YYYY-MM-DD)", dateSpinner));
        formRow.add(wrapLabeledField("4. Session Notes (Optional)", notesField));

        JPanel topBlock = new JPanel(new BorderLayout(0, 14));
        topBlock.setOpaque(false);
        topBlock.add(title, BorderLayout.NORTH);
        topBlock.add(formRow, BorderLayout.CENTER);

        // Time slot grid
        JPanel slotsWrapper = new JPanel(new BorderLayout(0, 8));
        slotsWrapper.setOpaque(false);

        JPanel slotHeader = new JPanel(new BorderLayout());
        slotHeader.setOpaque(false);
        JLabel slotTitle = new JLabel("5. Select an Available 1-Hour Time Slot");
        slotTitle.setFont(UITheme.FONT_SUBTITLE);
        slotTitle.setForeground(UITheme.DARK_BLUE);
        JLabel legend = new JLabel("Green = Available   |   Red = Already Booked");
        legend.setFont(UITheme.FONT_SMALL_BOLD);
        legend.setForeground(UITheme.TEXT_MUTED);
        slotHeader.add(slotTitle, BorderLayout.WEST);
        slotHeader.add(legend, BorderLayout.EAST);

        slotGridPanel = new JPanel(new GridLayout(0, 4, 10, 10));
        slotGridPanel.setOpaque(false);

        slotsWrapper.add(slotHeader, BorderLayout.NORTH);
        slotsWrapper.add(slotGridPanel, BorderLayout.CENTER);

        leftCard.add(topBlock, BorderLayout.NORTH);
        leftCard.add(slotsWrapper, BorderLayout.CENTER);

        // Right: Live Court Preview + Price Summary + Confirm Button
        JPanel rightCard = UITheme.createCardPanel();
        rightCard.setPreferredSize(new Dimension(340, 500));
        rightCard.setLayout(new BoxLayout(rightCard, BoxLayout.Y_AXIS));

        JLabel previewHeading = new JLabel("Booking Summary");
        previewHeading.setFont(UITheme.FONT_SUBTITLE);
        previewHeading.setForeground(UITheme.DARK_BLUE);
        previewHeading.setAlignmentX(Component.LEFT_ALIGNMENT);

        courtImagePreview = new JLabel();
        courtImagePreview.setAlignmentX(Component.LEFT_ALIGNMENT);
        courtImagePreview.setBorder(BorderFactory.createLineBorder(UITheme.BORDER_LIGHT));

        courtMetaLabel = new JLabel("Select a court to view details");
        courtMetaLabel.setFont(UITheme.FONT_BODY);
        courtMetaLabel.setForeground(UITheme.TEXT_PRIMARY);
        courtMetaLabel.setAlignmentX(Component.LEFT_ALIGNMENT);

        selectedSlotLabel = new JLabel("Selected Slot: None");
        selectedSlotLabel.setFont(UITheme.FONT_BODY_BOLD);
        selectedSlotLabel.setForeground(UITheme.DARK_BLUE);
        selectedSlotLabel.setAlignmentX(Component.LEFT_ALIGNMENT);

        JPanel priceBox = new JPanel(new BorderLayout());
        priceBox.setBackground(UITheme.MINT_SOFT);
        priceBox.setBorder(new EmptyBorder(12, 14, 12, 14));
        priceBox.setMaximumSize(new Dimension(Integer.MAX_VALUE, 58));
        priceBox.setAlignmentX(Component.LEFT_ALIGNMENT);
        JLabel pTitle = new JLabel("Total Booking Price");
        pTitle.setFont(UITheme.FONT_SMALL_BOLD);
        pTitle.setForeground(UITheme.DARK_BLUE);
        priceValueLabel = new JLabel("₹0.00");
        priceValueLabel.setFont(UITheme.FONT_TITLE);
        priceValueLabel.setForeground(UITheme.EMERALD_GREEN);
        priceBox.add(pTitle, BorderLayout.WEST);
        priceBox.add(priceValueLabel, BorderLayout.EAST);

        JButton confirmBtn = UITheme.createPrimaryButton("Proceed to Payment & Confirm");
        confirmBtn.setMaximumSize(new Dimension(Integer.MAX_VALUE, 46));
        confirmBtn.setAlignmentX(Component.LEFT_ALIGNMENT);
        confirmBtn.addActionListener(e -> confirmBooking());

        JButton checkAvailBtn = UITheme.createOutlineButton("Refresh Slot Availability");
        checkAvailBtn.setMaximumSize(new Dimension(Integer.MAX_VALUE, 40));
        checkAvailBtn.setAlignmentX(Component.LEFT_ALIGNMENT);
        checkAvailBtn.addActionListener(e -> refreshAvailableSlots());

        rightCard.add(previewHeading);
        rightCard.add(Box.createVerticalStrut(12));
        rightCard.add(courtImagePreview);
        rightCard.add(Box.createVerticalStrut(12));
        rightCard.add(courtMetaLabel);
        rightCard.add(Box.createVerticalStrut(12));
        rightCard.add(selectedSlotLabel);
        rightCard.add(Box.createVerticalStrut(14));
        rightCard.add(priceBox);
        rightCard.add(Box.createVerticalGlue());
        rightCard.add(checkAvailBtn);
        rightCard.add(Box.createVerticalStrut(10));
        rightCard.add(confirmBtn);

        add(leftCard, BorderLayout.CENTER);
        add(rightCard, BorderLayout.EAST);
    }

    private JPanel wrapLabeledField(String label, JComponent field) {
        JPanel p = new JPanel(new BorderLayout(0, 5));
        p.setOpaque(false);
        JLabel lbl = new JLabel(label);
        lbl.setFont(UITheme.FONT_SMALL_BOLD);
        lbl.setForeground(UITheme.TEXT_PRIMARY);
        p.add(lbl, BorderLayout.NORTH);
        p.add(field, BorderLayout.CENTER);
        return p;
    }

    public void preselectCourt(Court court) {
        if (court == null) return;
        sportCombo.setSelectedItem(court.getSportType());
        loadCourtsForSelectedSport();
        for (int i = 0; i < courtCombo.getItemCount(); i++) {
            Court item = courtCombo.getItemAt(i);
            if (item.getCourtId() == court.getCourtId()) {
                courtCombo.setSelectedIndex(i);
                break;
            }
        }
        refreshAvailableSlots();
    }

    public void loadCourtsForSelectedSport() {
        String sport = (String) sportCombo.getSelectedItem();
        courtCombo.removeAllItems();
        try {
            List<Court> courts = courtDAO.getAvailableCourtsBySport(sport);
            for (Court c : courts) {
                courtCombo.addItem(c);
            }
            updateCourtPreview();
            refreshAvailableSlots();
        } catch (SQLException ex) {
            UITheme.showError(this, "Error loading available courts: " + ex.getMessage());
        }
    }

    private void updateCourtPreview() {
        Court c = (Court) courtCombo.getSelectedItem();
        if (c == null) {
            courtImagePreview.setIcon(UITheme.loadScaledImage(null, 296, 155, (String) sportCombo.getSelectedItem()));
            courtMetaLabel.setText("No available courts for selected sport.");
            priceValueLabel.setText("₹0.00");
            return;
        }
        courtImagePreview.setIcon(UITheme.loadScaledImage(c.getImagePath(), 296, 155, c.getSportType()));
        courtMetaLabel.setText("<html><b>" + c.getCourtNumber() + " • " + c.getCourtName() + "</b><br>"
                + "Surface: " + c.getCourtType() + "<br>"
                + "Status: <font color='#109E59'>" + c.getAvailabilityStatus() + "</font></html>");
        priceValueLabel.setText("₹" + c.getPricePerHour());
    }

    private LocalDate getSelectedLocalDate() {
        Date d = (Date) dateSpinner.getValue();
        return d.toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
    }

    public void refreshAvailableSlots() {
        slotGridPanel.removeAll();
        slotButtons.clear();
        selectedTimeSlot = null;
        selectedSlotLabel.setText("Selected Slot: None");

        Court selectedCourt = (Court) courtCombo.getSelectedItem();
        LocalDate date = getSelectedLocalDate();

        Set<String> booked = Collections.emptySet();
        if (selectedCourt != null) {
            try {
                booked = bookingDAO.getBookedTimeSlots(selectedCourt.getCourtId(), date);
            } catch (SQLException ex) {
                UITheme.showError(this, "Failed to check time slot availability: " + ex.getMessage());
            }
        }

        ButtonGroup group = new ButtonGroup();
        for (String slot : BookingDAO.STANDARD_TIME_SLOTS) {
            boolean isBooked = booked.contains(slot);
            JToggleButton btn = new JToggleButton(isBooked ? slot + " (Booked)" : slot);
            btn.setFont(UITheme.FONT_SMALL_BOLD);
            btn.setFocusPainted(false);
            btn.setPreferredSize(new Dimension(145, 44));
            btn.setCursor(Cursor.getPredefinedCursor(isBooked ? Cursor.DEFAULT_CURSOR : Cursor.HAND_CURSOR));

            if (isBooked || selectedCourt == null) {
                btn.setEnabled(false);
                btn.setBackground(new Color(252, 232, 232));
                btn.setForeground(UITheme.DANGER_RED);
                btn.setBorder(BorderFactory.createLineBorder(new Color(235, 180, 180)));
            } else {
                btn.setBackground(UITheme.MINT_SOFT);
                btn.setForeground(UITheme.DARK_BLUE);
                btn.setBorder(BorderFactory.createLineBorder(UITheme.EMERALD_GREEN));
                btn.addActionListener(e -> {
                    selectedTimeSlot = slot;
                    selectedSlotLabel.setText("Selected Slot: " + date + "  |  " + slot);
                    for (JToggleButton b : slotButtons) {
                        if (b.isEnabled()) {
                            b.setBackground(b.isSelected() ? UITheme.EMERALD_GREEN : UITheme.MINT_SOFT);
                            b.setForeground(b.isSelected() ? UITheme.PURE_WHITE : UITheme.DARK_BLUE);
                        }
                    }
                });
                group.add(btn);
            }
            slotButtons.add(btn);
            slotGridPanel.add(btn);
        }

        slotGridPanel.revalidate();
        slotGridPanel.repaint();
    }

    private void confirmBooking() {
        Court selectedCourt = (Court) courtCombo.getSelectedItem();
        if (selectedCourt == null) {
            UITheme.showError(this, "Please select an available court.");
            return;
        }

        LocalDate date = getSelectedLocalDate();
        if (!ValidationUtil.isBookableDate(date)) {
            UITheme.showError(this, "Booking date must be between today and 60 days ahead.");
            return;
        }

        if (selectedTimeSlot == null) {
            UITheme.showError(this, "Please select an available time slot.");
            return;
        }

        try {
            if (!bookingDAO.isSlotAvailable(selectedCourt.getCourtId(), date, selectedTimeSlot)) {
                UITheme.showError(this, "Sorry! That slot was just booked by another member. Refreshing slots.");
                refreshAvailableSlots();
                return;
            }
        } catch (SQLException ex) {
            UITheme.showError(this, "Error verifying slot availability: " + ex.getMessage());
            return;
        }

        Window owner = SwingUtilities.getWindowAncestor(this);
        Payment paymentDialog = new Payment(
                owner, currentUser, selectedCourt, date, selectedTimeSlot, notesField.getText()
        );
        paymentDialog.setVisible(true);

        if (paymentDialog.getConfirmedBooking() != null) {
            notesField.setText("");
            refreshAvailableSlots();
            if (onBookingCompleted != null) {
                onBookingCompleted.run();
            }
        }
    }
}
