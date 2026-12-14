package com.sportsclub.ui;

import com.sportsclub.Main;
import com.sportsclub.dao.UserDAO;
import com.sportsclub.model.Admin;
import com.sportsclub.model.User;
import com.sportsclub.util.UITheme;
import com.sportsclub.util.ValidationUtil;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.sql.SQLException;

/**
 * Member and Admin login window with Forgot Password reset support.
 */
public class Login extends JFrame {

    private final UserDAO userDAO = new UserDAO();
    private boolean adminMode;

    private JTextField usernameField;
    private JPasswordField passwordField;
    private JLabel modeBadge;
    private JLabel headingLabel;
    private JButton loginButton;
    private JButton switchModeButton;
    private JButton forgotPasswordButton;
    private JButton registerLinkButton;

    public Login() {
        this(false);
    }

    public Login(boolean adminMode) {
        this.adminMode = adminMode;
        initUI();
    }

    private void initUI() {
        setTitle("Apex Sports Club - Sign In");
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        setSize(960, 610);
        setMinimumSize(new Dimension(860, 560));
        setLocationRelativeTo(null);

        JPanel root = new JPanel(new GridLayout(1, 2));
        root.add(buildHeroLeftPanel());
        root.add(buildFormRightPanel());
        setContentPane(root);
        applyModeLabels();
    }

    private JPanel buildHeroLeftPanel() {
        JPanel panel = new JPanel(new BorderLayout()) {
            private final BufferedImage bg = UITheme.loadBufferedImage("/images/club_hero.jpg");

            @Override
            protected void paintComponent(Graphics g) {
                super.paintComponent(g);
                Graphics2D g2 = (Graphics2D) g.create();
                if (bg != null) {
                    g2.drawImage(bg, 0, 0, getWidth(), getHeight(), null);
                    g2.setPaint(new GradientPaint(
                            0, 0, new Color(15, 41, 66, 220),
                            0, getHeight(), new Color(16, 158, 89, 200)
                    ));
                    g2.fillRect(0, 0, getWidth(), getHeight());
                } else {
                    g2.setPaint(new GradientPaint(0, 0, UITheme.DARK_BLUE, getWidth(), getHeight(), UITheme.EMERALD_GREEN));
                    g2.fillRect(0, 0, getWidth(), getHeight());
                }
                g2.dispose();
            }
        };
        panel.setBorder(new EmptyBorder(36, 36, 36, 36));

        JButton backHome = UITheme.createOutlineButton("< Back to Home");
        backHome.addActionListener(e -> {
            dispose();
            new Main.HomeFrame().setVisible(true);
        });
        JPanel top = new JPanel(new FlowLayout(FlowLayout.LEFT, 0, 0));
        top.setOpaque(false);
        top.add(backHome);

        JPanel center = new JPanel();
        center.setOpaque(false);
        center.setLayout(new BoxLayout(center, BoxLayout.Y_AXIS));

        JLabel iconLbl = new JLabel(UITheme.createClubBadgeIcon(56));
        JLabel clubName = new JLabel("APEX SPORTS CLUB");
        clubName.setFont(UITheme.FONT_HERO);
        clubName.setForeground(UITheme.PURE_WHITE);

        JLabel tagline = new JLabel("<html><body style='width:310px;'>"
                + "Seamless Badminton &amp; Tennis court reservations, instant slot verification, "
                + "and live schedule management.</body></html>");
        tagline.setFont(UITheme.FONT_BODY);
        tagline.setForeground(new Color(225, 240, 235));

        JLabel creds = new JLabel("<html><br><b>Quick Demo Access:</b><br>"
                + "Member: <code>alex_morgan</code> / <code>Member@123</code><br>"
                + "Admin: <code>admin</code> / <code>Admin@123</code></html>");
        creds.setFont(UITheme.FONT_SMALL);
        creds.setForeground(UITheme.PURE_WHITE);

        center.add(Box.createVerticalGlue());
        center.add(iconLbl);
        center.add(Box.createVerticalStrut(14));
        center.add(clubName);
        center.add(Box.createVerticalStrut(10));
        center.add(tagline);
        center.add(Box.createVerticalStrut(16));
        center.add(creds);
        center.add(Box.createVerticalGlue());

        panel.add(top, BorderLayout.NORTH);
        panel.add(center, BorderLayout.CENTER);
        return panel;
    }

