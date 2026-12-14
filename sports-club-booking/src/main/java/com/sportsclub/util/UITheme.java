package com.sportsclub.util;

import javax.imageio.ImageIO;
import javax.swing.*;
import javax.swing.border.Border;
import javax.swing.border.CompoundBorder;
import javax.swing.border.EmptyBorder;
import javax.swing.border.LineBorder;
import javax.swing.table.DefaultTableCellRenderer;
import javax.swing.table.JTableHeader;
import java.awt.*;
import java.awt.event.MouseAdapter;
import java.awt.event.MouseEvent;
import java.awt.geom.RoundRectangle2D;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.InputStream;

/**
 * Unified Green, White, and Dark Blue design system for Apex Sports Club.
 */
public final class UITheme {

    // Core Brand Palette: Green, White, Dark Blue
    public static final Color DARK_BLUE       = new Color(15, 41, 66);     // #0F2942
    public static final Color NAVY_BLUE       = new Color(24, 58, 92);     // #183A5C
    public static final Color EMERALD_GREEN   = new Color(16, 158, 89);    // #109E59
    public static final Color GREEN_HOVER     = new Color(12, 132, 74);    // #0C844A
    public static final Color MINT_SOFT       = new Color(232, 248, 240);  // #E8F8F0
    public static final Color PURE_WHITE      = Color.WHITE;
    public static final Color BG_CANVAS       = new Color(244, 247, 250);  // #F4F7FA
    public static final Color BORDER_LIGHT    = new Color(218, 226, 235);  // #DAE2EB
    public static final Color TEXT_PRIMARY    = new Color(18, 36, 56);     // #122438
    public static final Color TEXT_MUTED      = new Color(92, 110, 128);   // #5C6E80
    public static final Color DANGER_RED      = new Color(214, 58, 58);    // #D63A3A
    public static final Color WARNING_AMBER   = new Color(217, 130, 18);   // #D98212
    public static final Color INFO_BLUE       = new Color(34, 116, 189);   // #2274BD

    // Typography
    public static final Font FONT_HERO        = new Font("SansSerif", Font.BOLD, 28);
    public static final Font FONT_TITLE       = new Font("SansSerif", Font.BOLD, 21);
    public static final Font FONT_SUBTITLE    = new Font("SansSerif", Font.BOLD, 16);
    public static final Font FONT_BODY        = new Font("SansSerif", Font.PLAIN, 14);
    public static final Font FONT_BODY_BOLD   = new Font("SansSerif", Font.BOLD, 14);
    public static final Font FONT_SMALL       = new Font("SansSerif", Font.PLAIN, 12);
    public static final Font FONT_SMALL_BOLD  = new Font("SansSerif", Font.BOLD, 12);

    private UITheme() {
    }

    public static void initLookAndFeel() {
        try {
            UIManager.setLookAndFeel(UIManager.getSystemLookAndFeelClassName());
        } catch (Exception ignored) {
        }
        UIManager.put("OptionPane.messageFont", FONT_BODY);
        UIManager.put("OptionPane.buttonFont", FONT_BODY_BOLD);
    }

    public static JButton createPrimaryButton(String text) {
        return createStyledButton(text, EMERALD_GREEN, GREEN_HOVER, PURE_WHITE);
    }

    public static JButton createNavyButton(String text) {
        return createStyledButton(text, DARK_BLUE, NAVY_BLUE, PURE_WHITE);
    }

    public static JButton createDangerButton(String text) {
        return createStyledButton(text, DANGER_RED, new Color(184, 42, 42), PURE_WHITE);
    }

    public static JButton createOutlineButton(String text) {
        JButton btn = new JButton(text);
        btn.setFont(FONT_BODY_BOLD);
        btn.setForeground(DARK_BLUE);
        btn.setBackground(PURE_WHITE);
        btn.setFocusPainted(false);
        btn.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        btn.setBorder(new CompoundBorder(new LineBorder(BORDER_LIGHT, 1, true), new EmptyBorder(9, 18, 9, 18)));
        btn.addMouseListener(new MouseAdapter() {
            @Override
            public void mouseEntered(MouseEvent e) {
                btn.setBackground(MINT_SOFT);
            }

            @Override
            public void mouseExited(MouseEvent e) {
                btn.setBackground(PURE_WHITE);
            }
        });
        return btn;
    }

