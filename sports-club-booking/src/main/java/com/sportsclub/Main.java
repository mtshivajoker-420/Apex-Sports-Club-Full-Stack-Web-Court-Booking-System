package com.sportsclub;

import com.sportsclub.db.DatabaseConnection;
import com.sportsclub.ui.Login;
import com.sportsclub.ui.Register;
import com.sportsclub.util.UITheme;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import java.awt.*;
import java.awt.image.BufferedImage;

/**
 * Application entry point and Home Welcome Screen for Apex Sports Club.
 */
public class Main {

    public static void main(String[] args) {
        UITheme.initLookAndFeel();
        SwingUtilities.invokeLater(() -> {
            HomeFrame home = new HomeFrame();
            home.setVisible(true);
            checkDatabaseAsync(home);
        });
    }

    private static void checkDatabaseAsync(Component parent) {
        SwingWorker<Boolean, Void> worker = new SwingWorker<>() {
            @Override
            protected Boolean doInBackground() {
                return DatabaseConnection.testConnection();
            }

            @Override
            protected void done() {
                try {
                    if (!get()) {
                        JOptionPane.showMessageDialog(
                                parent,
                                "Unable to connect to MySQL database 'sports_club_db'.\n\n"
                                        + "Please ensure MySQL is running, execute database/sports_club_db.sql,\n"
                                        + "and verify credentials in src/main/resources/db.properties.",
                                "Database Connection Warning",
                                JOptionPane.WARNING_MESSAGE
                        );
                    }
                } catch (Exception ignored) {
                }
            }
        };
        worker.execute();
    }

    /**
     * Attractive sports-themed Home Screen with navigation bar and court showcase.
     */
    public static class HomeFrame extends JFrame {

        public HomeFrame() {
            setTitle("Apex Sports Club - Badminton & Tennis Court Booking System");
            setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
            setSize(1160, 740);
            setMinimumSize(new Dimension(980, 650));
            setLocationRelativeTo(null);

            JPanel root = new JPanel(new BorderLayout());
            root.setBackground(UITheme.BG_CANVAS);

            root.add(buildNavbar(), BorderLayout.NORTH);
            root.add(buildContent(), BorderLayout.CENTER);
            root.add(buildFooter(), BorderLayout.SOUTH);

            setContentPane(root);
        }

        private JPanel buildNavbar() {
            JPanel nav = new JPanel(new BorderLayout());
            nav.setBackground(UITheme.DARK_BLUE);
            nav.setBorder(new EmptyBorder(14, 28, 14, 28));

            JPanel brand = new JPanel(new FlowLayout(FlowLayout.LEFT, 12, 0));
            brand.setOpaque(false);
            JLabel logo = new JLabel(UITheme.createClubBadgeIcon(38));
            JPanel titleStack = new JPanel(new GridLayout(2, 1));
            titleStack.setOpaque(false);
            JLabel title = new JLabel("APEX SPORTS CLUB");
            title.setFont(new Font("SansSerif", Font.BOLD, 18));
            title.setForeground(UITheme.PURE_WHITE);
            JLabel subtitle = new JLabel("Badminton & Tennis Court Booking");
            subtitle.setFont(UITheme.FONT_SMALL);
            subtitle.setForeground(new Color(170, 224, 196));
            titleStack.add(title);
            titleStack.add(subtitle);
            brand.add(logo);
            brand.add(titleStack);

            JPanel actions = new JPanel(new FlowLayout(FlowLayout.RIGHT, 12, 0));
            actions.setOpaque(false);

            JButton memberLoginBtn = UITheme.createPrimaryButton("Member Login");
            memberLoginBtn.addActionListener(e -> {
                dispose();
                new Login(false).setVisible(true);
            });

            JButton registerBtn = UITheme.createOutlineButton("Register");
            registerBtn.addActionListener(e -> {
                dispose();
                new Register().setVisible(true);
            });

            JButton adminBtn = UITheme.createStyledButton(
                    "Admin Portal", new Color(33, 74, 114), new Color(45, 95, 145), UITheme.PURE_WHITE);
            adminBtn.addActionListener(e -> {
                dispose();
                new Login(true).setVisible(true);
            });

            actions.add(memberLoginBtn);
            actions.add(registerBtn);
            actions.add(adminBtn);

            nav.add(brand, BorderLayout.WEST);
            nav.add(actions, BorderLayout.EAST);
            return nav;
        }

