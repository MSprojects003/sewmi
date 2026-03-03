package com.sewmi.sewmi_backend.repository;

import com.sewmi.sewmi_backend.entity.Booking;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import java.time.LocalDate;
import java.util.List;

public interface BookingRepository extends MongoRepository<Booking, String> {

    // Find overlapping bookings for a room in a date range
    @Query("{ 'roomId': ?0, 'status': { $nin: ['CANCELLED'] }, " +
           "'checkInDate': { $lt: ?2 }, 'checkOutDate': { $gt: ?1 } }")
    List<Booking> findOverlappingBookings(String roomId, LocalDate checkIn, LocalDate checkOut);
    List<Booking> findByCustomerId(String customerId);

    List<Booking> findByRoomId(String roomId);
    
}