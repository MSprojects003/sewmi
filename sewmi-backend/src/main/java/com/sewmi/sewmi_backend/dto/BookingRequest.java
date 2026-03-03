// Create / Request
package com.sewmi.sewmi_backend.dto;

import lombok.Data;

import java.time.LocalDate;

@Data
public class BookingRequest {
    private String customerId;
    private String roomId;
    private LocalDate checkInDate;
    private LocalDate checkOutDate;
}