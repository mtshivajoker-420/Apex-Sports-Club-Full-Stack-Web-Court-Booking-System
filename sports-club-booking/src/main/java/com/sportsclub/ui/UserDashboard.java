package com.sportsclub.ui;

import com.sportsclub.dao.BookingDAO;
import com.sportsclub.dao.CourtDAO;
import com.sportsclub.model.Booking;
import com.sportsclub.model.Court;
import com.sportsclub.model.User;
import com.sportsclub.util.UITheme;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import java.awt.*;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;

/**
 * Member Dashboard with navigation bar, Badminton/Tennis sections, live court browser,
 * booking flow, and booking history.
 */
public class UserDashboard extends JFrame {

    private final User currentUser;
    private final CourtDAO courtDAO = new CourtDAO();
    private final BookingDAO bookingDAO = new BookingDAO();

    private JTabbedPane tabs;
    private CourtManagement courtManagementPanel;
    private CourtBooking courtBookingPanel;
    private BookingHistory bookingHistoryPanel;

    private JLabel availableCountLbl;
    private JLabel upcomingCountLbl;
    private JLabel totalBookingsCountLbl;

    public UserDashboard(User currentUser) {
        this.currentUser = currentUser;
        initUI();
        refreshSummaryMetrics();
    }

    private void initUI() {
        setTitle("Apex Sports Club - Member Dashboard (" + currentUser.getFullName() + ")");
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        setSize(1220, 780);
        setMinimumSize(new Dimension(1040, 680));
        setLocationRelativeTo(null);

        JPanel root = new JPanel(new BorderLayout());
        root.setBackground(UITheme.BG_CANVAS);
        root.add(buildTopNavbar(), BorderLayout.NORTH);

        tabs = new JTabbedPane();
        tabs.setFont(UITheme.FONT_BODY_BOLD);
        tabs.setBackground(UITheme.PURE_WHITE);
        tabs.setForeground(UITheme.DARK_BLUE);

        courtManagementPanel = new CourtManagement(false, court -> {
            courtBookingPanel.preselectCourt(court);
            tabs.setSelectedComponent(courtBookingPanel);
        });

        bookingHistoryPanel = new BookingHistory(currentUser);

        courtBookingPanel = new CourtBooking(currentUser, () -> {
            bookingHistoryPanel.refreshBookings();
            refreshSummaryMetrics();
            tabs.setSelectedComponent(bookingHistoryPanel);
        });

        tabs.addTab("  Dashboard Overview  ", buildOverviewPanel());
        tabs.addTab("  Available Courts  ", courtManagementPanel);
        tabs.addTab("  Book a Court  ", courtBookingPanel);
        tabs.addTab("  My Bookings & History  ", bookingHistoryPanel);

        tabs.addChangeListener(e -> {
            Component sel = tabs.getSelectedComponent();
            if (sel == courtManagementPanel) {
                courtManagementPanel.refreshCourts();
            } else if (sel == bookingHistoryPanel) {
                bookingHistoryPanel.refreshBookings();
            } else if (sel == courtBookingPanel) {
                courtBookingPanel.refreshAvailableSlots();
            } else {
                refreshSummaryMetrics();
            }
        });

        root.add(tabs, BorderLayout.CENTER);
        setContentPane(root);
    }