    public static JButton createStyledButton(String text, Color bg, Color hoverBg, Color fg) {
        JButton btn = new JButton(text) {
            @Override
            protected void paintComponent(Graphics g) {
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                g2.setColor(getModel().isRollover() ? hoverBg : bg);
                g2.fill(new RoundRectangle2D.Double(0, 0, getWidth(), getHeight(), 10, 10));
                g2.dispose();
                super.paintComponent(g);
            }
        };
        btn.setFont(FONT_BODY_BOLD);
        btn.setForeground(fg);
        btn.setContentAreaFilled(false);
        btn.setBorderPainted(false);
        btn.setFocusPainted(false);
        btn.setOpaque(false);
        btn.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        btn.setBorder(new EmptyBorder(10, 20, 10, 20));
        return btn;
    }

    public static JTextField createTextField(int columns) {
        JTextField field = new JTextField(columns);
        styleInputComponent(field);
        return field;
    }

    public static JPasswordField createPasswordField(int columns) {
        JPasswordField field = new JPasswordField(columns);
        styleInputComponent(field);
        return field;
    }

    public static void styleInputComponent(JComponent comp) {
        comp.setFont(FONT_BODY);
        comp.setForeground(TEXT_PRIMARY);
        comp.setBackground(PURE_WHITE);
        comp.setBorder(new CompoundBorder(
                new LineBorder(BORDER_LIGHT, 1, true),
                new EmptyBorder(8, 12, 8, 12)
        ));
    }

    public static Border createCardBorder() {
        return new CompoundBorder(
                new LineBorder(BORDER_LIGHT, 1, true),
                new EmptyBorder(18, 20, 18, 20)
        );
    }

    public static JPanel createCardPanel() {
        JPanel card = new JPanel();
        card.setBackground(PURE_WHITE);
        card.setBorder(createCardBorder());
        return card;
    }

    public static void styleTable(JTable table) {
        table.setFont(FONT_BODY);
        table.setRowHeight(36);
        table.setGridColor(new Color(235, 240, 245));
        table.setSelectionBackground(MINT_SOFT);
        table.setSelectionForeground(DARK_BLUE);
        table.setShowVerticalLines(false);
        table.setFillsViewportHeight(true);

        JTableHeader header = table.getTableHeader();
        header.setFont(FONT_SMALL_BOLD);
        header.setBackground(DARK_BLUE);
        header.setForeground(PURE_WHITE);
        header.setPreferredSize(new Dimension(header.getWidth(), 38));
        header.setReorderingAllowed(false);

        DefaultTableCellRenderer cellRenderer = new DefaultTableCellRenderer() {
            @Override
            public Component getTableCellRendererComponent(JTable t, Object value, boolean isSelected,
                                                           boolean hasFocus, int row, int column) {
                Component c = super.getTableCellRendererComponent(t, value, isSelected, hasFocus, row, column);
                if (!isSelected) {
                    c.setBackground(row % 2 == 0 ? PURE_WHITE : new Color(249, 251, 253));
                }
                setBorder(new EmptyBorder(0, 10, 0, 10));
                String text = value == null ? "" : value.toString().toUpperCase();
                if ("AVAILABLE".equals(text) || "APPROVED".equals(text) || "CONFIRMED".equals(text) || "PAID".equals(text) || "ACTIVE".equals(text)) {
                    c.setForeground(EMERALD_GREEN);
                    setFont(FONT_SMALL_BOLD);
                } else if ("PENDING".equals(text) || "MAINTENANCE".equals(text)) {
                    c.setForeground(WARNING_AMBER);
                    setFont(FONT_SMALL_BOLD);
                } else if ("CANCELLED".equals(text) || "REJECTED".equals(text) || "UNAVAILABLE".equals(text) || "SUSPENDED".equals(text) || "REFUNDED".equals(text)) {
                    c.setForeground(DANGER_RED);
                    setFont(FONT_SMALL_BOLD);
                } else {
                    c.setForeground(TEXT_PRIMARY);
                    setFont(FONT_BODY);
                }
                return c;
            }
        };
        for (int i = 0; i < table.getColumnCount(); i++) {
            table.getColumnModel().getColumn(i).setCellRenderer(cellRenderer);
        }
    }

