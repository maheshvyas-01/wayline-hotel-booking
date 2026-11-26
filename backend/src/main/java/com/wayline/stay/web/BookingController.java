package com.wayline.stay.web;

import com.wayline.stay.dto.Dtos.BookingRequest;
import com.wayline.stay.dto.Dtos.BookingView;
import com.wayline.stay.dto.Dtos.EmailRequest;
import com.wayline.stay.service.BookingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {
    private final BookingService service;

    public BookingController(BookingService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BookingView create(@Valid @RequestBody BookingRequest request) {
        return service.create(request);
    }

    // POST (not GET) so the email never appears in URLs or server logs.
    @PostMapping("/{reference}/lookup")
    public BookingView lookup(@PathVariable String reference, @Valid @RequestBody EmailRequest body) {
        return service.lookup(reference, body.email());
    }

    @PostMapping("/{reference}/cancel")
    public BookingView cancel(@PathVariable String reference, @Valid @RequestBody EmailRequest body) {
        return service.cancel(reference, body.email());
    }
}
