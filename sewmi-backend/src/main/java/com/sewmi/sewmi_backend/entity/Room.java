package com.sewmi.sewmi_backend.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "rooms")
public class Room {

    @Id
    private String id;

    private String roomNumber;          // e.g. "4207" – random 4 digits
    private String roomName;
    private String roomType;            // e.g. "Single", "Double", "Deluxe", "Suite"
    private String description;
    private String imageUrl;            // URL or path to room image
    private String ImagePath;
    private BigDecimal pricePerNight;
    private Integer capacity;           // max persons

    private boolean isDeleted = false;

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;
}