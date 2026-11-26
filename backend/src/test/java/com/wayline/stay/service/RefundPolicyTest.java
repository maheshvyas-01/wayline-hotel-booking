package com.wayline.stay.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;

class RefundPolicyTest {
    private final RefundPolicy policy = new RefundPolicy();
    private final LocalDate checkIn = LocalDate.of(2026, 6, 10); // check-in moment: 10 Jun 14:00

    @Test
    void fullRefundUpTo48HoursBefore() {
        assertEquals(100, policy.refundPercent(LocalDateTime.of(2026, 6, 1, 9, 0), checkIn));
        assertEquals(100, policy.refundPercent(LocalDateTime.of(2026, 6, 8, 14, 0), checkIn));
    }

    @Test
    void halfRefundBetween48And24HoursBefore() {
        assertEquals(50, policy.refundPercent(LocalDateTime.of(2026, 6, 8, 14, 1), checkIn));
        assertEquals(50, policy.refundPercent(LocalDateTime.of(2026, 6, 9, 14, 0), checkIn));
    }

    @Test
    void noRefundInsideLast24Hours() {
        assertEquals(0, policy.refundPercent(LocalDateTime.of(2026, 6, 9, 14, 1), checkIn));
        assertEquals(0, policy.refundPercent(LocalDateTime.of(2026, 6, 10, 9, 0), checkIn));
    }

    @Test
    void refundAmountFollowsPercent() {
        BigDecimal total = new BigDecimal("12600.00");
        assertEquals(new BigDecimal("12600.00"), policy.refundAmount(total, 100));
        assertEquals(new BigDecimal("6300.00"), policy.refundAmount(total, 50));
        assertEquals(new BigDecimal("0.00"), policy.refundAmount(total, 0));
    }
}