    private JPanel buildFormRightPanel() {
        JPanel container = new JPanel(new GridBagLayout());
        container.setBackground(UITheme.PURE_WHITE);
        container.setBorder(new EmptyBorder(36, 44, 36, 44));

        JPanel form = new JPanel();
        form.setOpaque(false);
        form.setLayout(new BoxLayout(form, BoxLayout.Y_AXIS));
        form.setPreferredSize(new Dimension(360, 440));

        modeBadge = new JLabel(" MEMBER PORTAL ");
        modeBadge.setOpaque(true);
        modeBadge.setBackground(UITheme.MINT_SOFT);
        modeBadge.setForeground(UITheme.EMERALD_GREEN);
        modeBadge.setFont(UITheme.FONT_SMALL_BOLD);
        modeBadge.setBorder(new EmptyBorder(4, 10, 4, 10));
        modeBadge.setAlignmentX(Component.LEFT_ALIGNMENT);

        headingLabel = new JLabel("Member Sign In");
        headingLabel.setFont(UITheme.FONT_HERO);
        headingLabel.setForeground(UITheme.DARK_BLUE);
        headingLabel.setAlignmentX(Component.LEFT_ALIGNMENT);

        JLabel sub = new JLabel("Enter your credentials to access your court dashboard.");
        sub.setFont(UITheme.FONT_SMALL);
        sub.setForeground(UITheme.TEXT_MUTED);
        sub.setAlignmentX(Component.LEFT_ALIGNMENT);

        JLabel userLbl = new JLabel("Username");
        userLbl.setFont(UITheme.FONT_BODY_BOLD);
        userLbl.setForeground(UITheme.TEXT_PRIMARY);
        userLbl.setAlignmentX(Component.LEFT_ALIGNMENT);

        usernameField = UITheme.createTextField(22);
        usernameField.setMaximumSize(new Dimension(Integer.MAX_VALUE, 40));
        usernameField.setAlignmentX(Component.LEFT_ALIGNMENT);

        JLabel passLbl = new JLabel("Password");
        passLbl.setFont(UITheme.FONT_BODY_BOLD);
        passLbl.setForeground(UITheme.TEXT_PRIMARY);
        passLbl.setAlignmentX(Component.LEFT_ALIGNMENT);

        passwordField = UITheme.createPasswordField(22);
        passwordField.setMaximumSize(new Dimension(Integer.MAX_VALUE, 40));
        passwordField.setAlignmentX(Component.LEFT_ALIGNMENT);

        loginButton = UITheme.createPrimaryButton("Login to Dashboard");
        loginButton.setMaximumSize(new Dimension(Integer.MAX_VALUE, 44));
        loginButton.setAlignmentX(Component.LEFT_ALIGNMENT);
        loginButton.addActionListener(e -> handleLogin());
        getRootPane().setDefaultButton(loginButton);

        JPanel linksRow = new JPanel(new BorderLayout());
        linksRow.setOpaque(false);
        linksRow.setMaximumSize(new Dimension(Integer.MAX_VALUE, 32));
        linksRow.setAlignmentX(Component.LEFT_ALIGNMENT);

        forgotPasswordButton = createLinkButton("Forgot Password?");
        forgotPasswordButton.addActionListener(e -> openForgotPasswordDialog());

        registerLinkButton = createLinkButton("New Member? Register");
        registerLinkButton.addActionListener(e -> {
            dispose();
            new Register().setVisible(true);
        });

        linksRow.add(forgotPasswordButton, BorderLayout.WEST);
        linksRow.add(registerLinkButton, BorderLayout.EAST);

        switchModeButton = UITheme.createOutlineButton("Switch to Admin Login");
        switchModeButton.setMaximumSize(new Dimension(Integer.MAX_VALUE, 40));
        switchModeButton.setAlignmentX(Component.LEFT_ALIGNMENT);
        switchModeButton.addActionListener(e -> {
            adminMode = !adminMode;
            applyModeLabels();
        });

        form.add(modeBadge);
        form.add(Box.createVerticalStrut(10));
        form.add(headingLabel);
        form.add(Box.createVerticalStrut(4));
        form.add(sub);
        form.add(Box.createVerticalStrut(24));
        form.add(userLbl);
        form.add(Box.createVerticalStrut(6));
        form.add(usernameField);
        form.add(Box.createVerticalStrut(16));
        form.add(passLbl);
        form.add(Box.createVerticalStrut(6));
        form.add(passwordField);
        form.add(Box.createVerticalStrut(12));
        form.add(linksRow);
        form.add(Box.createVerticalStrut(18));
        form.add(loginButton);
        form.add(Box.createVerticalStrut(14));
        form.add(switchModeButton);

        container.add(form);
        return container;
    }

