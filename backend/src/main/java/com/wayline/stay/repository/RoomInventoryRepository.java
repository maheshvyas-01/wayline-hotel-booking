package com.wayline.stay.repository;

import com.wayline.stay.domain.RoomInventory;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RoomInventoryRepository extends JpaRepository<RoomInventory, Long> {

    /** Nights in [checkIn, checkOut): the check-out night itself is NOT occupied. */
    @Query("select i from RoomInventory i where i.hotelId = :hotelId and i.night >= :checkIn and i.night < :checkOut")
    List<RoomInventory> findRange(@Param("hotelId") Long hotelId,
                                  @Param("checkIn") LocalDate checkIn,
                                  @Param("checkOut") LocalDate checkOut);
}