        private JPanel buildContent() {
            JPanel main = new JPanel(new BorderLayout(0, 22));
            main.setBackground(UITheme.BG_CANVAS);
            main.setBorder(new EmptyBorder(24, 28, 24, 28));

            // Hero Banner with Background Image Overlay
            JPanel heroPanel = new JPanel(new BorderLayout()) {
                private final BufferedImage bg = UITheme.loadBufferedImage("/images/club_hero.jpg");

                @Override
                protected void paintComponent(Graphics g) {
                    super.paintComponent(g);
                    Graphics2D g2 = (Graphics2D) g.create();
                    g2.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
                    if (bg != null) {
                        g2.drawImage(bg, 0, 0, getWidth(), getHeight(), null);
                        GradientPaint overlay = new GradientPaint(
                                0, 0, new Color(15, 41, 66, 225),
                                getWidth(), 0, new Color(16, 158, 89, 140)
                        );
                        g2.setPaint(overlay);
                        g2.fillRect(0, 0, getWidth(), getHeight());
                    } else {
                        GradientPaint gp = new GradientPaint(0, 0, UITheme.DARK_BLUE, getWidth(), getHeight(), UITheme.EMERALD_GREEN);
                        g2.setPaint(gp);
                        g2.fillRect(0, 0, getWidth(), getHeight());
                    }
                    g2.dispose();
                }
            };
            heroPanel.setPreferredSize(new Dimension(1000, 265));
            heroPanel.setBorder(new EmptyBorder(32, 36, 32, 36));

            JPanel heroText = new JPanel();
            heroText.setOpaque(false);
            heroText.setLayout(new BoxLayout(heroText, BoxLayout.Y_AXIS));

            JLabel pill = new JLabel("  CHAMPIONSHIP COURTS  |  INSTANT SLOT RESERVATION  ");
            pill.setOpaque(true);
            pill.setBackground(UITheme.EMERALD_GREEN);
            pill.setForeground(UITheme.PURE_WHITE);
            pill.setFont(UITheme.FONT_SMALL_BOLD);
            pill.setBorder(new EmptyBorder(5, 8, 5, 8));

            JLabel headline = new JLabel("Book Your Court. Play at Your Peak.");
            headline.setFont(new Font("SansSerif", Font.BOLD, 30));
            headline.setForeground(UITheme.PURE_WHITE);

            JLabel desc = new JLabel("<html>Reserve BWF-grade indoor Badminton courts and ITF-certified Tennis courts in real time.<br>"
                    + "Check live slot availability, confirm instant bookings, and manage your club schedule seamlessly.</html>");
            desc.setFont(UITheme.FONT_BODY);
            desc.setForeground(new Color(230, 240, 248));

            JPanel heroCtas = new JPanel(new FlowLayout(FlowLayout.LEFT, 12, 0));
            heroCtas.setOpaque(false);
            heroCtas.setAlignmentX(Component.LEFT_ALIGNMENT);

            JButton bookNowBtn = UITheme.createPrimaryButton("Sign In & Book a Court");
            bookNowBtn.addActionListener(e -> {
                dispose();
                new Login(false).setVisible(true);
            });
            JButton joinNowBtn = UITheme.createOutlineButton("Create Free Member Account");
            joinNowBtn.addActionListener(e -> {
                dispose();
                new Register().setVisible(true);
            });
            heroCtas.add(bookNowBtn);
            heroCtas.add(joinNowBtn);

            pill.setAlignmentX(Component.LEFT_ALIGNMENT);
            headline.setAlignmentX(Component.LEFT_ALIGNMENT);
            desc.setAlignmentX(Component.LEFT_ALIGNMENT);

            heroText.add(pill);
            heroText.add(Box.createVerticalStrut(12));
            heroText.add(headline);
            heroText.add(Box.createVerticalStrut(10));
            heroText.add(desc);
            heroText.add(Box.createVerticalStrut(18));
            heroText.add(heroCtas);

            heroPanel.add(heroText, BorderLayout.WEST);

            // Showcase Cards (Badminton + Tennis + Club Highlights)
            JPanel cardsRow = new JPanel(new GridLayout(1, 2, 22, 0));
            cardsRow.setOpaque(false);
            cardsRow.add(createSportShowcaseCard(
                    "Badminton Arena",
                    "/images/badminton_court.jpg",
                    "BADMINTON",
                    "Indoor BWF-grade synthetic mat and sprung maple courts with glare-free LED lighting.",
                    "Starting at ₹500 / hour"
            ));
            cardsRow.add(createSportShowcaseCard(
                    "Tennis Pavilion",
                    "/images/tennis_court.jpg",
                    "TENNIS",
                    "Championship outdoor hard courts, clay-hybrid courts, and climate-controlled indoor dome.",
                    "Starting at ₹1,000 / hour"
            ));

            main.add(heroPanel, BorderLayout.NORTH);
            main.add(cardsRow, BorderLayout.CENTER);
            return main;
        }

