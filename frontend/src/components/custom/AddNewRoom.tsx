// src/components/custom/AddNewRoom.tsx
"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/api/apiClient";
import type { Room, RoomRequest } from "@/types";
import { AxiosError } from "axios";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { PlusCircle } from "lucide-react";

interface RoomFormProps {
  onAddRoom?: (newRoom: Room) => void;
}

export default function RoomForm({ onAddRoom }: RoomFormProps = {}) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const [formData, setFormData] = useState<RoomRequest>({
    roomName: "",
    roomType: "",
    description: "",
    pricePerNight: 0,
    capacity: 0,
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // ── Image Upload Mutation ──────────────────────────────────
  const uploadImageMutation = useMutation<string, AxiosError<{ message?: string }>, File>({
    mutationFn: async (file: File) => {
      const data = new FormData();
      data.append("file", file);
      const res = await apiClient.post<string>("/upload/room-image", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return res.data;
    },
  });

  // ── Create Room Mutation ───────────────────────────────────
  const createRoomMutation = useMutation<Room, AxiosError<{ message?: string }>, RoomRequest>({
    mutationFn: async (payload: RoomRequest) => {
      const res = await apiClient.post<Room>("/rooms", payload);
      return res.data;
    },
    onSuccess: (createdRoom) => {
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
      resetForm();
      setOpen(false);
      onAddRoom?.(createdRoom);
    },
    onError: (err: AxiosError<{ message?: string }>) => {
      setError(err.response?.data?.message || "Failed to create room. Please try again.");
    },
  });

  const resetForm = () => {
    setFormData({ roomName: "", roomType: "", description: "", pricePerNight: 0, capacity: 0 });
    setImageFile(null);
    setPreview(null);
    setError(null);
  };

  // ── Handlers ────────────────────────────────────────────────
  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image size should be less than 5MB");
      return;
    }

    setImageFile(file);
    setPreview(URL.createObjectURL(file));
    setError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!formData.roomName.trim()) { setError("Room name is required"); return; }
    if (!formData.roomType.trim()) { setError("Room type is required"); return; }
    if (formData.pricePerNight <= 0) { setError("Price must be greater than 0"); return; }
    if (formData.capacity < 1) { setError("Capacity must be at least 1"); return; }

    let imageUrl = "";
    if (imageFile) {
      try {
        imageUrl = await uploadImageMutation.mutateAsync(imageFile);
      } catch {
        setError("Image upload failed. Please try again.");
        return;
      }
    }

    createRoomMutation.mutate({ ...formData, imageUrl: imageUrl || undefined });
  };

  const isPending = createRoomMutation.isPending || uploadImageMutation.isPending;

  // ── JSX ──────────────────────────────────────────────────────
  return (
    <Sheet open={open} onOpenChange={(o) => { setOpen(o); if (!o) resetForm(); }}>
      <SheetTrigger asChild>
        <Button className="gap-2">
          <PlusCircle className="h-4 w-4" />
          Add New Room
        </Button>
      </SheetTrigger>

      <SheetContent side="right" className="w-full sm:max-w-md max-h-screen overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Add New Room</SheetTitle>
          <SheetDescription>
            Fill in the details below to add a new room to the system.
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {/* Error display */}
          {(error || createRoomMutation.error || uploadImageMutation.error) && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm">
              {error ||
                (createRoomMutation.error as AxiosError<{ message?: string }>)?.response?.data?.message ||
                "An unexpected error occurred"}
            </div>
          )}

          {/* Image */}
          <div>
            <label className="block mb-2 font-medium text-gray-700 text-sm">Room Image</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="block w-full text-sm text-gray-900 border border-gray-300 rounded-lg cursor-pointer bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 p-2"
            />
            {preview && (
              <div className="mt-3">
                <img
                  src={preview}
                  alt="Room preview"
                  className="h-40 w-full object-cover rounded-lg border shadow-sm"
                />
              </div>
            )}
          </div>

          {/* Room Name */}
          <div>
            <label className="block mb-1 font-medium text-gray-700 text-sm">
              Room Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Ocean View Deluxe"
              value={formData.roomName}
              onChange={(e) => setFormData({ ...formData, roomName: e.target.value })}
              className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              required
            />
          </div>

          {/* Room Type */}
          <div>
            <label className="block mb-1 font-medium text-gray-700 text-sm">
              Room Type <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Single, Double, Deluxe, Suite"
              value={formData.roomType}
              onChange={(e) => setFormData({ ...formData, roomType: e.target.value })}
              className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block mb-1 font-medium text-gray-700 text-sm">Description</label>
            <textarea
              placeholder="Describe the room features..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full p-2 border rounded-md min-h-[100px] focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>

          {/* Price & Capacity */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block mb-1 font-medium text-gray-700 text-sm">
                Price/Night (LKR) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                placeholder="e.g. 25000"
                value={formData.pricePerNight || ""}
                onChange={(e) => setFormData({ ...formData, pricePerNight: Number(e.target.value) || 0 })}
                min="0"
                step="0.01"
                className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                required
              />
            </div>
            <div>
              <label className="block mb-1 font-medium text-gray-700 text-sm">
                Capacity <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                placeholder="e.g. 2"
                value={formData.capacity || ""}
                onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) || 0 })}
                min="1"
                className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                required
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isPending || !formData.roomName.trim() || formData.pricePerNight <= 0 || formData.capacity < 1}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPending ? "Creating Room..." : "Add Room"}
          </button>
        </form>
      </SheetContent>
    </Sheet>
  );
}