    private JButton createLinkButton(String text) {
        JButton btn = new JButton(text);
        btn.setFont(UITheme.FONT_SMALL_BOLD);
        btn.setForeground(UITheme.EMERALD_GREEN);
        btn.setContentAreaFilled(false);
        btn.setBorderPainted(false);
        btn.setFocusPainted(false);
        btn.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        btn.setBorder(new EmptyBorder(2, 0, 2, 0));
        return btn;
    }

    private void applyModeLabels() {
        if (adminMode) {
            modeBadge.setText(" ADMINISTRATOR PORTAL ");
            modeBadge.setBackground(new Color(230, 238, 248));
            modeBadge.setForeground(UITheme.DARK_BLUE);
            headingLabel.setText("Admin Sign In");
            loginButton.setText("Login as Administrator");
            switchModeButton.setText("Switch to Member Login");
            forgotPasswordButton.setVisible(false);
            registerLinkButton.setVisible(false);
        } else {
            modeBadge.setText(" MEMBER PORTAL ");
            modeBadge.setBackground(UITheme.MINT_SOFT);
            modeBadge.setForeground(UITheme.EMERALD_GREEN);
            headingLabel.setText("Member Sign In");
            loginButton.setText("Login to Dashboard");
            switchModeButton.setText("Switch to Admin Login");
            forgotPasswordButton.setVisible(true);
            registerLinkButton.setVisible(true);
        }
    }

    private void handleLogin() {
        String username = usernameField.getText().trim();
        String password = new String(passwordField.getPassword());

        if (ValidationUtil.isBlank(username) || ValidationUtil.isBlank(password)) {
            UITheme.showError(this, "Please enter both username and password.");
            return;
        }

        try {
            if (adminMode) {
                Admin admin = userDAO.authenticateAdmin(username, password);
                if (admin == null) {
                    UITheme.showError(this, "Invalid administrator username or password.");
                    return;
                }
                dispose();
                new AdminDashboard(admin).setVisible(true);
            } else {
                User user = userDAO.authenticateUser(username, password);
                if (user == null) {
                    UITheme.showError(this, "Invalid member username or password.");
                    return;
                }
                if (!"ACTIVE".equalsIgnoreCase(user.getStatus())) {
                    UITheme.showError(this, "Your account is currently suspended. Please contact club administration.");
                    return;
                }
                dispose();
                new UserDashboard(user).setVisible(true);
            }
        } catch (SQLException ex) {
            UITheme.showError(this, "Database error during login: " + ex.getMessage());
        }
    }

    private void openForgotPasswordDialog() {
        JTextField userField = UITheme.createTextField(20);
        JTextField emailField = UITheme.createTextField(20);
        JPasswordField newPassField = UITheme.createPasswordField(20);
        JPasswordField confirmField = UITheme.createPasswordField(20);

        JPanel panel = new JPanel(new GridLayout(0, 1, 6, 6));
        panel.setPreferredSize(new Dimension(340, 250));
        panel.add(new JLabel("Username:"));
        panel.add(userField);
        panel.add(new JLabel("Registered Email Address:"));
        panel.add(emailField);
        panel.add(new JLabel("New Password (min 6 characters):"));
        panel.add(newPassField);
        panel.add(new JLabel("Confirm New Password:"));
        panel.add(confirmField);

        int option = JOptionPane.showConfirmDialog(
                this, panel, "Reset Member Password",
                JOptionPane.OK_CANCEL_OPTION, JOptionPane.PLAIN_MESSAGE
        );

        if (option == JOptionPane.OK_OPTION) {
            String uname = userField.getText().trim();
            String email = emailField.getText().trim();
            String p1 = new String(newPassField.getPassword());
            String p2 = new String(confirmField.getPassword());

            if (!ValidationUtil.isValidUsername(uname) || !ValidationUtil.isValidEmail(email)) {
                UITheme.showError(this, "Please provide a valid username and registered email address.");
                return;
            }
            if (!ValidationUtil.isValidPassword(p1)) {
                UITheme.showError(this, "New password must be at least 6 characters long.");
                return;
            }
            if (!p1.equals(p2)) {
                UITheme.showError(this, "Passwords do not match.");
                return;
            }

            try {
                boolean updated = userDAO.resetPassword(uname, email, p1);
                if (updated) {
                    UITheme.showSuccess(this, "Password reset successfully! You can now log in with your new password.");
                } else {
                    UITheme.showError(this, "No matching member found with that username and email.");
                }
            } catch (SQLException ex) {
                UITheme.showError(this, "Database error resetting password: " + ex.getMessage());
            }
        }
    }
}
