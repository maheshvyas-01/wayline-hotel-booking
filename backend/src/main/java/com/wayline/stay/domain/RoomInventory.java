package com.wayline.stay.domain;

import jakarta.persistence.*;
import java.time.LocalDate;

/** How many rooms of a hotel are already taken on one specific night. */
@Entity
@Table(name = "room_inventory")
public class RoomInventory {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Long hotelId;
    private LocalDate night;
    private int bookedCount;

    protected RoomInventory() { }

    public RoomInventory(Long hotelId, LocalDate night) {
        this.hotelId = hotelId;
        this.night = night;
        this.bookedCount = 0;
    }

    public void reserve() { bookedCount++; }
    public void release() { if (bookedCount > 0) bookedCount--; }

    public Long getHotelId() { return hotelId; }
    public LocalDate getNight() { return night; }
    public int getBookedCount() { return bookedCount; }
}
