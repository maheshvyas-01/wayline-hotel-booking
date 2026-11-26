package com.wayline.stay.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** All request/response shapes of the API in one place. */
public final class Dtos {
    private Dtos() { }

    public record HotelView(Long id, String name, String location, String description,
                            List<String> amenities, BigDecimal pricePerNight, int totalRooms,
                            Integer availableRooms, Integer nights, BigDecimal totalForStay) { }

    /** Cancellation terms for a stay: when refunds step down, and what applies right now. */
    public record PolicyView(LocalDateTime freeUntil, LocalDateTime partialUntil, int refundPercentNow) { }

    public record QuoteView(Long hotelId, String hotelName, LocalDate checkIn, LocalDate checkOut,
                            int nights, BigDecimal pricePerNight, BigDecimal total,
                            int availableRooms, PolicyView policy) { }

    /** Smart Dates: a nearby window of the same length that still has a room. */
    public record StayOption(LocalDate checkIn, LocalDate checkOut, int availableRooms,
                             BigDecimal total, int shiftDays) { }

    public record BookingRequest(
            @NotNull(message = "Please choose a hotel") Long hotelId,
            @NotBlank(message = "Name is required")
            @Size(max = 100, message = "Name must be at most 100 characters") String guestName,
            @NotBlank(message = "Email is required")
            @Email(regexp = "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", message = "Enter a valid email address") String email,
            @NotNull(message = "Check-in date is required") LocalDate checkIn,
            @NotNull(message = "Check-out date is required") LocalDate checkOut) { }

    public record EmailRequest(
            @NotBlank(message = "Email is required")
            @Email(regexp = "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", message = "Enter a valid email address") String email) { }

    public record BookingView(String reference, Long hotelId, String hotelName, String hotelLocation,
                              String guestName, String email, LocalDate checkIn, LocalDate checkOut,
                              int nights, BigDecimal totalAmount, String status,
                              LocalDateTime createdAt, LocalDateTime cancelledAt, BigDecimal refundAmount,
                              boolean cancellable, PolicyView policy, BigDecimal refundIfCancelledNow) { }

    public record FieldIssue(String field, String message) { }

    public record ApiError(LocalDateTime timestamp, int status, String code, String message,
                           String path, List<FieldIssue> details) { }
}
