"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Search, Loader2 } from "lucide-react";
import { EditRoomSheet } from "@/components/custom/EditRoomSheet";
import { DeleteRoomDialog } from "@/components/custom/DeleteRoomDialog";
import { RoomReservationSheet } from "@/components/custom/RoomReservationSheet";
import RoomForm from "@/components/custom/AddNewRoom";
import apiClient from "@/api/apiClient";
import type { Room } from "@/types";

// ── Type Definitions ────────────────────────────────────────────────
type Reservation = {
  id: number;
  roomId: string;
  roomName: string;
  checkIn: Date;
  checkOut: Date;
  nights: number;
  totalAmount: number;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  nic: string;
  createdAt: Date;
};

export default function Home() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [reservations, setReservations] = useState<Reservation[]>([]);

  // ── Fetch Rooms from API ─────────────────────────────────────────
  const {
    data: rooms = [],
    isLoading,
    isError,
    error,
  } = useQuery<Room[]>({
    queryKey: ["rooms"],
    queryFn: async () => {
      const res = await apiClient.get<Room[]>("/rooms");
      return res.data;
    },
  });

  // ── Update Room Mutation ─────────────────────────────────────────
  const updateRoomMutation = useMutation({
    mutationFn: async (updatedRoom: Room) => {
      const payload = {
        roomName: updatedRoom.roomName,
        roomType: updatedRoom.roomType,
        description: updatedRoom.description,
        imageUrl: updatedRoom.imageUrl,
        pricePerNight: updatedRoom.pricePerNight,
        capacity: updatedRoom.capacity,
      };
      const res = await apiClient.put<Room>(`/rooms/${updatedRoom.roomNumber}`, payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
    },
  });

  // ── Delete Room Mutation ─────────────────────────────────────────
  const deleteRoomMutation = useMutation({
    mutationFn: async (roomNumber: string) => {
      await apiClient.delete(`/rooms/${roomNumber}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
    },
  });

  // ── Handlers ────────────────────────────────────────────────────
  const handleAddRoom = (newRoom: Room) => {
    // RoomForm already calls the API and invalidates ["rooms"]
    // This callback is optional — just for any extra local side-effects
    console.log("Room added:", newRoom);
  };

  const handleUpdateRoom = (updatedRoom: Room) => {
    updateRoomMutation.mutate(updatedRoom);
  };

  const handleDeleteRoom = (id: string) => {
    // id here is roomNumber (what the backend DELETE uses)
    const room = rooms.find((r) => r.id === id);
    if (room) deleteRoomMutation.mutate(room.roomNumber);
  };

  const handleReserve = (newReservation: Reservation) => {
    setReservations((prev) => [...prev, newReservation]);
  };

  // ── Filtered Rooms ──────────────────────────────────────────────
  const filteredRooms = rooms.filter(
    (room) =>
      room.roomName.toLowerCase().includes(search.toLowerCase()) ||
      room.roomNumber.includes(search)
  );

  // ── Loading / Error States ───────────────────────────────────────
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading rooms...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="container mx-auto p-6">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          Failed to load rooms: {(error as Error)?.message || "Unknown error"}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto space-y-6 p-6">
      {/* Header: Search + Add Button */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search rooms by name or number..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <RoomForm onAddRoom={handleAddRoom} />
      </div>

      {/* Rooms Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">No.</TableHead>
              <TableHead>Room</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Price/Night</TableHead>
              <TableHead className="text-center">Capacity</TableHead>
              <TableHead>Image</TableHead>
              <TableHead className="w-32 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {filteredRooms.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                  No rooms found.
                </TableCell>
              </TableRow>
            ) : (
              filteredRooms.map((room) => (
                <TableRow key={room.id}>
                  <TableCell className="font-medium">{room.roomNumber}</TableCell>
                  <TableCell>{room.roomName}</TableCell>
                  <TableCell>{room.roomType}</TableCell>
                  <TableCell className="text-right">
                    LKR {Number(room.pricePerNight).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-center">{room.capacity}</TableCell>
                  <TableCell>
                    <img
                      src={
                        room.imageUrl
                          ? room.imageUrl.startsWith("http")
                            ? room.imageUrl
                            : `http://localhost:8080${room.imageUrl}` // ✅ prepend backend base URL
                          : undefined
                      }
                      alt={room.roomName}
                      className="h-12 w-16 rounded object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          "https://via.placeholder.com/64?text=No+Image";
                      }}
                    />
                  </TableCell>

                  {/* Actions Column */}
                  <TableCell className="text-right flex items-center justify-end gap-2">
                    <EditRoomSheet room={room} onUpdateRoom={handleUpdateRoom} />
                    <DeleteRoomDialog
  roomId={room.id}
  roomName={room.roomName}
  roomNumber={room.roomNumber}   // make sure this is here
  onDelete={handleDeleteRoom}
/>
                    <RoomReservationSheet
  room={{
    id: room.id,
    name: room.roomName,
    price: Number(room.pricePerNight),
    roomNumber: room.roomNumber,   // ✅ add this
  }}
  onReserve={() => console.log("Reserved!")}
/>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Reservations Debug Panel */}
      {reservations.length > 0 && (
        <div className="mt-8 p-4 bg-gray-50 rounded-lg border">
          <h2 className="text-xl font-semibold mb-4">Current Reservations</h2>
          <pre className="text-sm overflow-auto max-h-96">
            {JSON.stringify(reservations, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}