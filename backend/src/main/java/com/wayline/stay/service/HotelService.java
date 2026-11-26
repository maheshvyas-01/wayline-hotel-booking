package com.wayline.stay.service;

import com.wayline.stay.common.ApiException;
import com.wayline.stay.domain.Hotel;
import com.wayline.stay.dto.Dtos.HotelView;
import com.wayline.stay.dto.Dtos.QuoteView;
import com.wayline.stay.dto.Dtos.StayOption;
import com.wayline.stay.repository.HotelRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class HotelService {
    private final HotelRepository hotels;
    private final AvailabilityService availability;
    private final PricingService pricing;
    private final RefundPolicy refunds;
    private final DateRules rules;
    private final Clock clock;

    public HotelService(HotelRepository hotels, AvailabilityService availability, PricingService pricing,
                        RefundPolicy refunds, DateRules rules, Clock clock) {
        this.hotels = hotels;
        this.availability = availability;
        this.pricing = pricing;
        this.refunds = refunds;
        this.rules = rules;
        this.clock = clock;
    }

    public List<HotelView> search(String location, LocalDate checkIn, LocalDate checkOut) {
        boolean withDates = checkIn != null || checkOut != null;
        if (withDates) rules.validateStay(checkIn, checkOut);
        List<Hotel> found = (location == null || location.isBlank())
                ? hotels.findAll(Sort.by("name"))
                : hotels.findByLocationContainingIgnoreCaseOrderByNameAsc(location.trim());
        return found.stream().map(h -> toView(h, withDates ? checkIn : null, withDates ? checkOut : null)).toList();
    }

    public List<String> locations() {
        return hotels.findLocations();
    }

    public HotelView get(Long id, LocalDate checkIn, LocalDate checkOut) {
        boolean withDates = checkIn != null || checkOut != null;
        if (withDates) rules.validateStay(checkIn, checkOut);
        return toView(find(id), checkIn, checkOut);
    }

    public QuoteView quote(Long id, LocalDate checkIn, LocalDate checkOut) {
        rules.validateStay(checkIn, checkOut);
        Hotel hotel = find(id);
        int nights = pricing.nights(checkIn, checkOut);
        return new QuoteView(hotel.getId(), hotel.getName(), checkIn, checkOut, nights,
                hotel.getPricePerNight(), pricing.total(hotel.getPricePerNight(), nights),
                availability.availableRooms(hotel, checkIn, checkOut),
                refunds.policy(checkIn, LocalDateTime.now(clock)));
    }

    public List<StayOption> alternatives(Long id, LocalDate checkIn, LocalDate checkOut) {
        rules.validateStay(checkIn, checkOut);
        return availability.alternatives(find(id), checkIn, checkOut);
    }

    private Hotel find(Long id) {
        return hotels.findById(id)
                .orElseThrow(() -> ApiException.notFound("HOTEL_NOT_FOUND", "Hotel not found"));
    }

    private HotelView toView(Hotel h, LocalDate checkIn, LocalDate checkOut) {
        List<String> amenities = Arrays.stream(h.getAmenities().split(",")).map(String::trim).toList();
        Integer rooms = null;
        Integer nights = null;
        java.math.BigDecimal total = null;
        if (checkIn != null && checkOut != null) {
            rooms = availability.availableRooms(h, checkIn, checkOut);
            nights = pricing.nights(checkIn, checkOut);
            total = pricing.total(h.getPricePerNight(), nights);
        }
        return new HotelView(h.getId(), h.getName(), h.getLocation(), h.getDescription(), amenities,
                h.getPricePerNight(), h.getTotalRooms(), rooms, nights, total);
    }
}
