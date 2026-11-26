package com.wayline.stay.service;

import com.wayline.stay.common.ApiException;
import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import org.springframework.stereotype.Component;

@Component
public class DateRules {
    public static final int MAX_NIGHTS = 30;
    private final Clock clock;

    public DateRules(Clock clock) {
        this.clock = clock;
    }

    public void validateStay(LocalDate checkIn, LocalDate checkOut) {
        if (checkIn == null || checkOut == null) {
            throw ApiException.badRequest("INVALID_DATES", "Please choose both check-in and check-out dates");
        }
        if (checkIn.isBefore(LocalDate.now(clock))) {
            throw ApiException.badRequest("INVALID_DATES", "Check-in date cannot be in the past");
        }
        if (!checkOut.isAfter(checkIn)) {
            throw ApiException.badRequest("INVALID_DATES", "Check-out must be after check-in");
        }
        if (ChronoUnit.DAYS.between(checkIn, checkOut) > MAX_NIGHTS) {
            throw ApiException.badRequest("INVALID_DATES", "Stays are limited to " + MAX_NIGHTS + " nights");
        }
    }
}
