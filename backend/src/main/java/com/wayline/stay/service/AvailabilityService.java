package com.wayline.stay.service;

import com.wayline.stay.domain.Hotel;
import com.wayline.stay.domain.RoomInventory;
import com.wayline.stay.dto.Dtos.StayOption;
import com.wayline.stay.repository.RoomInventoryRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;

/**
 * A stay is available when EVERY night in [checkIn, checkOut) has a free room.
 * Rooms free for the stay = totalRooms - (highest booked count on any of its nights).
 */
@Service
public class AvailabilityService {
    private static final int[] SHIFTS = {-1, 1, -2, 2, -3, 3};
    private static final int MAX_SUGGESTIONS = 3;

    private final RoomInventoryRepository inventory;
    private final PricingService pricing;
    private final Clock clock;

    public AvailabilityService(RoomInventoryRepository inventory, PricingService pricing, Clock clock) {
        this.inventory = inventory;
        this.pricing = pricing;
        this.clock = clock;
    }

    public int availableRooms(Hotel hotel, LocalDate checkIn, LocalDate checkOut) {
        int maxBooked = inventory.findRange(hotel.getId(), checkIn, checkOut).stream()
                .mapToInt(RoomInventory::getBookedCount)
                .max()
                .orElse(0);
        return Math.max(0, hotel.getTotalRooms() - maxBooked);
    }

    /** Smart Dates: nearest same-length windows (+/- 3 days) that still have a room. */
    public List<StayOption> alternatives(Hotel hotel, LocalDate checkIn, LocalDate checkOut) {
        int nights = pricing.nights(checkIn, checkOut);
        List<StayOption> options = new ArrayList<>();
        for (int shift : SHIFTS) {
            LocalDate in = checkIn.plusDays(shift);
            LocalDate out = checkOut.plusDays(shift);
            if (in.isBefore(LocalDate.now(clock))) continue;
            int rooms = availableRooms(hotel, in, out);
            if (rooms > 0) {
                options.add(new StayOption(in, out, rooms,
                        pricing.total(hotel.getPricePerNight(), nights), shift));
            }
            if (options.size() == MAX_SUGGESTIONS) break;
        }
        return options;
    }
}
