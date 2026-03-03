// Response DTO - what frontend sees
package com.sewmi.sewmi_backend.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class CustomerResponse {
    private String id;
    private String fullName;
    private String email;
    private String phone;
    private String address;
    private String nicNumber;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}