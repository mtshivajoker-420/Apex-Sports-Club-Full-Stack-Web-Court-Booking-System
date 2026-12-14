package com.sportsclub.ui;

import com.sportsclub.dao.CourtDAO;
import com.sportsclub.model.Court;
import com.sportsclub.util.UITheme;
import com.sportsclub.util.ValidationUtil;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import javax.swing.table.DefaultTableModel;
import java.awt.*;
import java.math.BigDecimal;
import java.sql.SQLException;
import java.util.List;
import java.util.function.Consumer;

/**
 * Displays Badminton & Tennis courts with pictures, rates, and availability.
 * In adminMode, also supports Add, Update, and Delete court operations in MySQL.
 */
public class CourtManagement extends JPanel {

    private final CourtDAO courtDAO = new CourtDAO();
    private final boolean adminMode;
    private final Consumer<Court> onBookCourtSelected;

    private JComboBox<String> sportFilterCombo;
    private JComboBox<String> statusFilterCombo;
    private JPanel cardsGridPanel;
    private JTable adminTable;
    private DefaultTableModel adminTableModel;
    private List<Court> currentCourts;

    public CourtManagement(boolean adminMode, Consumer<Court> onBookCourtSelected) {
        this.adminMode = adminMode;
        this.onBookCourtSelected = onBookCourtSelected;
        initUI();
        refreshCourts();
    }

    private void initUI() {
        setLayout(new BorderLayout(0, 16));
        setBackground(UITheme.BG_CANVAS);
        setBorder(new EmptyBorder(18, 22, 18, 22));

        // Top Filter & Action Toolbar
        JPanel toolbar = UITheme.createCardPanel();
        toolbar.setLayout(new BorderLayout(12, 0));

        JPanel filters = new JPanel(new FlowLayout(FlowLayout.LEFT, 12, 0));
        filters.setOpaque(false);

        JLabel title = new JLabel(adminMode ? "Court Inventory Management" : "Badminton & Tennis Courts");
        title.setFont(UITheme.FONT_TITLE);
        title.setForeground(UITheme.DARK_BLUE);

        sportFilterCombo = new JComboBox<>(new String[]{"ALL SPORTS", "BADMINTON", "TENNIS"});
        UITheme.styleInputComponent(sportFilterCombo);
        sportFilterCombo.addActionListener(e -> renderCurrentView());

        statusFilterCombo = new JComboBox<>(new String[]{"ALL STATUS", "AVAILABLE", "MAINTENANCE", "UNAVAILABLE"});
        UITheme.styleInputComponent(statusFilterCombo);
        statusFilterCombo.addActionListener(e -> renderCurrentView());

        JButton refreshBtn = UITheme.createOutlineButton("Refresh");
        refreshBtn.addActionListener(e -> refreshCourts());

        filters.add(title);
        filters.add(Box.createHorizontalStrut(12));
        filters.add(new JLabel("Sport:"));
        filters.add(sportFilterCombo);
        filters.add(new JLabel("Status:"));
        filters.add(statusFilterCombo);
        filters.add(refreshBtn);

        toolbar.add(filters, BorderLayout.WEST);

        if (adminMode) {
            JPanel adminBtns = new JPanel(new FlowLayout(FlowLayout.RIGHT, 8, 0));
            adminBtns.setOpaque(false);

            JButton addBtn = UITheme.createPrimaryButton("+ Add Court");
            addBtn.addActionListener(e -> openCourtDialog(null));

            JButton editBtn = UITheme.createNavyButton("Edit Selected");
            editBtn.addActionListener(e -> editSelectedCourt());

            JButton deleteBtn = UITheme.createDangerButton("Delete Selected");
            deleteBtn.addActionListener(e -> deleteSelectedCourt());

            adminBtns.add(addBtn);
            adminBtns.add(editBtn);
            adminBtns.add(deleteBtn);
            toolbar.add(adminBtns, BorderLayout.EAST);
        }

        add(toolbar, BorderLayout.NORTH);

        if (adminMode) {
            JSplitPane split = new JSplitPane(JSplitPane.VERTICAL_SPLIT);
            split.setResizeWeight(0.55);
            split.setBorder(null);
            split.setBackground(UITheme.BG_CANVAS);

            adminTableModel = new DefaultTableModel(
                    new String[]{"ID", "Court #", "Court Name", "Sport", "Court Type", "Price / Hr", "Status"}, 0
            ) {
                @Override
                public boolean isCellEditable(int row, int column) {
                    return false;
                }
            };
            adminTable = new JTable(adminTableModel);
            UITheme.styleTable(adminTable);
            JScrollPane tableScroll = new JScrollPane(adminTable);
            tableScroll.setBorder(BorderFactory.createLineBorder(UITheme.BORDER_LIGHT));

            cardsGridPanel = new JPanel(new GridLayout(0, 3, 16, 16));
            cardsGridPanel.setBackground(UITheme.BG_CANVAS);
            cardsGridPanel.setBorder(new EmptyBorder(10, 4, 10, 4));
            JScrollPane cardsScroll = new JScrollPane(cardsGridPanel);
            cardsScroll.setBorder(null);
            cardsScroll.getVerticalScrollBar().setUnitIncrement(16);

            split.setTopComponent(tableScroll);
            split.setBottomComponent(cardsScroll);
            add(split, BorderLayout.CENTER);
        } else {
            cardsGridPanel = new JPanel(new GridLayout(0, 3, 18, 18));
            cardsGridPanel.setBackground(UITheme.BG_CANVAS);
            JScrollPane scroll = new JScrollPane(cardsGridPanel);
            scroll.setBorder(null);
            scroll.getVerticalScrollBar().setUnitIncrement(16);
            add(scroll, BorderLayout.CENTER);
        }
    }