    private JPanel buildTopNavbar() {
        JPanel nav = new JPanel(new BorderLayout());
        nav.setBackground(UITheme.DARK_BLUE);
        nav.setBorder(new EmptyBorder(12, 24, 12, 24));

        JPanel left = new JPanel(new FlowLayout(FlowLayout.LEFT, 12, 0));
        left.setOpaque(false);
        left.add(new JLabel(UITheme.createClubBadgeIcon(36)));

        JPanel welcome = new JPanel(new GridLayout(2, 1));
        welcome.setOpaque(false);
        JLabel title = new JLabel("Welcome back, " + currentUser.getFullName() + "!");
        title.setFont(UITheme.FONT_SUBTITLE);
        title.setForeground(UITheme.PURE_WHITE);
        JLabel sub = new JLabel("Member ID: @" + currentUser.getUsername() + "  •  " + currentUser.getEmail());
        sub.setFont(UITheme.FONT_SMALL);
        sub.setForeground(new Color(175, 224, 198));
        welcome.add(title);
        welcome.add(sub);
        left.add(welcome);

        JPanel right = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 0));
        right.setOpaque(false);

        JButton quickBookBtn = UITheme.createPrimaryButton("+ Quick Book Court");
        quickBookBtn.addActionListener(e -> tabs.setSelectedComponent(courtBookingPanel));

        JButton logoutBtn = UITheme.createDangerButton("Logout");
        logoutBtn.addActionListener(e -> {
            dispose();
            new Login(false).setVisible(true);
        });

        right.add(quickBookBtn);
        right.add(logoutBtn);

        nav.add(left, BorderLayout.WEST);
        nav.add(right, BorderLayout.EAST);
        return nav;
    }

    private JPanel buildOverviewPanel() {
        JPanel panel = new JPanel(new BorderLayout(0, 18));
        panel.setBackground(UITheme.BG_CANVAS);
        panel.setBorder(new EmptyBorder(20, 24, 20, 24));

        // Top KPI Row
        JPanel kpiRow = new JPanel(new GridLayout(1, 3, 18, 0));
        kpiRow.setOpaque(false);

        availableCountLbl = new JLabel("0");
        upcomingCountLbl = new JLabel("0");
        totalBookingsCountLbl = new JLabel("0");

        kpiRow.add(createMetricCard("Available Courts Now", availableCountLbl, UITheme.EMERALD_GREEN));
        kpiRow.add(createMetricCard("Your Upcoming Sessions", upcomingCountLbl, UITheme.DARK_BLUE));
        kpiRow.add(createMetricCard("Your Total Bookings", totalBookingsCountLbl, UITheme.NAVY_BLUE));

        // Badminton & Tennis Feature Sections
        JPanel sportSections = new JPanel(new GridLayout(1, 2, 20, 0));
        sportSections.setOpaque(false);

        sportSections.add(createSportSectionCard(
                "Badminton Courts Section",
                "/images/badminton_court.jpg",
                "BADMINTON",
                "Indoor synthetic mat and sprung maple courts engineered for fast-paced singles & doubles.",
                "Explore Badminton Courts",
                () -> {
                    courtManagementPanel.setSportFilter("BADMINTON");
                    tabs.setSelectedComponent(courtManagementPanel);
                }
        ));

        sportSections.add(createSportSectionCard(
                "Tennis Courts Section",
                "/images/tennis_court.jpg",
                "TENNIS",
                "ITF hard courts, clay-hybrid courts, and climate-controlled indoor tennis arenas.",
                "Explore Tennis Courts",
                () -> {
                    courtManagementPanel.setSportFilter("TENNIS");
                    tabs.setSelectedComponent(courtManagementPanel);
                }
        ));

        // Bottom quick-action strip
        JPanel actionStrip = UITheme.createCardPanel();
        actionStrip.setLayout(new BorderLayout());
        JLabel stripText = new JLabel("Need to review your upcoming matches, check booking status, or cancel a reservation?");
        stripText.setFont(UITheme.FONT_BODY_BOLD);
        stripText.setForeground(UITheme.DARK_BLUE);

        JPanel stripBtns = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 0));
        stripBtns.setOpaque(false);
        JButton myBookingsBtn = UITheme.createNavyButton("Open My Bookings");
        myBookingsBtn.addActionListener(e -> tabs.setSelectedComponent(bookingHistoryPanel));
        JButton bookNowBtn = UITheme.createPrimaryButton("Book a Court Now");
        bookNowBtn.addActionListener(e -> tabs.setSelectedComponent(courtBookingPanel));
        stripBtns.add(myBookingsBtn);
        stripBtns.add(bookNowBtn);

        actionStrip.add(stripText, BorderLayout.WEST);
        actionStrip.add(stripBtns, BorderLayout.EAST);

        panel.add(kpiRow, BorderLayout.NORTH);
        panel.add(sportSections, BorderLayout.CENTER);
        panel.add(actionStrip, BorderLayout.SOUTH);
        return panel;
    }

    private JPanel createMetricCard(String label, JLabel valueLabel, Color accent) {
        JPanel card = UITheme.createCardPanel();
        card.setLayout(new BorderLayout(0, 6));
        card.setBorder(BorderFactory.createCompoundBorder(
                BorderFactory.createMatteBorder(0, 5, 0, 0, accent),
                new EmptyBorder(16, 20, 16, 20)
        ));
        JLabel lbl = new JLabel(label);
        lbl.setFont(UITheme.FONT_SMALL_BOLD);
        lbl.setForeground(UITheme.TEXT_MUTED);
        valueLabel.setFont(new Font("SansSerif", Font.BOLD, 30));
        valueLabel.setForeground(accent);
        card.add(lbl, BorderLayout.NORTH);
        card.add(valueLabel, BorderLayout.CENTER);
        return card;
    }

    private JPanel createSportSectionCard(String heading, String imgPath, String sport,
                                          String description, String buttonText, Runnable action) {
        JPanel card = UITheme.createCardPanel();
        card.setLayout(new BorderLayout(0, 14));

        JLabel img = new JLabel(UITheme.loadScaledImage(imgPath, 490, 220, sport));
        img.setHorizontalAlignment(SwingConstants.CENTER);
        img.setBorder(BorderFactory.createLineBorder(UITheme.BORDER_LIGHT));

        JPanel content = new JPanel(new BorderLayout(0, 10));
        content.setOpaque(false);

        JLabel title = new JLabel(heading);
        title.setFont(UITheme.FONT_TITLE);
        title.setForeground(UITheme.DARK_BLUE);

        JLabel desc = new JLabel("<html><body style='width:420px;'>" + description + "</body></html>");
        desc.setFont(UITheme.FONT_BODY);
        desc.setForeground(UITheme.TEXT_MUTED);

        JButton btn = UITheme.createPrimaryButton(buttonText);
        btn.addActionListener(e -> action.run());

        JPanel bottom = new JPanel(new FlowLayout(FlowLayout.LEFT, 0, 0));
        bottom.setOpaque(false);
        bottom.add(btn);

        content.add(title, BorderLayout.NORTH);
        content.add(desc, BorderLayout.CENTER);
        content.add(bottom, BorderLayout.SOUTH);

        card.add(img, BorderLayout.NORTH);
        card.add(content, BorderLayout.CENTER);
        return card;
    }

    private void refreshSummaryMetrics() {
        try {
            List<Court> availableCourts = courtDAO.getAvailableCourts();
            List<Booking> userBookings = bookingDAO.getBookingsByUser(currentUser.getUserId());
            LocalDate today = LocalDate.now();

            long upcoming = userBookings.stream()
                    .filter(b -> !b.getBookingDate().toLocalDate().isBefore(today))
                    .filter(b -> !"CANCELLED".equalsIgnoreCase(b.getBookingStatus())
                              && !"REJECTED".equalsIgnoreCase(b.getBookingStatus()))
                    .count();

            availableCountLbl.setText(String.valueOf(availableCourts.size()));
            upcomingCountLbl.setText(String.valueOf(upcoming));
            totalBookingsCountLbl.setText(String.valueOf(userBookings.size()));
        } catch (SQLException ex) {
            UITheme.showError(this, "Error refreshing dashboard summary: " + ex.getMessage());
        }
    }
}
