package com.sewmi.sewmi_backend.controller;

import com.sewmi.sewmi_backend.dto.RoomRequest;
import com.sewmi.sewmi_backend.dto.RoomResponse;
import com.sewmi.sewmi_backend.service.RoomService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/rooms")
@RequiredArgsConstructor
public class RoomController {

    private final RoomService roomService;

    // Create
    @PostMapping
    public ResponseEntity<RoomResponse> createRoom(@RequestBody RoomRequest request) {
        RoomResponse response = roomService.createRoom(request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    // Read all active
    @GetMapping
    public ResponseEntity<List<RoomResponse>> getAllRooms() {
        return ResponseEntity.ok(roomService.getAllActiveRooms());
    }

    // Read one by room number
    @GetMapping("/{roomNumber}")
    public ResponseEntity<RoomResponse> getRoom(@PathVariable String roomNumber) {
        Optional<RoomResponse> room = roomService.getRoomByRoomNumber(roomNumber);
        return room.map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Update
    @PutMapping("/{roomNumber}")
    public ResponseEntity<RoomResponse> updateRoom(
            @PathVariable String roomNumber,
            @RequestBody RoomRequest request) {
        RoomResponse updated = roomService.updateRoom(roomNumber, request);
        return ResponseEntity.ok(updated);
    }

    // Soft delete
    @DeleteMapping("/{roomNumber}")
    public ResponseEntity<Void> deleteRoom(@PathVariable String roomNumber) {
        roomService.softDeleteRoom(roomNumber);
        return ResponseEntity.noContent().build();
    }
}