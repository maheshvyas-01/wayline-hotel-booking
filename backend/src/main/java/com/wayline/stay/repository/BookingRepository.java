package com.wayline.stay.repository;

import com.wayline.stay.domain.Booking;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    Optional<Booking> findByReference(String reference);

    boolean existsByReference(String reference);

    @Query("select b.hotelId from Booking b where b.reference = :reference")
    Optional<Long> findHotelIdByReference(@Param("reference") String reference);
}
