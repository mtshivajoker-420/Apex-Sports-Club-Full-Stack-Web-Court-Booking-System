# Apex Sports Club — Badminton & Tennis Court Booking System

Complete Java Swing + JDBC + MySQL desktop application for managing sports club memberships, Badminton & Tennis court reservations, double-booking prevention, payments, and administration.

## 1. Project Structure

```text
sports-club-booking/
├── pom.xml
├── README.md
├── database/
│   └── sports_club_db.sql
└── src/
    └── main/
        ├── java/
        │   └── com/
        │       └── sportsclub/
        │           ├── Main.java
        │           ├── db/
        │           │   └── DatabaseConnection.java
        │           ├── model/
        │           │   ├── Admin.java
        │           │   ├── Booking.java
        │           │   ├── Court.java
        │           │   ├── PaymentRecord.java
        │           │   └── User.java
        │           ├── dao/
        │           │   ├── BookingDAO.java
        │           │   ├── CourtDAO.java
        │           │   ├── PaymentDAO.java
        │           │   └── UserDAO.java
        │           ├── util/
        │           │   ├── PasswordUtil.java
        │           │   ├── UITheme.java
        │           │   └── ValidationUtil.java
        │           └── ui/
        │               ├── AdminDashboard.java
        │               ├── BookingHistory.java
        │               ├── CourtBooking.java
        │               ├── CourtManagement.java
        │               ├── Login.java
        │               ├── Payment.java
        │               ├── Register.java
        │               └── UserDashboard.java
        └── resources/
            ├── db.properties
            └── images/
                ├── badminton_court.jpg
                ├── club_hero.jpg
                └── tennis_court.jpg
```

## 2. Step-by-Step Execution Instructions

### Prerequisites
- **JDK 17+** (Java 17 or 21)
- **MySQL Server 8.0+** (or MariaDB 10.6+)
- **Maven 3.8+** (built into IntelliJ IDEA and NetBeans) or `mysql-connector-j-8.4.0.jar`

### Step 1: Create the MySQL Database & Sample Data
1. Start your MySQL server.
2. Open MySQL Workbench, phpMyAdmin, or the MySQL CLI and execute:
   ```bash
   mysql -u root -p < database/sports_club_db.sql
   ```
3. Confirm the database `sports_club_db` and tables (`users`, `admin`, `courts`, `bookings`, `payments`) are created.

### Step 2: Configure JDBC Credentials
Edit `src/main/resources/db.properties` to match your MySQL username and password:
```properties
db.url=jdbc:mysql://localhost:3306/sports_club_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
db.username=root
db.password=YOUR_MYSQL_PASSWORD
```

### Step 3: Run in IntelliJ IDEA or NetBeans
- **IntelliJ IDEA**: `File -> Open...` -> select `sports-club-booking/pom.xml` -> wait for Maven sync -> run `com.sportsclub.Main`.
- **NetBeans**: `File -> Open Project...` -> select `sports-club-booking` (Maven project) -> right-click project -> `Run` (`com.sportsclub.Main`).
- **Command Line (Maven)**:
  ```bash
  cd sports-club-booking
  mvn clean compile exec:java
  ```

## 3. Demo Login Credentials
- **Member Login**: Username `alex_morgan` | Password `Member@123`
- **Admin Login**: Username `admin` | Password `Admin@123`

## 4. Sample Input & Expected Output

1. **Member Registration (`Register.java`)**
   - **Input**: Full Name: `Jordan Carter`, Email: `jordan@example.com`, Phone: `+1-555-777-9900`, Username: `jordan_c`, Password: `PlayTennis@2026`
   - **Expected Output**: Validated inputs saved to `users` table with a random 16-byte salt + SHA-256 hash; popup `"Registration successful!"` and redirect to `Login`.

2. **Court Booking & Double-Booking Prevention (`CourtBooking.java` + `Payment.java`)**
   - **Input**: Sport: `BADMINTON`, Court: `B-01 Emerald Championship Court 1 (₹550.00/hr)`, Date: tomorrow, Time Slot: `18:00 - 19:00`, Payment Method: `CREDIT_CARD`.
   - **Expected Output**: Booking stored in `bookings` (`CONFIRMED`) and `payments` (`PAID`) inside one JDBC transaction; Confirmation Screen displays generated Booking ID (e.g., `BK-2026-4812`) and Transaction Ref (`TXN-391042`). Attempting to book `B-01` for the same date & `18:00 - 19:00` again shows the slot disabled in red (`Booked`) and blocks duplicate inserts at both Java DAO and MySQL `UNIQUE` constraint levels.

3. **Admin Management (`AdminDashboard.java`)**
   - **Input**: Login as `admin` -> Add new court `T-04`, Approve/Reject pending bookings, Suspend/Activate a member, inspect Revenue tab.
   - **Expected Output**: KPI cards immediately update Total Registered Users, Total Courts, Total Bookings, and Total Collected Revenue from MySQL.
