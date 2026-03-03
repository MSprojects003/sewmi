package com.sewmi.sewmi_backend.service;

import com.sewmi.sewmi_backend.dto.RoomRequest;
import com.sewmi.sewmi_backend.dto.RoomResponse;
import com.sewmi.sewmi_backend.entity.Room;
import com.sewmi.sewmi_backend.repository.RoomRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class RoomService {

    private final RoomRepository roomRepository;
    private static final SecureRandom random = new SecureRandom();

    public RoomResponse createRoom(RoomRequest request) {
        // Generate unique 4-digit room number
        String roomNumber = generateUniqueRoomNumber();

        Room room = Room.builder()
                .roomNumber(roomNumber)
                .roomName(request.getRoomName())
                .roomType(request.getRoomType())
                .description(request.getDescription())
                .imageUrl(request.getImageUrl())
                .pricePerNight(request.getPricePerNight())
                .capacity(request.getCapacity())
                .isDeleted(false)
                .build();

        Room saved = roomRepository.save(room);

        return mapToResponse(saved);
    }

    public List<RoomResponse> getAllActiveRooms() {
        return roomRepository.findAllActiveRooms()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public Optional<RoomResponse> getRoomByRoomNumber(String roomNumber) {
        return roomRepository.findActiveByRoomNumber(roomNumber)
                .map(this::mapToResponse);
    }

    public RoomResponse updateRoom(String roomNumber, RoomRequest request) {
        Room room = roomRepository.findActiveByRoomNumber(roomNumber)
                .orElseThrow(() -> new RuntimeException("Room not found or deleted: " + roomNumber));

        // Update only provided fields
        if (request.getRoomName() != null) room.setRoomName(request.getRoomName());
        if (request.getRoomType() != null) room.setRoomType(request.getRoomType());
        if (request.getDescription() != null) room.setDescription(request.getDescription());
        if (request.getImageUrl() != null) room.setImageUrl(request.getImageUrl());
        if (request.getPricePerNight() != null) room.setPricePerNight(request.getPricePerNight());
        if (request.getCapacity() != null) room.setCapacity(request.getCapacity());

        Room updated = roomRepository.save(room);
        return mapToResponse(updated);
    }

    public void softDeleteRoom(String roomNumber) {
        Room room = roomRepository.findActiveByRoomNumber(roomNumber)
                .orElseThrow(() -> new RuntimeException("Room not found or already deleted: " + roomNumber));

        room.setDeleted(true);
        roomRepository.save(room);
    }

    // Helpers
    private String generateUniqueRoomNumber() {
        int attempts = 0;
        final int MAX_ATTEMPTS = 20;

        while (attempts < MAX_ATTEMPTS) {
            int num = 1000 + random.nextInt(9000); // 1000–9999
            String candidate = String.valueOf(num);

            if (!roomRepository.existsByRoomNumberAndIsDeletedFalse(candidate)) {
                return candidate;
            }
            attempts++;
        }
        throw new RuntimeException("Could not generate unique room number after " + MAX_ATTEMPTS + " attempts");
    }

    private RoomResponse mapToResponse(Room room) {
        RoomResponse res = new RoomResponse();
        res.setId(room.getId());
        res.setRoomNumber(room.getRoomNumber());
        res.setRoomName(room.getRoomName());
        res.setRoomType(room.getRoomType());
        res.setDescription(room.getDescription());
        res.setImageUrl(room.getImageUrl());
        res.setPricePerNight(room.getPricePerNight());
        res.setCapacity(room.getCapacity());
        res.setCreatedAt(room.getCreatedAt());
        res.setUpdatedAt(room.getUpdatedAt());
        return res;
    }
}