        private JPanel createSportShowcaseCard(String title, String imgPath, String sport,
                                               String description, String priceTag) {
            JPanel card = UITheme.createCardPanel();
            card.setLayout(new BorderLayout(16, 12));

            JLabel imageLabel = new JLabel(UITheme.loadScaledImage(imgPath, 260, 175, sport));
            imageLabel.setBorder(BorderFactory.createLineBorder(UITheme.BORDER_LIGHT, 1));

            JPanel info = new JPanel();
            info.setOpaque(false);
            info.setLayout(new BoxLayout(info, BoxLayout.Y_AXIS));

            JLabel titleLbl = new JLabel(title);
            titleLbl.setFont(UITheme.FONT_TITLE);
            titleLbl.setForeground(UITheme.DARK_BLUE);

            JLabel descLbl = new JLabel("<html><body style='width:220px;'>" + description + "</body></html>");
            descLbl.setFont(UITheme.FONT_BODY);
            descLbl.setForeground(UITheme.TEXT_MUTED);

            JLabel priceLbl = new JLabel(priceTag);
            priceLbl.setFont(UITheme.FONT_SUBTITLE);
            priceLbl.setForeground(UITheme.EMERALD_GREEN);

            JButton exploreBtn = UITheme.createNavyButton("View Availability");
            exploreBtn.addActionListener(e -> {
                dispose();
                new Login(false).setVisible(true);
            });

            info.add(titleLbl);
            info.add(Box.createVerticalStrut(8));
            info.add(descLbl);
            info.add(Box.createVerticalStrut(12));
            info.add(priceLbl);
            info.add(Box.createVerticalGlue());
            info.add(exploreBtn);

            card.add(imageLabel, BorderLayout.WEST);
            card.add(info, BorderLayout.CENTER);
            return card;
        }

        private JPanel buildFooter() {
            JPanel footer = new JPanel(new BorderLayout());
            footer.setBackground(UITheme.PURE_WHITE);
            footer.setBorder(BorderFactory.createCompoundBorder(
                    BorderFactory.createMatteBorder(1, 0, 0, 0, UITheme.BORDER_LIGHT),
                    new EmptyBorder(10, 28, 10, 28)
            ));
            JLabel left = new JLabel("Apex Sports Club  •  Open Daily 06:00 AM - 10:00 PM");
            left.setFont(UITheme.FONT_SMALL);
            left.setForeground(UITheme.TEXT_MUTED);

            JLabel right = new JLabel("Demo Member: alex_morgan / Member@123   |   Admin: admin / Admin@123");
            right.setFont(UITheme.FONT_SMALL_BOLD);
            right.setForeground(UITheme.DARK_BLUE);

            footer.add(left, BorderLayout.WEST);
            footer.add(right, BorderLayout.EAST);
            return footer;
        }
    }
}
