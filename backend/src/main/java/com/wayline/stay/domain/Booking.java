package com.wayline.stay.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Locale;

@Entity
@Table(name = "booking")
public class Booking {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String reference;
    private Long hotelId;
    private String hotelName;
    private String hotelLocation;
    private String guestName;
    private String email;
    private LocalDate checkIn;
    private LocalDate checkOut;
    private int nights;
    private BigDecimal totalAmount;
    @Enumerated(EnumType.STRING)
    private BookingStatus status;
    private BigDecimal refundAmount;
    private LocalDateTime createdAt;
    private LocalDateTime cancelledAt;

    protected Booking() { }

    public Booking(String reference, Hotel hotel, String guestName, String email,
                   LocalDate checkIn, LocalDate checkOut, int nights,
                   BigDecimal totalAmount, LocalDateTime createdAt) {
        this.reference = reference;
        this.hotelId = hotel.getId();
        this.hotelName = hotel.getName();
        this.hotelLocation = hotel.getLocation();
        this.guestName = guestName;
        this.email = email.trim().toLowerCase(Locale.ROOT);
        this.checkIn = checkIn;
        this.checkOut = checkOut;
        this.nights = nights;
        this.totalAmount = totalAmount;
        this.status = BookingStatus.CONFIRMED;
        this.createdAt = createdAt;
    }

    public void cancel(BigDecimal refund, LocalDateTime when) {
        this.status = BookingStatus.CANCELLED;
        this.refundAmount = refund;
        this.cancelledAt = when;
    }

    public Long getId() { return id; }
    public String getReference() { return reference; }
    public Long getHotelId() { return hotelId; }
    public String getHotelName() { return hotelName; }
    public String getHotelLocation() { return hotelLocation; }
    public String getGuestName() { return guestName; }
    public String getEmail() { return email; }
    public LocalDate getCheckIn() { return checkIn; }
    public LocalDate getCheckOut() { return checkOut; }
    public int getNights() { return nights; }
    public BigDecimal getTotalAmount() { return totalAmount; }
    public BookingStatus getStatus() { return status; }
    public BigDecimal getRefundAmount() { return refundAmount; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getCancelledAt() { return cancelledAt; }
}
