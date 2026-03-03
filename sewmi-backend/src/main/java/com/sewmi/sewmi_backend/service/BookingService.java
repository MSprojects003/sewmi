package com.sewmi.sewmi_backend.service;

import com.sewmi.sewmi_backend.dto.BookingRequest;
import com.sewmi.sewmi_backend.dto.BookingResponse;
import com.sewmi.sewmi_backend.dto.BookingStatusUpdateRequest;
import com.sewmi.sewmi_backend.entity.Booking;
import com.sewmi.sewmi_backend.entity.BookingStatus;
import com.sewmi.sewmi_backend.entity.Room;
import com.sewmi.sewmi_backend.repository.BookingRepository;
import com.sewmi.sewmi_backend.repository.RoomRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BookingService {

    private final BookingRepository bookingRepository;
    private final RoomRepository roomRepository;

    public BookingResponse createBooking(BookingRequest request) {
        // 1. Validate dates
        if (request.getCheckInDate().isAfter(request.getCheckOutDate()) ||
            request.getCheckInDate().isEqual(request.getCheckOutDate())) {
            throw new IllegalArgumentException("Check-in date must be before check-out date");
        }

        // 2. Find room and get price
        Room room = roomRepository.findActiveByRoomNumber(request.getRoomId())
                .orElseThrow(() -> new RuntimeException("Room not found or inactive: " + request.getRoomId()));

        // 3. Check for overlapping bookings
        List<Booking> overlapping = bookingRepository.findOverlappingBookings(
                request.getRoomId(),
                request.getCheckInDate(),
                request.getCheckOutDate()
        );

        if (!overlapping.isEmpty()) {
            throw new RuntimeException("Room is already booked for the selected dates");
        }

        // 4. Calculate total price
        long nights = ChronoUnit.DAYS.between(request.getCheckInDate(), request.getCheckOutDate());
        BigDecimal totalPrice = room.getPricePerNight().multiply(BigDecimal.valueOf(nights));

        // 5. Create booking
        Booking booking = Booking.builder()
                .customerId(request.getCustomerId())
                .roomId(request.getRoomId())
                .checkInDate(request.getCheckInDate())
                .checkOutDate(request.getCheckOutDate())
                .totalPrice(totalPrice)
                .status(BookingStatus.PENDING)
                .build();

        Booking saved = bookingRepository.save(booking);
        return mapToResponse(saved);
    }

    public List<BookingResponse> getAllBookings() {
        return bookingRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public Optional<BookingResponse> getBookingById(String id) {
        return bookingRepository.findById(id)
                .map(this::mapToResponse);
    }

    public BookingResponse updateBookingStatus(String id, BookingStatusUpdateRequest request) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Booking not found: " + id));

        booking.setStatus(request.getStatus());
        Booking updated = bookingRepository.save(booking);
        return mapToResponse(updated);
    }

    private BookingResponse mapToResponse(Booking booking) {
        BookingResponse res = new BookingResponse();
        res.setId(booking.getId());
        res.setCustomerId(booking.getCustomerId());
        res.setRoomId(booking.getRoomId());
        res.setCheckInDate(booking.getCheckInDate());
        res.setCheckOutDate(booking.getCheckOutDate());
        res.setTotalPrice(booking.getTotalPrice());
        res.setStatus(booking.getStatus());
        res.setCreatedAt(booking.getCreatedAt());
        res.setUpdatedAt(booking.getUpdatedAt());
        return res;
    }
    public boolean isRoomAvailable(String roomId, LocalDate checkIn, LocalDate checkOut) {
    List<Booking> overlapping = bookingRepository.findOverlappingBookings(
            roomId, checkIn, checkOut);
    return overlapping.isEmpty();
}
}