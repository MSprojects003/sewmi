"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, CheckCircle2, Loader2, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import apiClient from "@/api/apiClient";

// ── Types ─────────────────────────────────────────────────────────────
type BookingStatus = "PENDING" | "CHECKED_IN" | "CHECKED_OUT" | "CANCELLED";

type Booking = {
  id: string;
  customerId: string;
  roomId: string;           // roomNumber
  checkInDate: string;      // "yyyy-MM-dd"
  checkOutDate: string;
  totalPrice: number;
  status: BookingStatus;
  createdAt?: string;
  // joined fields (if backend provides them, otherwise we enrich client-side)
  customerName?: string;
  roomName?: string;
};

type Customer = {
  id: string;
  fullName: string;
};

type Room = {
  id: string;
  roomNumber: string;
  roomName: string;
};

// ── Helpers ───────────────────────────────────────────────────────────
const formatDate = (dateStr: string) =>
  new Date(dateStr).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const isCheckoutToday = (dateStr: string) => {
  const today = new Date();
  const checkout = new Date(dateStr);
  return (
    checkout.getFullYear() === today.getFullYear() &&
    checkout.getMonth() === today.getMonth() &&
    checkout.getDate() === today.getDate()
  );
};

const isOverdue = (dateStr: string, status: BookingStatus) => {
  if (status === "CHECKED_OUT" || status === "CANCELLED") return false;
  return new Date(dateStr) < new Date();
};