    public void setSportFilter(String sport) {
        if ("BADMINTON".equalsIgnoreCase(sport) || "TENNIS".equalsIgnoreCase(sport)) {
            sportFilterCombo.setSelectedItem(sport.toUpperCase());
        } else {
            sportFilterCombo.setSelectedItem("ALL SPORTS");
        }
    }

    public void refreshCourts() {
        try {
            currentCourts = courtDAO.getAllCourts();
            renderCurrentView();
        } catch (SQLException ex) {
            UITheme.showError(this, "Failed to load courts from MySQL: " + ex.getMessage());
        }
    }

    private void renderCurrentView() {
        if (currentCourts == null) return;
        String sportFilter = (String) sportFilterCombo.getSelectedItem();
        String statusFilter = (String) statusFilterCombo.getSelectedItem();

        cardsGridPanel.removeAll();
        if (adminTableModel != null) {
            adminTableModel.setRowCount(0);
        }

        int count = 0;
        for (Court c : currentCourts) {
            if (!"ALL SPORTS".equals(sportFilter) && !c.getSportType().equalsIgnoreCase(sportFilter)) {
                continue;
            }
            if (!"ALL STATUS".equals(statusFilter) && !c.getAvailabilityStatus().equalsIgnoreCase(statusFilter)) {
                continue;
            }
            count++;
            cardsGridPanel.add(buildCourtCard(c));

            if (adminTableModel != null) {
                adminTableModel.addRow(new Object[]{
                        c.getCourtId(),
                        c.getCourtNumber(),
                        c.getCourtName(),
                        c.getSportType(),
                        c.getCourtType(),
                        "₹" + c.getPricePerHour(),
                        c.getAvailabilityStatus()
                });
            }
        }

        if (count == 0) {
            JPanel empty = UITheme.createCardPanel();
            empty.add(new JLabel("No courts match the selected filter criteria."));
            cardsGridPanel.add(empty);
        }

        cardsGridPanel.revalidate();
        cardsGridPanel.repaint();
    }

