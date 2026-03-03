// Request DTO for create / update
package com.sewmi.sewmi_backend.dto;

import lombok.Data;

import java.math.BigDecimal;

@Data
public class RoomRequest {
    private String roomName;
    private String roomType;
    private String description;
    private String imageUrl;
    private BigDecimal pricePerNight;
    private Integer capacity;
}