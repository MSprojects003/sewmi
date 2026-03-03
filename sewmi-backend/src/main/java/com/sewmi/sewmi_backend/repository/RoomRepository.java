package com.sewmi.sewmi_backend.repository;

import com.sewmi.sewmi_backend.entity.Room;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import java.util.List;
import java.util.Optional;

public interface RoomRepository extends MongoRepository<Room, String> {

    Optional<Room> findByRoomNumberAndIsDeletedFalse(String roomNumber);

    @Query("{ 'isDeleted': false }")
    List<Room> findAllActiveRooms();

    @Query("{ 'roomNumber': ?0, 'isDeleted': false }")
    Optional<Room> findActiveByRoomNumber(String roomNumber);

    boolean existsByRoomNumberAndIsDeletedFalse(String roomNumber);
}