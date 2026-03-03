// Request DTO - for create / update
package com.sewmi.sewmi_backend.dto;

import lombok.Data;

@Data
public class CustomerRequest {
    private String fullName;
    private String email;
    private String phone;
    private String address;
    private String nicNumber;
}