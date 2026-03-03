"use client";

import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter,
  SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Edit, Upload, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import apiClient from "@/api/apiClient";
import type { Room, RoomRequest } from "@/types";

const BACKEND_URL = "http://localhost:8080";

type EditRoomSheetProps = {
  room: Room;
  onUpdateRoom: (updatedRoom: Room) => void;
  trigger?: React.ReactNode;
};

export function EditRoomSheet({ room, onUpdateRoom, trigger }: EditRoomSheetProps) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [roomName, setRoomName] = useState(room.roomName);
  const [roomType, setRoomType] = useState(room.roomType);
  const [description, setDescription] = useState(room.description);
  const [price, setPrice] = useState(room.pricePerNight.toString());
  const [capacity, setCapacity] = useState(room.capacity.toString());
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");

  // ✅ Fix: resolve full image URL for preview
  const resolveImageUrl = (url?: string) => {
    if (!url) return "";
    if (url.startsWith("http")) return url;
    return `${BACKEND_URL}${url}`;
  };

  useEffect(() => {
    if (open) {
      setRoomName(room.roomName);
      setRoomType(room.roomType);
      setDescription(room.description);
      setPrice(room.pricePerNight.toString());
      setCapacity(room.capacity.toString());
      setSelectedFile(null);
      setPreviewUrl(resolveImageUrl(room.imageUrl)); // ✅ full URL
    }
  }, [open, room]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // ── Image Upload Mutation ──────────────────────────────────
  const uploadImageMutation = useMutation<string, Error, File>({
    mutationFn: async (file: File) => {
      const data = new FormData();
      data.append("file", file);
      const res = await apiClient.post<string>("/upload/room-image", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return res.data;
    },
  });

  // ── Update Room Mutation ───────────────────────────────────
  const updateRoomMutation = useMutation<Room, Error, RoomRequest>({
    mutationFn: async (payload: RoomRequest) => {
      const res = await apiClient.put<Room>(`/rooms/${room.roomNumber}`, payload);
      return res.data;
    },
    onSuccess: (updatedRoom) => {
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
      toast.success(`Room "${updatedRoom.roomName}" updated successfully!`);
      onUpdateRoom(updatedRoom);
      setOpen(false);
    },
    onError: () => {
      toast.error("Failed to update room. Please try again.");
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be less than 5MB");
      return;
    }

    // Cleanup previous blob URL
    if (previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file)); // ✅ blob URL for instant preview
  };

  const removeFile = () => {
    if (previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(resolveImageUrl(room.imageUrl)); // revert to original
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!roomName.trim() || !price || !capacity) {
      toast.error("Please fill in all required fields");
      return;
    }

    let imageUrl = room.imageUrl; // keep existing by default

    // Upload new image if selected
    if (selectedFile) {
      try {
        imageUrl = await uploadImageMutation.mutateAsync(selectedFile);
      } catch {
        toast.error("Image upload failed. Please try again.");
        return;
      }
    }

    const payload: RoomRequest = {
      roomName: roomName.trim(),
      roomType: roomType.trim(),
      description: description.trim(),
      pricePerNight: Number(price),
      capacity: Number(capacity),
      imageUrl,
    };

    updateRoomMutation.mutate(payload);
  };

  const isPending = uploadImageMutation.isPending || updateRoomMutation.isPending;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        {trigger || (
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Edit className="h-4 w-4" />
            <span className="sr-only">Edit room</span>
          </Button>
        )}
      </SheetTrigger>

      <SheetContent side="right" className="w-full sm:max-w-md max-h-screen overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Edit Room</SheetTitle>
          <SheetDescription>
            Update the room details. You can replace the image if needed.
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          <div className="space-y-2">
            <Label htmlFor="roomName">Room Name *</Label>
            <Input id="roomName" value={roomName}
              onChange={(e) => setRoomName(e.target.value)} required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="roomType">Room Type *</Label>
            <Input id="roomType" value={roomType}
              onChange={(e) => setRoomType(e.target.value)} required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input id="description" value={description}
              onChange={(e) => setDescription(e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="price">Price/Night (LKR) *</Label>
              <Input id="price" type="number" min="0" step="0.01"
                value={price} onChange={(e) => setPrice(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="capacity">Capacity *</Label>
              <Input id="capacity" type="number" min="1"
                value={capacity} onChange={(e) => setCapacity(e.target.value)} required />
            </div>
          </div>

          {/* Image Section */}
          <div className="space-y-3">
            <Label>Room Image</Label>

            {/* ✅ Always show image box - placeholder if no image */}
            <div className="relative rounded-lg overflow-hidden border border-border bg-muted/20">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Room preview"
                  className="w-full h-48 object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      "https://via.placeholder.com/400x200?text=No+Image";
                  }}
                />
              ) : (
                <div className="w-full h-48 flex items-center justify-center text-muted-foreground text-sm">
                  No image uploaded
                </div>
              )}
              {selectedFile && (
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2 h-7 w-7 rounded-full"
                  onClick={removeFile}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>

            <label
              htmlFor="edit-dropzone-file"
              className={cn(
                "flex flex-col items-center justify-center w-full h-28",
                "border-2 border-dashed rounded-lg cursor-pointer",
                "bg-muted/40 hover:bg-muted/60 transition-colors border-border text-sm"
              )}
            >
              <Upload className="w-7 h-7 text-muted-foreground mb-1" />
              <p><span className="font-semibold">Click</span> to upload new image</p>
              <p className="text-xs text-muted-foreground mt-1">PNG, JPG, max 5MB</p>
              <Input
                id="edit-dropzone-file"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </label>
          </div>

          <SheetFooter className="mt-8">
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? (
                <><Loader2 className="h-4 w-4 animate-spin mr-2" />Saving...</>
              ) : (
                "Save Changes"
              )}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}