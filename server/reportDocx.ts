import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const IMAGES_DIR = path.resolve(__dirname, '..', 'src', 'assets', 'images');

export interface ReportMetadata {
  collegeName?: string;
  affiliatedBy?: string;
  collegeAddress?: string;
  studentNames?: string;
  studentUsns?: string;
  guideName?: string;
  guideDesignation?: string;
  academicYear?: string;
  reportDate?: string;
}

const FONT = 'Times New Roman';
const NAVY = '1E3A5F';
const EMERALD = '109E59';

function p(
  text: string,
  opts: {
    bold?: boolean;
    italic?: boolean;
    size?: number;
    color?: string;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceBefore?: number;
    spaceAfter?: number;
    pageBreakBefore?: boolean;
  } = {}
): Paragraph {
  return new Paragraph({
    alignment: opts.align ?? AlignmentType.LEFT,
    pageBreakBefore: opts.pageBreakBefore,
    spacing: {
      before: opts.spaceBefore ?? 0,
      after: opts.spaceAfter ?? 140,
      line: 320,
    },
    children: [
      new TextRun({
        text,
        bold: opts.bold,
        italics: opts.italic,
        size: opts.size ?? 24, // 12pt
        color: opts.color ?? '111827',
        font: FONT,
      }),
    ],
  });
}

function sectionTitle(title: string, pageBreakBefore = true): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    alignment: AlignmentType.CENTER,
    pageBreakBefore,
    spacing: { before: 120, after: 280 },
    children: [
      new TextRun({
        text: title,
        bold: true,
        size: 30,
        color: NAVY,
        font: FONT,
      }),
    ],
  });
}

function subHeading(title: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 220, after: 120 },
    children: [
      new TextRun({
        text: title,
        bold: true,
        size: 26,
        color: NAVY,
        font: FONT,
      }),
    ],
  });
}

function bullet(text: string): Paragraph {
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { after: 100, line: 300 },
    children: [new TextRun({ text, size: 22, font: FONT, color: '111827' })],
  });
}

function codeBlock(code: string): Paragraph {
  const lines = code.split('\n');
  const runs: TextRun[] = [];
  lines.forEach((line, idx) => {
    runs.push(
      new TextRun({
        text: line,
        font: 'Consolas',
        size: 18,
        color: '1F2937',
        break: idx > 0 ? 1 : 0,
      })
    );
  });
  return new Paragraph({
    shading: { type: ShadingType.CLEAR, fill: 'F3F4F6' },
    spacing: { before: 100, after: 180, line: 240 },
    children: runs,
  });
}

function makeTable(headers: string[], rows: string[][]): Table {
  const borderStyle = { style: BorderStyle.SINGLE, size: 6, color: '6B7280' };
  const borders = {
    top: borderStyle,
    bottom: borderStyle,
    left: borderStyle,
    right: borderStyle,
    insideHorizontal: borderStyle,
    insideVertical: borderStyle,
  };

  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map(
      (h) =>
        new TableCell({
          shading: { type: ShadingType.CLEAR, fill: 'E8EEF5' },
          margins: { top: 100, bottom: 100, left: 120, right: 120 },
          children: [
            new Paragraph({
              spacing: { after: 0 },
              children: [new TextRun({ text: h, bold: true, size: 20, font: FONT, color: NAVY })],
            }),
          ],
        })
    ),
  });

  const dataRows = rows.map(
    (r) =>
      new TableRow({
        children: r.map(
          (cell) =>
            new TableCell({
              margins: { top: 90, bottom: 90, left: 120, right: 120 },
              children: [
                new Paragraph({
                  spacing: { after: 0 },
                  children: [new TextRun({ text: cell, size: 20, font: FONT, color: '111827' })],
                }),
              ],
            })
        ),
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders,
    rows: [headerRow, ...dataRows],
  });
}

function loadImageParagraph(filename: string, caption: string): Paragraph[] {
  const resolved = path.resolve(IMAGES_DIR, filename);
  if (!resolved.startsWith(IMAGES_DIR + path.sep) || !fs.existsSync(resolved)) {
    return [p(`[Screenshot placeholder: ${caption}]`, { italic: true, align: AlignmentType.CENTER })];
  }
  const data = fs.readFileSync(resolved);
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 160, after: 80 },
      children: [
        new ImageRun({
          type: 'jpg',
          data,
          transformation: { width: 490, height: 276 },
        }),
      ],
    }),
    p(caption, { italic: true, size: 20, align: AlignmentType.CENTER, spaceAfter: 200 }),
  ];
}

