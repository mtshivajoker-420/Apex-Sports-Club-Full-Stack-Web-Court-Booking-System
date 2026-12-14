package com.sportsclub.ui;

import com.sportsclub.Main;
import com.sportsclub.dao.UserDAO;
import com.sportsclub.util.UITheme;
import com.sportsclub.util.ValidationUtil;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.sql.SQLException;

/**
 * Member registration screen storing validated user profiles securely in MySQL.
 */
public class Register extends JFrame {

    private final UserDAO userDAO = new UserDAO();

    private JTextField fullNameField;
    private JTextField emailField;
    private JTextField phoneField;
    private JTextField usernameField;
    private JPasswordField passwordField;
    private JPasswordField confirmPasswordField;

    public Register() {
        initUI();
    }

    private void initUI() {
        setTitle("Apex Sports Club - Member Registration");
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        setSize(980, 680);
        setMinimumSize(new Dimension(880, 620));
        setLocationRelativeTo(null);

        JPanel root = new JPanel(new GridLayout(1, 2));
        root.add(buildLeftBanner());
        root.add(buildRegistrationForm());
        setContentPane(root);
    }

    private JPanel buildLeftBanner() {
        JPanel panel = new JPanel(new BorderLayout()) {
            private final BufferedImage bg = UITheme.loadBufferedImage("/images/badminton_court.jpg");

            @Override
            protected void paintComponent(Graphics g) {
                super.paintComponent(g);
                Graphics2D g2 = (Graphics2D) g.create();
                if (bg != null) {
                    g2.drawImage(bg, 0, 0, getWidth(), getHeight(), null);
                    g2.setPaint(new GradientPaint(
                            0, 0, new Color(15, 41, 66, 225),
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

        JButton homeBtn = UITheme.createOutlineButton("< Back to Home");
        homeBtn.addActionListener(e -> {
            dispose();
            new Main.HomeFrame().setVisible(true);
        });
        JPanel top = new JPanel(new FlowLayout(FlowLayout.LEFT, 0, 0));
        top.setOpaque(false);
        top.add(homeBtn);

        JPanel body = new JPanel();
        body.setOpaque(false);
        body.setLayout(new BoxLayout(body, BoxLayout.Y_AXIS));

        JLabel title = new JLabel("Join Apex Sports Club");
        title.setFont(UITheme.FONT_HERO);
        title.setForeground(UITheme.PURE_WHITE);

        JLabel info = new JLabel("<html><body style='width:320px;'><br>"
                + "Create your member account to unlock:<br><br>"
                + "• Real-time Badminton &amp; Tennis court availability<br>"
                + "• Instant slot locking with zero double-bookings<br>"
                + "• Digital receipts, booking history &amp; easy cancellations"
                + "</body></html>");
        info.setFont(UITheme.FONT_BODY);
        info.setForeground(new Color(235, 245, 240));

        body.add(Box.createVerticalGlue());
        body.add(title);
        body.add(info);
        body.add(Box.createVerticalGlue());

        panel.add(top, BorderLayout.NORTH);
        panel.add(body, BorderLayout.CENTER);
        return panel;
    }

    private JPanel buildRegistrationForm() {
        JPanel outer = new JPanel(new GridBagLayout());
        outer.setBackground(UITheme.PURE_WHITE);
        outer.setBorder(new EmptyBorder(28, 42, 28, 42));

        JPanel form = new JPanel();
        form.setOpaque(false);
        form.setLayout(new BoxLayout(form, BoxLayout.Y_AXIS));
        form.setPreferredSize(new Dimension(380, 560));

        JLabel heading = new JLabel("Create Member Account");
        heading.setFont(UITheme.FONT_TITLE);
        heading.setForeground(UITheme.DARK_BLUE);
        heading.setAlignmentX(Component.LEFT_ALIGNMENT);

        JLabel sub = new JLabel("All fields are required. Passwords are encrypted with SHA-256 + salt.");
        sub.setFont(UITheme.FONT_SMALL);
        sub.setForeground(UITheme.TEXT_MUTED);
        sub.setAlignmentX(Component.LEFT_ALIGNMENT);

        fullNameField = UITheme.createTextField(22);
        emailField = UITheme.createTextField(22);
        phoneField = UITheme.createTextField(22);
        usernameField = UITheme.createTextField(22);
        passwordField = UITheme.createPasswordField(22);
        confirmPasswordField = UITheme.createPasswordField(22);

        form.add(heading);
        form.add(Box.createVerticalStrut(4));
        form.add(sub);
        form.add(Box.createVerticalStrut(16));

        addField(form, "Full Name", fullNameField);
        addField(form, "Email Address", emailField);
        addField(form, "Phone Number", phoneField);
        addField(form, "Username (4-30 alphanumeric/underscore)", usernameField);
        addField(form, "Password (min 6 characters)", passwordField);
        addField(form, "Confirm Password", confirmPasswordField);

        JButton registerBtn = UITheme.createPrimaryButton("Register Member Account");
        registerBtn.setMaximumSize(new Dimension(Integer.MAX_VALUE, 44));
        registerBtn.setAlignmentX(Component.LEFT_ALIGNMENT);
        registerBtn.addActionListener(e -> handleRegister());
        getRootPane().setDefaultButton(registerBtn);

        JButton loginLinkBtn = new JButton("Already a member? Sign In");
        loginLinkBtn.setFont(UITheme.FONT_SMALL_BOLD);
        loginLinkBtn.setForeground(UITheme.DARK_BLUE);
        loginLinkBtn.setContentAreaFilled(false);
        loginLinkBtn.setBorderPainted(false);
        loginLinkBtn.setFocusPainted(false);
        loginLinkBtn.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        loginLinkBtn.setAlignmentX(Component.LEFT_ALIGNMENT);
        loginLinkBtn.addActionListener(e -> {
            dispose();
            new Login(false).setVisible(true);
        });

        form.add(Box.createVerticalStrut(10));
        form.add(registerBtn);
        form.add(Box.createVerticalStrut(10));
        form.add(loginLinkBtn);

        outer.add(form);
        return outer;
    }

    private void addField(JPanel form, String label, JComponent field) {
        JLabel lbl = new JLabel(label);
        lbl.setFont(UITheme.FONT_SMALL_BOLD);
        lbl.setForeground(UITheme.TEXT_PRIMARY);
        lbl.setAlignmentX(Component.LEFT_ALIGNMENT);

        field.setMaximumSize(new Dimension(Integer.MAX_VALUE, 38));
        field.setAlignmentX(Component.LEFT_ALIGNMENT);

        form.add(lbl);
        form.add(Box.createVerticalStrut(4));
        form.add(field);
        form.add(Box.createVerticalStrut(10));
    }

    private void handleRegister() {
        String fullName = fullNameField.getText().trim();
        String email = emailField.getText().trim();
        String phone = phoneField.getText().trim();
        String username = usernameField.getText().trim();
        String password = new String(passwordField.getPassword());
        String confirm = new String(confirmPasswordField.getPassword());

        if (!ValidationUtil.isValidFullName(fullName)) {
            UITheme.showError(this, "Please enter a valid full name (at least 2 characters).");
            return;
        }
        if (!ValidationUtil.isValidEmail(email)) {
            UITheme.showError(this, "Please enter a valid email address.");
            return;
        }
        if (!ValidationUtil.isValidPhone(phone)) {
            UITheme.showError(this, "Please enter a valid phone number (7-20 digits/symbols).");
            return;
        }
        if (!ValidationUtil.isValidUsername(username)) {
            UITheme.showError(this, "Username must be 4-30 characters (letters, numbers, underscores only).");
            return;
        }
        if (!ValidationUtil.isValidPassword(password)) {
            UITheme.showError(this, "Password must be at least 6 characters long.");
            return;
        }
        if (!password.equals(confirm)) {
            UITheme.showError(this, "Password and Confirm Password do not match.");
            return;
        }

        try {
            if (userDAO.usernameExists(username)) {
                UITheme.showError(this, "Username '" + username + "' is already taken. Choose another.");
                return;
            }
            if (userDAO.emailExists(email)) {
                UITheme.showError(this, "An account with email '" + email + "' already exists.");
                return;
            }

            boolean ok = userDAO.registerUser(fullName, email, phone, username, password);
            if (ok) {
                UITheme.showSuccess(this, "Registration successful! Welcome to Apex Sports Club, " + fullName + ".");
                dispose();
                new Login(false).setVisible(true);
            } else {
                UITheme.showError(this, "Could not complete registration. Please try again.");
            }
        } catch (SQLException ex) {
            UITheme.showError(this, "Database error during registration: " + ex.getMessage());
        }
    }
}
