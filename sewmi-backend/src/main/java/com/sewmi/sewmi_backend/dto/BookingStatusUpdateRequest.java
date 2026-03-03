// Update status only
package com.sewmi.sewmi_backend.dto;

import com.sewmi.sewmi_backend.entity.BookingStatus;
import lombok.Data;

@Data
public class BookingStatusUpdateRequest {
    private BookingStatus status;
}