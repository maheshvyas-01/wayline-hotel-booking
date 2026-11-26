package com.wayline.stay.service;

import com.wayline.stay.dto.Dtos.PolicyView;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import org.springframework.stereotype.Component;

/**
 * Cancellation terms ("Clear Terms" feature). Check-in time is 14:00.
 *  - 48h or more before check-in: 100% refund
 *  - 24h to 48h before check-in:  50% refund
 *  - less than 24h:               no refund
 */
@Component
public class RefundPolicy {
    private static final LocalTime CHECK_IN_TIME = LocalTime.of(14, 0);

    public LocalDateTime checkInMoment(LocalDate checkIn) {
        return checkIn.atTime(CHECK_IN_TIME);
    }

    public LocalDateTime freeUntil(LocalDate checkIn) {
        return checkInMoment(checkIn).minusHours(48);
    }

    public LocalDateTime partialUntil(LocalDate checkIn) {
        return checkInMoment(checkIn).minusHours(24);
    }

    public int refundPercent(LocalDateTime now, LocalDate checkIn) {
        if (!now.isAfter(freeUntil(checkIn))) return 100;
        if (!now.isAfter(partialUntil(checkIn))) return 50;
        return 0;
    }

    public BigDecimal refundAmount(BigDecimal total, int percent) {
        return total.multiply(BigDecimal.valueOf(percent))
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
    }

    public PolicyView policy(LocalDate checkIn, LocalDateTime now) {
        return new PolicyView(freeUntil(checkIn), partialUntil(checkIn), refundPercent(now, checkIn));
    }
}
