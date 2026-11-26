package com.wayline.stay.web;

import com.wayline.stay.dto.Dtos.HotelView;
import com.wayline.stay.dto.Dtos.QuoteView;
import com.wayline.stay.dto.Dtos.StayOption;
import com.wayline.stay.service.HotelService;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/hotels")
public class HotelController {
    private final HotelService service;

    public HotelController(HotelService service) {
        this.service = service;
    }

    @GetMapping
    public List<HotelView> search(@RequestParam(required = false) String location,
                                  @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate checkIn,
                                  @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate checkOut) {
        return service.search(location, checkIn, checkOut);
    }

    @GetMapping("/locations")
    public List<String> locations() {
        return service.locations();
    }

    @GetMapping("/{id}")
    public HotelView get(@PathVariable Long id,
                         @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate checkIn,
                         @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate checkOut) {
        return service.get(id, checkIn, checkOut);
    }

    @GetMapping("/{id}/quote")
    public QuoteView quote(@PathVariable Long id,
                           @RequestParam @DateTimeFormat(iso = ISO.DATE) LocalDate checkIn,
                           @RequestParam @DateTimeFormat(iso = ISO.DATE) LocalDate checkOut) {
        return service.quote(id, checkIn, checkOut);
    }

    @GetMapping("/{id}/alternatives")
    public List<StayOption> alternatives(@PathVariable Long id,
                                         @RequestParam @DateTimeFormat(iso = ISO.DATE) LocalDate checkIn,
                                         @RequestParam @DateTimeFormat(iso = ISO.DATE) LocalDate checkOut) {
        return service.alternatives(id, checkIn, checkOut);
    }
}
