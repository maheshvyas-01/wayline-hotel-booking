package com.wayline.stay.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.wayline.stay.common.ApiException;
import com.wayline.stay.domain.Booking;
import com.wayline.stay.domain.BookingStatus;
import com.wayline.stay.domain.Hotel;
import com.wayline.stay.domain.RoomInventory;
import com.wayline.stay.dto.Dtos.BookingRequest;
import com.wayline.stay.dto.Dtos.BookingView;
import com.wayline.stay.repository.BookingRepository;
import com.wayline.stay.repository.HotelRepository;
import com.wayline.stay.repository.RoomInventoryRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {
    // "Now" is 1 June 2026, 10:00 IST
    private final Clock clock = Clock.fixed(Instant.parse("2026-06-01T04:30:00Z"), ZoneId.of("Asia/Kolkata"));
    private final LocalDate in = LocalDate.of(2026, 6, 10);
    private final LocalDate out = LocalDate.of(2026, 6, 13);

    @Mock HotelRepository hotels;
    @Mock RoomInventoryRepository inventory;
    @Mock BookingRepository bookings;

    private BookingService service;

    @BeforeEach
    void setUp() {
        service = new BookingService(hotels, inventory, bookings, new PricingService(),
                new RefundPolicy(), new DateRules(clock), clock);
    }

    private Hotel hotel(int rooms) {
        return new Hotel(1L, "Test Inn", "Mumbai", "desc", "WiFi", new BigDecimal("4200.00"), rooms);
    }

    private BookingRequest request(LocalDate checkIn, LocalDate checkOut) {
        return new BookingRequest(1L, "Asha Rao", "asha@example.com", checkIn, checkOut);
    }

    @Test
    void booksAndReservesEveryNightOfTheStay() {
        when(hotels.findByIdForUpdate(1L)).thenReturn(Optional.of(hotel(2)));
        when(inventory.findRange(1L, in, out)).thenReturn(List.of());

        BookingView view = service.create(request(in, out));

        assertEquals(3, view.nights());
        assertEquals(new BigDecimal("12600.00"), view.totalAmount());
        assertEquals("CONFIRMED", view.status());
        assertTrue(view.reference().startsWith("WL-"));
        verify(inventory).saveAll(any());
    }

    @Test
    void rejectsStayWhenAnyOverlappingNightIsFull() {
        RoomInventory fullNight = new RoomInventory(1L, LocalDate.of(2026, 6, 11));
        fullNight.reserve(); // 1 of 1 rooms taken on 11 Jun
        when(hotels.findByIdForUpdate(1L)).thenReturn(Optional.of(hotel(1)));
        when(inventory.findRange(1L, in, out)).thenReturn(List.of(fullNight));

        ApiException ex = assertThrows(ApiException.class, () -> service.create(request(in, out)));

        assertEquals("SOLD_OUT", ex.getCode());
        verify(inventory, never()).saveAll(any());
        verify(bookings, never()).save(any());
    }

    @Test
    void allowsStayWhenOverlapStillWithinCapacity() {
        RoomInventory night = new RoomInventory(1L, LocalDate.of(2026, 6, 11));
        night.reserve(); // 1 of 2 rooms taken
        when(hotels.findByIdForUpdate(1L)).thenReturn(Optional.of(hotel(2)));
        when(inventory.findRange(1L, in, out)).thenReturn(List.of(night));

        service.create(request(in, out));

        assertEquals(2, night.getBookedCount());
    }

    @Test
    void rejectsPastCheckInBeforeTouchingTheDatabase() {
        ApiException ex = assertThrows(ApiException.class,
                () -> service.create(request(LocalDate.of(2026, 5, 20), LocalDate.of(2026, 5, 22))));
        assertEquals("INVALID_DATES", ex.getCode());
        verify(hotels, never()).findByIdForUpdate(any());
    }

    private Booking existingBooking() {
        return new Booking("WL-ABCD2345", hotel(2), "Asha Rao", "asha@example.com", in, out, 3,
                new BigDecimal("12600.00"), LocalDateTime.of(2026, 5, 30, 12, 0));
    }

    @Test
    void cancellingReleasesInventoryAndRefundsInFullWhenEarly() {
        Booking booking = existingBooking();
        List<RoomInventory> rows = List.of(
                new RoomInventory(1L, LocalDate.of(2026, 6, 10)),
                new RoomInventory(1L, LocalDate.of(2026, 6, 11)),
                new RoomInventory(1L, LocalDate.of(2026, 6, 12)));
        rows.forEach(RoomInventory::reserve);
        when(bookings.findHotelIdByReference("WL-ABCD2345")).thenReturn(Optional.of(1L));
        when(hotels.findByIdForUpdate(1L)).thenReturn(Optional.of(hotel(2)));
        when(bookings.findByReference("WL-ABCD2345")).thenReturn(Optional.of(booking));
        when(inventory.findRange(1L, in, out)).thenReturn(rows);

        BookingView view = service.cancel("wl-abcd2345", "ASHA@example.com");

        assertEquals("CANCELLED", view.status());
        assertEquals(new BigDecimal("12600.00"), view.refundAmount());
        assertTrue(rows.stream().allMatch(r -> r.getBookedCount() == 0));
        assertFalse(view.cancellable());
    }

    @Test
    void cancelWithWrongEmailLooksLikeUnknownBooking() {
        when(bookings.findHotelIdByReference("WL-ABCD2345")).thenReturn(Optional.of(1L));
        when(hotels.findByIdForUpdate(1L)).thenReturn(Optional.of(hotel(2)));
        when(bookings.findByReference("WL-ABCD2345")).thenReturn(Optional.of(existingBooking()));

        ApiException ex = assertThrows(ApiException.class, () -> service.cancel("WL-ABCD2345", "someone@else.com"));

        assertEquals("BOOKING_NOT_FOUND", ex.getCode());
    }

    @Test
    void cancellingTwiceIsRejected() {
        Booking booking = existingBooking();
        booking.cancel(new BigDecimal("12600.00"), LocalDateTime.of(2026, 5, 31, 9, 0));
        assertEquals(BookingStatus.CANCELLED, booking.getStatus());
        when(bookings.findHotelIdByReference("WL-ABCD2345")).thenReturn(Optional.of(1L));
        when(hotels.findByIdForUpdate(1L)).thenReturn(Optional.of(hotel(2)));
        when(bookings.findByReference("WL-ABCD2345")).thenReturn(Optional.of(booking));

        ApiException ex = assertThrows(ApiException.class, () -> service.cancel("WL-ABCD2345", "asha@example.com"));

        assertEquals("ALREADY_CANCELLED", ex.getCode());
    }
}