export default function Reservations() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");

  // ── Fetch Bookings ───────────────────────────────────────────────
  const { data: bookings = [], isLoading: bookingsLoading, isError } = useQuery<Booking[]>({
    queryKey: ["bookings"],
    queryFn: async () => {
      const res = await apiClient.get<Booking[]>("/bookings");
      return res.data;
    },
  });

  // ── Fetch Customers (for name lookup) ───────────────────────────
  const { data: customers = [] } = useQuery<Customer[]>({
    queryKey: ["customers"],
    queryFn: async () => {
      const res = await apiClient.get<Customer[]>("/customers");
      return res.data;
    },
  });

  // ── Fetch Rooms (for name lookup) ───────────────────────────────
  const { data: rooms = [] } = useQuery<Room[]>({
    queryKey: ["rooms"],
    queryFn: async () => {
      const res = await apiClient.get<Room[]>("/rooms");
      return res.data;
    },
  });

  // ── Enrich bookings with customer & room names ───────────────────
  const enrichedBookings = bookings.map((b) => ({
    ...b,
    customerName:
      customers.find((c) => c.id === b.customerId)?.fullName ?? b.customerId,
    roomName:
      rooms.find((r) => r.roomNumber === b.roomId)?.roomName ?? b.roomId,
  }));

  // ── Update Status Mutation ───────────────────────────────────────
  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: BookingStatus }) => {
      await apiClient.patch(`/bookings/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      toast.success("Booking status updated successfully.");
    },
    onError: () => {
      toast.error("Failed to update status. Please try again.");
    },
  });

  const handleMarkCheckedOut = (id: string) => {
    updateStatusMutation.mutate({ id, status: "CHECKED_OUT" });
  };

  // ── Filter ───────────────────────────────────────────────────────
  const filteredBookings = enrichedBookings.filter(
    (b) =>
      b.customerName?.toLowerCase().includes(search.toLowerCase()) ||
      b.roomName?.toLowerCase().includes(search.toLowerCase()) ||
      b.id.toLowerCase().includes(search.toLowerCase()) ||
      b.roomId.includes(search)
  );

  // ── Status Badge ─────────────────────────────────────────────────
  const getStatusBadge = (booking: (typeof enrichedBookings)[0]) => {
    const overdue = isOverdue(booking.checkOutDate, booking.status);
    const checkoutToday = isCheckoutToday(booking.checkOutDate);

    if (booking.status === "CHECKED_OUT") {
      return (
        <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
          Checked Out
        </Badge>
      );
    }
    if (booking.status === "CANCELLED") {
      return <Badge variant="destructive">Cancelled</Badge>;
    }
    if (overdue) {
      return (
        <Badge className="bg-red-100 text-red-800 hover:bg-red-100 animate-pulse">
          Overdue
        </Badge>
      );
    }
    if (checkoutToday) {
      return (
        <Badge className="bg-orange-100 text-orange-800 hover:bg-orange-100">
          Due Today
        </Badge>
      );
    }
    return <Badge variant="secondary">Pending</Badge>;
  };

  // ── Row highlight for checkout today ─────────────────────────────
  const getRowClass = (booking: (typeof enrichedBookings)[0]) => {
    if (booking.status === "CHECKED_OUT" || booking.status === "CANCELLED") return "";
    if (isOverdue(booking.checkOutDate, booking.status))
      return "bg-red-50 hover:bg-red-100 border-l-4 border-l-red-500";
    if (isCheckoutToday(booking.checkOutDate))
      return "bg-orange-50 hover:bg-orange-100 border-l-4 border-l-orange-400";
    return "hover:bg-muted/50";
  };

  // ── Loading / Error ──────────────────────────────────────────────
  if (bookingsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading reservations...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">Reservations</h1>
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          Failed to load reservations. Please try again.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Reservations</h1>
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by customer, room or ID..."
            className="pl-9 bg-background"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-orange-300 inline-block" />
          Checkout today
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-red-400 inline-block" />
          Overdue
        </span>
      </div>

      {/* Table Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">All Reservations</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-20">ID</TableHead>
                  <TableHead>Check-in</TableHead>
                  <TableHead>Check-out</TableHead>
                  <TableHead className="text-right">Total (LKR)</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Room</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-44 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBookings.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                      No reservations found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredBookings.map((booking) => (
                    <TableRow key={booking.id} className={`transition-colors ${getRowClass(booking)}`}>
                      <TableCell className="font-mono text-xs">{booking.id.slice(-6)}</TableCell>
                      <TableCell>{formatDate(booking.checkInDate)}</TableCell>

                      {/* ✅ Red warning if checkout is today */}
                      <TableCell>
                        <span className={`flex items-center gap-1 ${
                          isCheckoutToday(booking.checkOutDate) &&
                          booking.status !== "CHECKED_OUT"
                            ? "text-orange-600 font-semibold"
                            : isOverdue(booking.checkOutDate, booking.status)
                            ? "text-red-600 font-semibold"
                            : ""
                        }`}>
                          {(isCheckoutToday(booking.checkOutDate) ||
                            isOverdue(booking.checkOutDate, booking.status)) &&
                            booking.status !== "CHECKED_OUT" && (
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            )}
                          {formatDate(booking.checkOutDate)}
                        </span>
                      </TableCell>

                      <TableCell className="text-right font-medium">
                        {Number(booking.totalPrice).toLocaleString()}
                      </TableCell>
                      <TableCell>{booking.customerName}</TableCell>
                      <TableCell>{booking.roomName}</TableCell>
                      <TableCell>{getStatusBadge(booking)}</TableCell>
                      <TableCell className="text-right">
                        {booking.status === "PENDING" || booking.status === "CHECKED_IN" ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-1"
                            disabled={updateStatusMutation.isPending}
                            onClick={() => handleMarkCheckedOut(booking.id)}
                          >
                            {updateStatusMutation.isPending ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                            Mark Checked Out
                          </Button>
                        ) : (
                          <Button variant="ghost" size="sm" disabled
                            className="text-muted-foreground">
                            {booking.status === "CANCELLED" ? "Cancelled" : "Checked Out"}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="mt-4 text-sm text-muted-foreground text-right">
            Showing {filteredBookings.length} of {bookings.length} reservations
          </div>
        </CardContent>
      </Card>
    </div>
  );
}