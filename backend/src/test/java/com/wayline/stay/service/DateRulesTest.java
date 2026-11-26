package com.wayline.stay.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.wayline.stay.common.ApiException;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;

class DateRulesTest {
    // "Now" is 1 June 2026, 10:00 IST
    private final Clock clock = Clock.fixed(Instant.parse("2026-06-01T04:30:00Z"), ZoneId.of("Asia/Kolkata"));
    private final DateRules rules = new DateRules(clock);

    @Test
    void acceptsTodayAsCheckIn() {
        assertDoesNotThrow(() -> rules.validateStay(LocalDate.of(2026, 6, 1), LocalDate.of(2026, 6, 2)));
    }

    @Test
    void rejectsCheckInInThePast() {
        ApiException ex = assertThrows(ApiException.class,
                () -> rules.validateStay(LocalDate.of(2026, 5, 31), LocalDate.of(2026, 6, 2)));
        assertEquals("INVALID_DATES", ex.getCode());
    }

    @Test
    void rejectsCheckOutNotAfterCheckIn() {
        assertThrows(ApiException.class,
                () -> rules.validateStay(LocalDate.of(2026, 6, 5), LocalDate.of(2026, 6, 5)));
        assertThrows(ApiException.class,
                () -> rules.validateStay(LocalDate.of(2026, 6, 5), LocalDate.of(2026, 6, 4)));
    }

    @Test
    void rejectsMissingDatesAndOverlongStays() {
        assertThrows(ApiException.class, () -> rules.validateStay(null, LocalDate.of(2026, 6, 4)));
        assertThrows(ApiException.class,
                () -> rules.validateStay(LocalDate.of(2026, 6, 5), LocalDate.of(2026, 8, 5)));
    }
}
