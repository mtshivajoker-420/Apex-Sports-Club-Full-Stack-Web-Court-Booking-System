package com.sportsclub.model;

import java.math.BigDecimal;
import java.sql.Timestamp;

/**
 * Represents a Badminton or Tennis court in the sports club.
 */
public class Court {
    private int courtId;
    private String courtNumber;
    private String courtName;
    private String sportType;           // BADMINTON or TENNIS
    private String courtType;           // e.g., Indoor Synthetic Mat, Outdoor Hard Court
    private BigDecimal pricePerHour;
    private String availabilityStatus;  // AVAILABLE, MAINTENANCE, UNAVAILABLE
    private String imagePath;
    private String description;
    private Timestamp createdAt;

    public int getCourtId() { return courtId; }
    public void setCourtId(int courtId) { this.courtId = courtId; }

    public String getCourtNumber() { return courtNumber; }
    public void setCourtNumber(String courtNumber) { this.courtNumber = courtNumber; }

    public String getCourtName() { return courtName; }
    public void setCourtName(String courtName) { this.courtName = courtName; }

    public String getSportType() { return sportType; }
    public void setSportType(String sportType) { this.sportType = sportType; }

    public String getCourtType() { return courtType; }
    public void setCourtType(String courtType) { this.courtType = courtType; }

    public BigDecimal getPricePerHour() { return pricePerHour; }
    public void setPricePerHour(BigDecimal pricePerHour) { this.pricePerHour = pricePerHour; }

    public String getAvailabilityStatus() { return availabilityStatus; }
    public void setAvailabilityStatus(String availabilityStatus) { this.availabilityStatus = availabilityStatus; }

    public String getImagePath() { return imagePath; }
    public void setImagePath(String imagePath) { this.imagePath = imagePath; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public Timestamp getCreatedAt() { return createdAt; }
    public void setCreatedAt(Timestamp createdAt) { this.createdAt = createdAt; }

    @Override
    public String toString() {
        return courtNumber + " - " + courtName + " (₹" + pricePerHour + "/hr)";
    }
}