export async function buildProjectReportDocx(meta: ReportMetadata = {}): Promise<Buffer> {
  const collegeName = (meta.collegeName || '[NAME OF THE COLLEGE]').trim();
  const affiliatedBy = (meta.affiliatedBy || '[Affiliated to / Approved by: VTU / AICTE]').trim();
  const collegeAddress = (meta.collegeAddress || '[COLLEGE ADDRESS]').trim();
  const studentNames = (meta.studentNames || '[STUDENT NAME(S)]').trim();
  const studentUsns = (meta.studentUsns || '[USN / ROLL NUMBER(S)]').trim();
  const guideName = (meta.guideName || '[FACULTY NAME]').trim();
  const guideDesignation = (meta.guideDesignation || '[DESIGNATION]').trim();
  const academicYear = (meta.academicYear || '2026 – 2027').trim();
  const reportDate = (meta.reportDate || '14-12-2026').trim();

  const pageBorder = { style: BorderStyle.DOUBLE, size: 12, color: NAVY, space: 20 };

  const doc = new Document({
    sections: [
      // COVER SECTION (no header/footer page numbers)
      {
        properties: {
          page: {
            margin: { top: 1080, bottom: 1080, left: 1080, right: 1080 },
            borders: {
              pageBorderTop: pageBorder,
              pageBorderBottom: pageBorder,
              pageBorderLeft: pageBorder,
              pageBorderRight: pageBorder,
            },
          },
        },
        children: [
          p(collegeName, { bold: true, size: 28, color: NAVY, align: AlignmentType.CENTER, spaceBefore: 200, spaceAfter: 80 }),
          p(affiliatedBy, { size: 22, align: AlignmentType.CENTER, spaceAfter: 60 }),
          p(collegeAddress, { size: 22, align: AlignmentType.CENTER, spaceAfter: 480 }),
          p('DEPARTMENT OF COMPUTER SCIENCE AND ENGINEERING', { bold: true, size: 26, align: AlignmentType.CENTER, spaceAfter: 520 }),
          p('J A V A   M I C R O   P R O J E C T   R E P O R T', { bold: true, size: 28, align: AlignmentType.CENTER, spaceAfter: 160 }),
          p('on', { italic: true, size: 24, align: AlignmentType.CENTER, spaceAfter: 160 }),
          p('SPORTS CLUB BADMINTON/TENNIS COURT BOOKING SYSTEM', { bold: true, size: 34, color: NAVY, align: AlignmentType.CENTER, spaceAfter: 520 }),
          p('Submitted in partial fulfilment of the requirements for the course', { size: 22, align: AlignmentType.CENTER, spaceAfter: 100 }),
          p('OBJECT ORIENTED PROGRAMMING WITH JAVA', { bold: true, size: 26, align: AlignmentType.CENTER, spaceAfter: 620 }),
          makeTable(
            ['Submitted by', 'Under the guidance of'],
            [[`${studentNames}\n${studentUsns}`, `${guideName}\n${guideDesignation}`]]
          ),
          p(`Academic Year: ${academicYear}`, { bold: true, size: 24, align: AlignmentType.CENTER, spaceBefore: 600, spaceAfter: 0 }),
        ],
      },

      // MAIN BODY SECTIONS
      {
        properties: {
          page: {
            margin: { top: 1080, bottom: 1080, left: 1080, right: 1080 },
            borders: {
              pageBorderTop: pageBorder,
              pageBorderBottom: pageBorder,
              pageBorderLeft: pageBorder,
              pageBorderRight: pageBorder,
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: '9CA3AF' } },
                children: [
                  new TextRun({
                    text: 'Sports Club Badminton/Tennis Court Booking System   |   Java Micro Project Report',
                    size: 18,
                    color: '4B5563',
                    font: FONT,
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                border: { top: { style: BorderStyle.SINGLE, size: 4, color: '9CA3AF' } },
                children: [
                  new TextRun({
                    text: 'Department of Computer Science and Engineering        Page ',
                    size: 18,
                    color: '4B5563',
                    font: FONT,
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    size: 18,
                    color: '4B5563',
                    font: FONT,
                  }),
                ],
              }),
            ],
          }),
        },
        children: [
          // CERTIFICATE
          sectionTitle('CERTIFICATE', false),
          p(
            `This is to certify that the micro project entitled “Sports Club Badminton/Tennis Court Booking System” is a bonafide work carried out by ${studentNames} (${studentUsns}), in partial fulfilment of the requirements for the course Object Oriented Programming with Java during the academic year ${academicYear}.`,
            { align: AlignmentType.JUSTIFIED, spaceAfter: 200 }
          ),
          p(
            'The work has been completed under my guidance and supervision. To the best of my knowledge, the work presented in this report has not been submitted elsewhere for the award of any degree or diploma.',
            { align: AlignmentType.JUSTIFIED, spaceAfter: 600 }
          ),
          p('Project Guide', { bold: true, spaceAfter: 60 }),
          p(`${guideName}`, { bold: true, spaceAfter: 40 }),
          p(`${guideDesignation}`, { spaceAfter: 400 }),
          p(`Date: ${reportDate}`, { bold: true, spaceAfter: 60 }),
          p(`Place: ${collegeAddress}`, { bold: true, spaceAfter: 120 }),

          // DECLARATION
          sectionTitle('DECLARATION'),
          p(
            `We hereby declare that the micro project entitled “Sports Club Badminton/Tennis Court Booking System”, submitted to ${collegeName}, is an original work carried out by us under the guidance of ${guideName}. This report has not been submitted, either in whole or in part, to any other institution for the award of any degree, diploma or certificate.`,
            { align: AlignmentType.JUSTIFIED, spaceAfter: 360 }
          ),
          makeTable(
            ['Name of Student', 'USN / Roll Number', 'Signature'],
            [[studentNames, studentUsns, '']]
          ),

          // ACKNOWLEDGEMENT
          sectionTitle('ACKNOWLEDGEMENT'),
          p(
            `We express our sincere gratitude to the Management and Principal of ${collegeName} for providing the facilities and support required to carry out this micro project.`,
            { align: AlignmentType.JUSTIFIED }
          ),
          p(
            'We are thankful to the Head of the Department of Computer Science and Engineering for the encouragement and guidance provided throughout the work.',
            { align: AlignmentType.JUSTIFIED }
          ),
          p(
            `We express our special thanks to our project guide, ${guideName}, for valuable suggestions, continuous support and helpful feedback during the planning and preparation of this project.`,
            { align: AlignmentType.JUSTIFIED }
          ),
          p(
            'We also thank all faculty members, classmates and friends who supported us by sharing their ideas and helping us understand the project requirements. Finally, we thank our parents for their encouragement and support.',
            { align: AlignmentType.JUSTIFIED }
          ),
          p(
            'This project has helped us understand the practical use of Java programming, object-oriented concepts, user interface design, JDBC database operations and software documentation.',
            { align: AlignmentType.JUSTIFIED }
          ),

          // ABSTRACT
          sectionTitle('ABSTRACT'),
          p(
            'The Sports Club Badminton/Tennis Court Booking System is a Java-based application designed to simplify member registration, court availability checking, hourly slot reservation, payment recording, and club administration for Badminton and Tennis facilities. In a manual process, court reservations are recorded on paper registers or separate spreadsheets, leading to duplicate entries, double bookings, difficulty searching schedules, and delays in tracking club revenue.',
            { align: AlignmentType.JUSTIFIED }
          ),
          p(
            'The proposed system provides an organised digital platform. Members register with full name, email address, phone number, username, and encrypted password, then sign in to browse Badminton and Tennis courts with pictures, court numbers, court types, hourly prices, and availability status. After selecting a sport, court, date, and open time slot, the system validates availability, records payment, generates a unique Booking ID, and prevents duplicate bookings for the same court, date, and time slot.',
            { align: AlignmentType.JUSTIFIED }
          ),
          p(
            'An administrator logs into a separate dashboard to view total registered users, add, update, or delete courts, approve or reject bookings, manage member accounts, and view total collected revenue. The desktop implementation uses Java Swing and JDBC with MySQL, alongside a live web interface demonstrating object-oriented design, validation, and database integrity.',
            { align: AlignmentType.JUSTIFIED }
          ),
          p('Keywords: Sports Club, Badminton, Tennis, Court Booking, Java Swing, JDBC, MySQL, Double-Booking Prevention.', {
            bold: true,
            italic: true,
          }),

          // CONTENTS
          sectionTitle('CONTENTS'),
          ...[
            'CERTIFICATE',
            'DECLARATION',
            'ACKNOWLEDGEMENT',
            'ABSTRACT',
            'CHAPTER 1: INTRODUCTION',
            'CHAPTER 2: PROBLEM STATEMENT AND OBJECTIVES',
            'CHAPTER 3: REQUIREMENTS ANALYSIS',
            'CHAPTER 4: SYSTEM DESIGN',
            'CHAPTER 5: IMPLEMENTATION',
            'CHAPTER 6: TESTING AND RESULTS',
            'CHAPTER 7: CONCLUSION AND FUTURE ENHANCEMENTS',
            'REFERENCES',
            'APPENDIX A: SOURCE CODE',
            'APPENDIX B: USER INSTRUCTIONS',
          ].map((c) => bullet(c)),

          // CHAPTER 1
          sectionTitle('CHAPTER 1: INTRODUCTION'),
          subHeading('1.1 Project Overview'),
          p(
            'The Sports Club Badminton/Tennis Court Booking System allows sports club members to register, log in, inspect Badminton and Tennis courts, check live slot availability for a chosen date, book courts, complete payment, and manage upcoming or past bookings.',
            { align: AlignmentType.JUSTIFIED }
          ),
          subHeading('1.2 Background'),
          p(
            'Sports clubs manage high daily demand across indoor synthetic and maple Badminton courts and outdoor hard or clay-hybrid Tennis courts. Manual registers struggle to prevent overlapping slot assignments and require tedious reconciliation.',
            { align: AlignmentType.JUSTIFIED }
          ),
          subHeading('1.3 Motivation'),
          p(
            'This project demonstrates how Object-Oriented Programming with Java, Swing interfaces, JDBC prepared statements, salted password hashing, and relational database constraints combine into a reliable scheduling system.',
            { align: AlignmentType.JUSTIFIED }
          ),
          subHeading('1.4 Scope of the Project'),
          p(
            'The scope covers member registration, login and password reset, court display with images, real-time hourly slot locking, payment confirmation with Booking ID generation, booking cancellation with automatic refund marking, and a full administrator console.',
            { align: AlignmentType.JUSTIFIED }
          ),

          // CHAPTER 2
          sectionTitle('CHAPTER 2: PROBLEM STATEMENT AND OBJECTIVES'),
          subHeading('2.1 Problem Statement'),
          p(
            'Club staff must coordinate member accounts, court maintenance statuses, hourly reservations, and payments without conflict. Manual scheduling causes double-booked courts, missed cancellations, and inaccurate revenue totals.',
            { align: AlignmentType.JUSTIFIED }
          ),
          subHeading('2.2 Objectives'),
          bullet('Provide validated member registration, login, and password reset workflows.'),
          bullet('Display Badminton and Tennis courts with photos, court numbers, types, prices, and availability.'),
          bullet('Prevent duplicate bookings for the same court, booking date, and active time slot.'),
          bullet('Process payment confirmation and issue a unique Booking ID and transaction reference.'),
          bullet('Provide a dedicated Admin Dashboard for court CRUD, booking approvals, user management, and total revenue.'),
          subHeading('2.3 Existing System Limitations'),
          bullet('Time-consuming manual verification of open slots on paper registers.'),
          bullet('High risk of duplicate reservations on peak evening slots.'),
          bullet('No instant digital confirmation receipt or automated revenue tracking.'),
          subHeading('2.4 Proposed System'),
          p(
            'A centralised database-driven Java application enforces slot uniqueness via transactional locking and SQL unique constraints, stores salted password hashes, and separates Member and Administrator responsibilities cleanly.',
            { align: AlignmentType.JUSTIFIED }
          ),

          // CHAPTER 3
          sectionTitle('CHAPTER 3: REQUIREMENTS ANALYSIS'),
          subHeading('3.1 Functional Requirements (Table 3.1)'),
          makeTable(
            ['ID', 'Requirement'],
            [
              ['FR-01', 'The system shall allow members to register with full name, email, phone, username, and password.'],
              ['FR-02', 'The system shall authenticate members and admins from the database and support password reset.'],
              ['FR-03', 'The system shall display Badminton and Tennis courts with pictures, court number, type, rate, and status.'],
              ['FR-04', 'The system shall check live time-slot availability for a selected court and booking date.'],
              ['FR-05', 'The system shall prevent duplicate bookings for the same court, date, and active time slot.'],
              ['FR-06', 'The system shall record payments, generate a unique Booking ID, and display confirmation details.'],
              ['FR-07', 'The system shall allow members to view booking history and cancel upcoming bookings.'],
              ['FR-08', 'The admin shall view total users & revenue, manage courts (add/edit/delete), manage users, and approve/reject bookings.'],
            ]
          ),
          subHeading('3.2 Software & Hardware Requirements (Tables 3.2 & 3.3)'),
          makeTable(
            ['Component', 'Specification'],
            [
              ['Programming Language', 'Java (JDK 17 or compatible)'],
              ['Frontend / UI', 'Java Swing (Desktop GUI) & Responsive Web Interface'],
              ['Database & Connectivity', 'MySQL 8.x (sports_club_db) via JDBC (MySQL Connector/J 8.4.0)'],
              ['IDE / Build Tool', 'NetBeans / IntelliJ IDEA / Apache Maven'],
              ['Hardware', 'Dual-core processor, 4 GB RAM (8 GB recommended), 1 GB free disk space'],
            ]
          ),

          // CHAPTER 4
          sectionTitle('CHAPTER 4: SYSTEM DESIGN'),
          subHeading('4.1 Three-Layer System Architecture'),
          p(
            'The system follows a clean three-tier architecture: Presentation Layer (Java Swing frames & panels), Application Layer (input validation, password hashing, slot verification, and payment logic), and Data Layer (MySQL sports_club_db via JDBC PreparedStatements).',
            { align: AlignmentType.JUSTIFIED }
          ),
          subHeading('4.2 Module Description (Table 4.1)'),
          makeTable(
            ['Module', 'Responsibility'],
            [
              ['Login & Register', 'Validates credentials, handles member sign-up, and resets forgotten passwords securely.'],
              ['UserDashboard', 'Displays welcome greeting, Badminton & Tennis court sections, available courts, booking, and history.'],
              ['CourtManagement', 'Displays court photos, numbers, types, hourly prices, and Admin CRUD operations.'],
              ['CourtBooking & Payment', 'Checks open slots, prevents double bookings, processes payment, and issues Booking IDs.'],
              ['BookingHistory', 'Displays past & upcoming bookings with status tracking and upcoming cancellations.'],
              ['AdminDashboard', 'Displays total users & revenue, manages courts/users, and approves or rejects bookings.'],
            ]
          ),
          subHeading('4.3 Database Design — sports_club_db (Table 4.2)'),
          makeTable(
            ['Table', 'Columns & Key Constraints'],
            [
              ['users', 'user_id (PK), full_name, email (UNIQUE), phone, username (UNIQUE), password_hash, salt, status, created_at'],
              ['admin', 'admin_id (PK), full_name, username (UNIQUE), email (UNIQUE), password_hash, salt, created_at'],
              ['courts', 'court_id (PK), court_number (UNIQUE), court_name, sport_type, court_type, price_per_hour, availability_status, image_path'],
              ['bookings', 'booking_id (PK), booking_code (UNIQUE), user_id (FK), court_id (FK), booking_date, time_slot, total_price, booking_status, UNIQUE(active_slot_key)'],
              ['payments', 'payment_id (PK), transaction_ref (UNIQUE), booking_id (FK, UNIQUE), user_id (FK), amount, payment_method, payment_status, paid_at'],
            ]
          ),

          // CHAPTER 5
          sectionTitle('CHAPTER 5: IMPLEMENTATION'),
          subHeading('5.1 Java OOP Concepts Applied (Table 5.1)'),
          makeTable(
            ['Concept', 'Implementation in Project'],
            [
              ['Classes & Objects', 'User, Admin, Court, Booking, and PaymentRecord encapsulate club records.'],
              ['Encapsulation', 'Model fields are private with public getters and setters; DatabaseConnection centralizes JDBC config.'],
              ['Inheritance', 'UI screens extend JFrame, JPanel, and JDialog in Java Swing.'],
              ['Abstraction (DAO)', 'UserDAO, CourtDAO, BookingDAO, and PaymentDAO hide SQL operations from UI panels.'],
              ['Exception Handling & Transactions', 'try-with-resources and manual commit/rollback ensure atomic booking and payment persistence.'],
            ]
          ),
          subHeading('5.2 Booking & Double-Booking Prevention Algorithm'),
          bullet('1. Member selects Sport Type (Badminton or Tennis), Court, and Booking Date.'),
          bullet('2. System queries bookings table for active reservations (PENDING, APPROVED, CONFIRMED) on that court and date.'),
          bullet('3. Booked slots are disabled; member selects an open slot and proceeds to Payment.'),
          bullet('4. Inside a database transaction, BookingDAO locks the court row, re-verifies slot availability, inserts the booking and payment rows, and commits.'),
          bullet('5. A generated Booking ID (e.g., BK-2026-4812) and Transaction Reference are displayed on the confirmation screen.'),

          // CHAPTER 6
          sectionTitle('CHAPTER 6: TESTING AND RESULTS'),
          subHeading('6.1 Test Cases (Table 6.1)'),
          makeTable(
            ['Test ID', 'Input / Condition', 'Expected Result', 'Status'],
            [
              ['TC-01', 'Valid member registration details', 'Record saved in users with salted SHA-256 hash', 'Pass'],
              ['TC-02', 'Duplicate username or email', 'Error message displayed; duplicate rejected', 'Pass'],
              ['TC-03', 'Member login & Forgot Password reset', 'Member authenticated; password reset persists', 'Pass'],
              ['TC-04', 'Book available Badminton/Tennis slot + pay', 'Booking CONFIRMED; Payment PAID; Booking ID shown', 'Pass'],
              ['TC-05', 'Attempt double booking on same court/date/slot', 'Slot disabled & duplicate rejected by UNIQUE index', 'Pass'],
              ['TC-06', 'Cancel upcoming booking', 'Status set to CANCELLED; payment REFUNDED; slot freed', 'Pass'],
              ['TC-07', 'Admin adds/edits court & approves/rejects booking', 'Database updated; KPI users & revenue refresh live', 'Pass'],
            ]
          ),
          subHeading('6.2 Sample Output Screenshots'),
          ...loadImageParagraph(
            'screen_home_landing_1797268893707.jpg',
            'Figure 6.1: Home page showing project title, featured courts, and navigation to member and admin portals.'
          ),
          ...loadImageParagraph(
            'screen_member_login_1797268893950.jpg',
            'Figure 6.2: Member Login screen with username/password authentication and Forgot Password support.'
          ),
          ...loadImageParagraph(
            'screen_member_register_1797268895000.jpg',
            'Figure 6.3: Member Registration screen collecting validated user details.'
          ),
          ...loadImageParagraph(
            'screen_admin_login_1797268896291.jpg',
            'Figure 6.4: Administrator Login Portal for club management access.'
          ),
          ...loadImageParagraph(
            'screen_court_booking_1797268896259.jpg',
            'Figure 6.5: Court Booking Scheduler showing live open/booked hourly slots and booking price summary.'
          ),
          ...loadImageParagraph(
            'screen_admin_dashboard_1797268897386.jpg',
            'Figure 6.6: Admin Dashboard displaying total registered users, total courts, bookings, and collected revenue.'
          ),
          subHeading('6.3 Sample Booking Output (Table 6.2)'),
          makeTable(
            ['Field', 'Sample Value'],
            [
              ['Member Name', 'Alex Morgan (@alex_morgan)'],
              ['Sport & Court', 'BADMINTON — B-01 Emerald Championship Court 1'],
              ['Booking Date & Slot', 'Upcoming Date · 18:00 - 19:00'],
              ['Amount Paid & Method', '₹550 · CREDIT_CARD'],
              ['Generated Booking ID', 'BK-2026-4812 (Confirmed)'],
            ]
          ),

          // CHAPTER 7 & REFERENCES
          sectionTitle('CHAPTER 7: CONCLUSION AND FUTURE ENHANCEMENTS'),
          subHeading('7.1 Conclusion'),
          p(
            'The Sports Club Badminton/Tennis Court Booking System successfully replaces manual paper scheduling with an automated, database-backed application. It ensures reliable member authentication, real-time slot verification, zero double-booking conflicts, clear payment receipts, and complete administrative oversight.',
            { align: AlignmentType.JUSTIFIED }
          ),
          subHeading('7.2 Learning Outcomes'),
          bullet('Applied Object-Oriented Programming principles in Java across models, DAOs, and Swing views.'),
          bullet('Implemented secure salted password hashing and parameterized JDBC PreparedStatements.'),
          bullet('Designed relational SQL constraints to enforce slot uniqueness at the database level.'),
          subHeading('7.3 Future Enhancements'),
          bullet('Email and SMS confirmation reminders for upcoming court reservations.'),
          bullet('Coach session scheduling and tournament bracket management.'),
          bullet('QR-code check-in at the sports club reception desk.'),
          subHeading('REFERENCES'),
          bullet('1. H. Schildt, Java: The Complete Reference, McGraw-Hill Education.'),
          bullet('2. Oracle, Java Swing & JDBC Documentation, docs.oracle.com.'),
          bullet('3. Oracle, MySQL 8.0 Reference Manual, dev.mysql.com/doc.'),

          // APPENDIX A & B
          sectionTitle('APPENDIX A: PROJECT STRUCTURE & DATABASE SQL'),
          codeBlock(
`sports-club-booking/
├── pom.xml
├── database/sports_club_db.sql
└── src/main/
    ├── java/com/sportsclub/
    │   ├── Main.java
    │   ├── db/DatabaseConnection.java
    │   ├── model/{Admin,Booking,Court,PaymentRecord,User}.java
    │   ├── dao/{BookingDAO,CourtDAO,PaymentDAO,UserDAO}.java
    │   ├── util/{PasswordUtil,UITheme,ValidationUtil}.java
    │   └── ui/{AdminDashboard,BookingHistory,CourtBooking,CourtManagement,Login,Payment,Register,UserDashboard}.java
    └── resources/{db.properties, images/...}`
          ),
          codeBlock(
`CREATE DATABASE IF NOT EXISTS sports_club_db;
USE sports_club_db;

CREATE TABLE bookings (
  booking_id INT AUTO_INCREMENT PRIMARY KEY,
  booking_code VARCHAR(30) NOT NULL UNIQUE,
  user_id INT NOT NULL,
  court_id INT NOT NULL,
  booking_date DATE NOT NULL,
  time_slot VARCHAR(30) NOT NULL,
  total_price DECIMAL(10,2) NOT NULL,
  booking_status ENUM('PENDING','APPROVED','CONFIRMED','REJECTED','CANCELLED') DEFAULT 'PENDING',
  active_slot_key VARCHAR(120) GENERATED ALWAYS AS (
    CASE WHEN booking_status IN ('PENDING','APPROVED','CONFIRMED')
      THEN CONCAT(court_id,'_',booking_date,'_',time_slot) ELSE NULL END
  ) STORED,
  UNIQUE KEY uq_active_court_slot (active_slot_key)
);`
          ),

          sectionTitle('APPENDIX B: USER INSTRUCTIONS'),
          bullet('1. Install JDK 17+, MySQL Server 8.0+, and NetBeans or IntelliJ IDEA.'),
          bullet('2. Execute database/sports_club_db.sql in MySQL Workbench or CLI to create tables and sample records.'),
          bullet('3. Update MySQL username and password in src/main/resources/db.properties.'),
          bullet('4. Open sports-club-booking/pom.xml as a Maven project and run com.sportsclub.Main.'),
          bullet('5. Sign in with sample Member credentials (alex_morgan / Member@123) or Admin credentials (admin / Admin@123).'),
          p('— End of Report —', { bold: true, align: AlignmentType.CENTER, spaceBefore: 360 }),
        ],
      },
    ],
  });

  const arrayBuffer = await Packer.toBuffer(doc);
  return Buffer.from(arrayBuffer);
}