    private JPanel buildCourtCard(Court court) {
        JPanel card = UITheme.createCardPanel();
        card.setLayout(new BorderLayout(0, 10));

        String imgPath = court.getImagePath();
        if (imgPath == null || imgPath.isBlank()) {
            imgPath = "TENNIS".equalsIgnoreCase(court.getSportType())
                    ? "/images/tennis_court.jpg"
                    : "/images/badminton_court.jpg";
        }
        JLabel photo = new JLabel(UITheme.loadScaledImage(imgPath, 310, 155, court.getSportType()));
        photo.setHorizontalAlignment(SwingConstants.CENTER);
        photo.setBorder(BorderFactory.createLineBorder(UITheme.BORDER_LIGHT, 1));

        JPanel body = new JPanel();
        body.setOpaque(false);
        body.setLayout(new BoxLayout(body, BoxLayout.Y_AXIS));

        JPanel badgeRow = new JPanel(new BorderLayout());
        badgeRow.setOpaque(false);

        JLabel sportBadge = new JLabel(" " + court.getSportType() + " • " + court.getCourtNumber() + " ");
        sportBadge.setOpaque(true);
        sportBadge.setBackground("TENNIS".equalsIgnoreCase(court.getSportType()) ? UITheme.DARK_BLUE : UITheme.EMERALD_GREEN);
        sportBadge.setForeground(UITheme.PURE_WHITE);
        sportBadge.setFont(UITheme.FONT_SMALL_BOLD);
        sportBadge.setBorder(new EmptyBorder(3, 6, 3, 6));

        JLabel statusBadge = new JLabel(court.getAvailabilityStatus());
        statusBadge.setFont(UITheme.FONT_SMALL_BOLD);
        statusBadge.setForeground("AVAILABLE".equalsIgnoreCase(court.getAvailabilityStatus())
                ? UITheme.EMERALD_GREEN
                : ("MAINTENANCE".equalsIgnoreCase(court.getAvailabilityStatus())
                ? UITheme.WARNING_AMBER : UITheme.DANGER_RED));

        badgeRow.add(sportBadge, BorderLayout.WEST);
        badgeRow.add(statusBadge, BorderLayout.EAST);
        badgeRow.setAlignmentX(Component.LEFT_ALIGNMENT);

        JLabel nameLbl = new JLabel(court.getCourtName());
        nameLbl.setFont(UITheme.FONT_SUBTITLE);
        nameLbl.setForeground(UITheme.DARK_BLUE);
        nameLbl.setAlignmentX(Component.LEFT_ALIGNMENT);

        JLabel typeLbl = new JLabel("Surface: " + court.getCourtType());
        typeLbl.setFont(UITheme.FONT_SMALL);
        typeLbl.setForeground(UITheme.TEXT_MUTED);
        typeLbl.setAlignmentX(Component.LEFT_ALIGNMENT);

        String descText = court.getDescription() == null ? "" : court.getDescription();
        JLabel descLbl = new JLabel("<html><body style='width:260px;'>" + descText + "</body></html>");
        descLbl.setFont(UITheme.FONT_SMALL);
        descLbl.setForeground(UITheme.TEXT_PRIMARY);
        descLbl.setAlignmentX(Component.LEFT_ALIGNMENT);

        JPanel bottomRow = new JPanel(new BorderLayout());
        bottomRow.setOpaque(false);
        bottomRow.setAlignmentX(Component.LEFT_ALIGNMENT);

        JLabel priceLbl = new JLabel("₹" + court.getPricePerHour() + " / hour");
        priceLbl.setFont(UITheme.FONT_SUBTITLE);
        priceLbl.setForeground(UITheme.EMERALD_GREEN);
        bottomRow.add(priceLbl, BorderLayout.WEST);

        if (!adminMode && onBookCourtSelected != null) {
            boolean isAvailable = "AVAILABLE".equalsIgnoreCase(court.getAvailabilityStatus());
            JButton bookBtn = isAvailable
                    ? UITheme.createPrimaryButton("Book Court")
                    : UITheme.createOutlineButton("Unavailable");
            bookBtn.setEnabled(isAvailable);
            bookBtn.addActionListener(e -> onBookCourtSelected.accept(court));
            bottomRow.add(bookBtn, BorderLayout.EAST);
        }

        body.add(badgeRow);
        body.add(Box.createVerticalStrut(8));
        body.add(nameLbl);
        body.add(Box.createVerticalStrut(4));
        body.add(typeLbl);
        body.add(Box.createVerticalStrut(6));
        body.add(descLbl);
        body.add(Box.createVerticalStrut(10));
        body.add(bottomRow);

        card.add(photo, BorderLayout.NORTH);
        card.add(body, BorderLayout.CENTER);
        return card;
    }

    private void editSelectedCourt() {
        int row = adminTable.getSelectedRow();
        if (row < 0) {
            UITheme.showError(this, "Please select a court from the table to edit.");
            return;
        }
        int courtId = (int) adminTableModel.getValueAt(row, 0);
        Court target = currentCourts.stream()
                .filter(c -> c.getCourtId() == courtId)
                .findFirst().orElse(null);
        if (target != null) {
            openCourtDialog(target);
        }
    }

