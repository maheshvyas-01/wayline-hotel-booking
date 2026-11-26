package com.wayline.stay.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class PricingServiceTest {
    private final PricingService pricing = new PricingService();

    @Test
    void countsNightsBetweenCheckInAndCheckOut() {
        assertEquals(3, pricing.nights(LocalDate.of(2026, 6, 10), LocalDate.of(2026, 6, 13)));
        assertEquals(1, pricing.nights(LocalDate.of(2026, 6, 30), LocalDate.of(2026, 7, 1)));
    }

    @Test
    void totalIsNightsTimesRateWithTwoDecimals() {
        BigDecimal total = pricing.total(new BigDecimal("4200.00"), 3);
        assertEquals(new BigDecimal("12600.00"), total);
        assertEquals(new BigDecimal("3999.50"), pricing.total(new BigDecimal("3999.50"), 1));
    }
}
