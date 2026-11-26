package com.wayline.stay.service;

import com.wayline.stay.common.ApiException;
import com.wayline.stay.domain.Booking;
import com.wayline.stay.domain.BookingStatus;
import com.wayline.stay.domain.Hotel;
import com.wayline.stay.domain.RoomInventory;
import com.wayline.stay.dto.Dtos.BookingRequest;
import com.wayline.stay.dto.Dtos.BookingView;
import com.wayline.stay.dto.Dtos.PolicyView;
import com.wayline.stay.repository.BookingRepository;
import com.wayline.stay.repository.HotelRepository;
import com.wayline.stay.repository.RoomInventoryRepository;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BookingService {
    private static final String ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L
    private static final String NOT_FOUND_MSG = "No booking matches that reference and email";

    private final HotelRepository hotels;
    private final RoomInventoryRepository inventory;
    private final BookingRepository bookings;
    private final PricingService pricing;
    private final RefundPolicy refunds;
    private final DateRules rules;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public BookingService(HotelRepository hotels, RoomInventoryRepository inventory, BookingRepository bookings,
                          PricingService pricing, RefundPolicy refunds, DateRules rules, Clock clock) {
        this.hotels = hotels;
        this.inventory = inventory;
        this.bookings = bookings;
        this.pricing = pricing;
        this.refunds = refunds;
        this.rules = rules;
        this.clock = clock;
    }

    /**
     * The hotel row is locked (SELECT ... FOR UPDATE) for the whole transaction, so two guests
     * racing for the last room are serialised: the second one sees the updated counts and is rejected.
     */
    @Transactional
    public BookingView create(BookingRequest request) {
        rules.validateStay(request.checkIn(), request.checkOut());
        Hotel hotel = hotels.findByIdForUpdate(request.hotelId())
                .orElseThrow(() -> ApiException.notFound("HOTEL_NOT_FOUND", "Hotel not found"));

        Map<LocalDate, RoomInventory> rows = new HashMap<>();
        for (RoomInventory row : inventory.findRange(hotel.getId(), request.checkIn(), request.checkOut())) {
            rows.put(row.getNight(), row);
        }

        List<RoomInventory> touched = new ArrayList<>();
        for (LocalDate night = request.checkIn(); night.isBefore(request.checkOut()); night = night.plusDays(1)) {
            RoomInventory row = rows.computeIfAbsent(night, d -> new RoomInventory(hotel.getId(), d));
            if (row.getBookedCount() >= hotel.getTotalRooms()) {
                throw ApiException.conflict("SOLD_OUT",
                        "Sorry, " + hotel.getName() + " is fully booked on " + night + ". Please try other dates.");
            }
            row.reserve();
            touched.add(row);
        }
        inventory.saveAll(touched);

        int nights = pricing.nights(request.checkIn(), request.checkOut());
        BigDecimal total = pricing.total(hotel.getPricePerNight(), nights);
        Booking booking = new Booking(newReference(), hotel, request.guestName().trim(), request.email(),
                request.checkIn(), request.checkOut(), nights, total, LocalDateTime.now(clock));
        bookings.save(booking);
        return toView(booking);
    }

    @Transactional(readOnly = true)
    public BookingView lookup(String reference, String email) {
        return toView(find(normalise(reference), email));
    }

    @Transactional
    public BookingView cancel(String reference, String email) {
        String ref = normalise(reference);
        Long hotelId = bookings.findHotelIdByReference(ref)
                .orElseThrow(() -> ApiException.notFound("BOOKING_NOT_FOUND", NOT_FOUND_MSG));
        hotels.findByIdForUpdate(hotelId)   // same lock as create(): no cancel/book races
                .orElseThrow(() -> ApiException.notFound("BOOKING_NOT_FOUND", NOT_FOUND_MSG));

        Booking booking = find(ref, email);
        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw ApiException.conflict("ALREADY_CANCELLED", "This booking has already been cancelled");
        }
        LocalDateTime now = LocalDateTime.now(clock);
        if (!now.isBefore(refunds.checkInMoment(booking.getCheckIn()))) {
            throw ApiException.conflict("STAY_STARTED", "This stay has already started and can no longer be cancelled");
        }

        List<RoomInventory> rows = inventory.findRange(hotelId, booking.getCheckIn(), booking.getCheckOut());
        rows.forEach(RoomInventory::release);
        inventory.saveAll(rows);

        int percent = refunds.refundPercent(now, booking.getCheckIn());
        booking.cancel(refunds.refundAmount(booking.getTotalAmount(), percent), now);
        bookings.save(booking);
        return toView(booking);
    }

    private Booking find(String reference, String email) {
        String wanted = email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
        return bookings.findByReference(reference)
                .filter(b -> b.getEmail().equals(wanted))
                .orElseThrow(() -> ApiException.notFound("BOOKING_NOT_FOUND", NOT_FOUND_MSG));
    }

    private String normalise(String reference) {
        return reference == null ? "" : reference.trim().toUpperCase(Locale.ROOT);
    }

    private String newReference() {
        String ref;
        do {
            StringBuilder sb = new StringBuilder("WL-");
            for (int i = 0; i < 8; i++) sb.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
            ref = sb.toString();
        } while (bookings.existsByReference(ref));
        return ref;
    }

    private BookingView toView(Booking b) {
        LocalDateTime now = LocalDateTime.now(clock);
        boolean cancellable = b.getStatus() == BookingStatus.CONFIRMED
                && now.isBefore(refunds.checkInMoment(b.getCheckIn()));
        PolicyView policy = cancellable ? refunds.policy(b.getCheckIn(), now) : null;
        BigDecimal refundNow = cancellable ? refunds.refundAmount(b.getTotalAmount(), policy.refundPercentNow()) : null;
        return new BookingView(b.getReference(), b.getHotelId(), b.getHotelName(), b.getHotelLocation(),
                b.getGuestName(), b.getEmail(), b.getCheckIn(), b.getCheckOut(), b.getNights(),
                b.getTotalAmount(), b.getStatus().name(), b.getCreatedAt(), b.getCancelledAt(),
                b.getRefundAmount(), cancellable, policy, refundNow);
    }
}
