package com.wayline.stay.repository;

import com.wayline.stay.domain.Hotel;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface HotelRepository extends JpaRepository<Hotel, Long> {

    List<Hotel> findByLocationContainingIgnoreCaseOrderByNameAsc(String location);

    @Query("select distinct h.location from Hotel h order by h.location")
    List<String> findLocations();

    /** SELECT ... FOR UPDATE: serialises concurrent bookings/cancellations of one hotel. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select h from Hotel h where h.id = :id")
    Optional<Hotel> findByIdForUpdate(@Param("id") Long id);
}