    private void deleteSelectedCourt() {
        int row = adminTable.getSelectedRow();
        if (row < 0) {
            UITheme.showError(this, "Please select a court from the table to delete.");
            return;
        }
        int courtId = (int) adminTableModel.getValueAt(row, 0);
        String courtName = String.valueOf(adminTableModel.getValueAt(row, 2));

        int confirm = JOptionPane.showConfirmDialog(
                this,
                "Delete court '" + courtName + "'? All associated bookings will also be removed.",
                "Confirm Delete Court",
                JOptionPane.YES_NO_OPTION,
                JOptionPane.WARNING_MESSAGE
        );
        if (confirm == JOptionPane.YES_OPTION) {
            try {
                if (courtDAO.deleteCourt(courtId)) {
                    UITheme.showSuccess(this, "Court deleted successfully.");
                    refreshCourts();
                }
            } catch (SQLException ex) {
                UITheme.showError(this, "Failed to delete court: " + ex.getMessage());
            }
        }
    }

    private void openCourtDialog(Court existing) {
        boolean isEdit = existing != null;
        JTextField numberField = UITheme.createTextField(15);
        JTextField nameField = UITheme.createTextField(20);
        JComboBox<String> sportCombo = new JComboBox<>(new String[]{"BADMINTON", "TENNIS"});
        JTextField typeField = UITheme.createTextField(20);
        JTextField priceField = UITheme.createTextField(10);
        JComboBox<String> statusCombo = new JComboBox<>(new String[]{"AVAILABLE", "MAINTENANCE", "UNAVAILABLE"});
        JTextField descField = UITheme.createTextField(25);

        if (isEdit) {
            numberField.setText(existing.getCourtNumber());
            nameField.setText(existing.getCourtName());
            sportCombo.setSelectedItem(existing.getSportType());
            typeField.setText(existing.getCourtType());
            priceField.setText(existing.getPricePerHour().toPlainString());
            statusCombo.setSelectedItem(existing.getAvailabilityStatus());
            descField.setText(existing.getDescription() == null ? "" : existing.getDescription());
        }

        JPanel form = new JPanel(new GridLayout(0, 2, 10, 10));
        form.setPreferredSize(new Dimension(450, 280));
        form.add(new JLabel("Court Number (e.g., B-04):")); form.add(numberField);
        form.add(new JLabel("Court Name:")); form.add(nameField);
        form.add(new JLabel("Sport Type:")); form.add(sportCombo);
        form.add(new JLabel("Surface / Court Type:")); form.add(typeField);
        form.add(new JLabel("Price Per Hour (₹):")); form.add(priceField);
        form.add(new JLabel("Availability Status:")); form.add(statusCombo);
        form.add(new JLabel("Description:")); form.add(descField);

        int res = JOptionPane.showConfirmDialog(
                this, form, isEdit ? "Update Court Details" : "Add New Court",
                JOptionPane.OK_CANCEL_OPTION, JOptionPane.PLAIN_MESSAGE
        );
        if (res != JOptionPane.OK_OPTION) return;

        if (ValidationUtil.isBlank(numberField.getText())
                || ValidationUtil.isBlank(nameField.getText())
                || ValidationUtil.isBlank(typeField.getText())
                || !ValidationUtil.isValidPrice(priceField.getText())) {
            UITheme.showError(this, "Please fill all required fields with a valid hourly price.");
            return;
        }

        Court c = isEdit ? existing : new Court();
        c.setCourtNumber(numberField.getText().trim());
        c.setCourtName(nameField.getText().trim());
        c.setSportType((String) sportCombo.getSelectedItem());
        c.setCourtType(typeField.getText().trim());
        c.setPricePerHour(new BigDecimal(priceField.getText().trim()));
        c.setAvailabilityStatus((String) statusCombo.getSelectedItem());
        c.setImagePath("TENNIS".equalsIgnoreCase(c.getSportType())
                ? "/images/tennis_court.jpg"
                : "/images/badminton_court.jpg");
        c.setDescription(descField.getText().trim());

        try {
            boolean saved = isEdit ? courtDAO.updateCourt(c) : courtDAO.addCourt(c);
            if (saved) {
                UITheme.showSuccess(this, isEdit ? "Court updated successfully!" : "New court added successfully!");
                refreshCourts();
            }
        } catch (SQLException ex) {
            UITheme.showError(this, "Database error saving court: " + ex.getMessage());
        }
    }
}