    /**
     * Loads and scales an image from classpath resources or local disk, with a clean vector fallback.
     */
    public static ImageIcon loadScaledImage(String resourcePath, int width, int height, String fallbackSport) {
        BufferedImage raw = loadBufferedImage(resourcePath);
        if (raw == null) {
            raw = createFallbackCourtGraphic(width, height, fallbackSport);
        }
        BufferedImage scaled = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D g2 = scaled.createGraphics();
        g2.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g2.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g2.drawImage(raw, 0, 0, width, height, null);
        g2.dispose();
        return new ImageIcon(scaled);
    }

    public static BufferedImage loadBufferedImage(String resourcePath) {
        if (resourcePath == null || resourcePath.isBlank()) {
            return null;
        }
        String normalized = resourcePath.startsWith("/") ? resourcePath : "/" + resourcePath;
        try (InputStream is = UITheme.class.getResourceAsStream(normalized)) {
            if (is != null) {
                return ImageIO.read(is);
            }
        } catch (Exception ignored) {
        }
        // Filesystem fallback when running directly from IDE root
        String[] candidates = {
                "src/main/resources" + normalized,
                "resources" + normalized,
                normalized.substring(1)
        };
        for (String path : candidates) {
            File f = new File(path);
            if (f.exists() && f.isFile()) {
                try {
                    return ImageIO.read(f);
                } catch (Exception ignored) {
                }
            }
        }
        return null;
    }

    private static BufferedImage createFallbackCourtGraphic(int w, int h, String sport) {
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g2 = img.createGraphics();
        g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

        boolean isTennis = "TENNIS".equalsIgnoreCase(sport);
        GradientPaint gp = isTennis
                ? new GradientPaint(0, 0, DARK_BLUE, w, h, EMERALD_GREEN)
                : new GradientPaint(0, 0, EMERALD_GREEN, w, h, DARK_BLUE);
        g2.setPaint(gp);
        g2.fillRect(0, 0, w, h);

        g2.setColor(new Color(255, 255, 255, 190));
        g2.setStroke(new BasicStroke(3f));
        int pad = Math.min(w, h) / 6;
        g2.drawRect(pad, pad, w - 2 * pad, h - 2 * pad);
        g2.drawLine(w / 2, pad, w / 2, h - pad);
        g2.drawLine(pad, h / 2, w - pad, h / 2);

        g2.setFont(FONT_SUBTITLE);
        g2.setColor(PURE_WHITE);
        String label = isTennis ? "TENNIS COURT" : "BADMINTON COURT";
        FontMetrics fm = g2.getFontMetrics();
        g2.drawString(label, (w - fm.stringWidth(label)) / 2, h - 18);
        g2.dispose();
        return img;
    }

    /**
     * Draws a crisp circular brand badge icon for navigation headers.
     */
    public static Icon createClubBadgeIcon(int size) {
        BufferedImage img = new BufferedImage(size, size, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g2 = img.createGraphics();
        g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g2.setColor(EMERALD_GREEN);
        g2.fillOval(0, 0, size - 1, size - 1);
        g2.setColor(PURE_WHITE);
        g2.setStroke(new BasicStroke(2.2f));
        g2.drawOval(3, 3, size - 7, size - 7);
        g2.setFont(new Font("SansSerif", Font.BOLD, size / 2));
        FontMetrics fm = g2.getFontMetrics();
        String text = "A";
        g2.drawString(text, (size - fm.stringWidth(text)) / 2, (size + fm.getAscent() - fm.getDescent()) / 2);
        g2.dispose();
        return new ImageIcon(img);
    }

    public static void showError(Component parent, String message) {
        JOptionPane.showMessageDialog(parent, message, "Apex Sports Club - Error", JOptionPane.ERROR_MESSAGE);
    }

    public static void showSuccess(Component parent, String message) {
        JOptionPane.showMessageDialog(parent, message, "Apex Sports Club - Success", JOptionPane.INFORMATION_MESSAGE);
    }
}
