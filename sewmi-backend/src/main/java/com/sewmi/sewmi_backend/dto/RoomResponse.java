package com.sewmi.sewmi_backend.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class RoomResponse {
    private String id;
    private String roomNumber;
    private String roomName;
    private String roomType;
    private String description;
    private String imageUrl;
    private BigDecimal pricePerNight;
    private Integer capacity;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}