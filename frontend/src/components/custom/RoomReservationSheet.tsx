"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter,
  SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { CalendarIcon, PlusCircle, Loader2, AlertCircle, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import apiClient from "@/api/apiClient";

// ── Types ────────────────────────────────────────────────────────────
type RoomReservationSheetProps = {
  room: {
    id: string;
    name: string;
    price: number;
    roomNumber: string; // ✅ needed for availability check & booking
  };
  onReserve?: () => void;
};

type CustomerResponse = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  nicNumber: string;
};

type BookingResponse = {
  id: string;
  customerId: string;
  roomId: string;
  checkInDate: string;
  checkOutDate: string;
  totalPrice: number;
  status: string;
};

// ── Component ────────────────────────────────────────────────────────
export function RoomReservationSheet({ room, onReserve }: RoomReservationSheetProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1); // 3 = success

  // Step 1: Dates
  const [checkIn, setCheckIn] = useState<Date | undefined>();
  const [checkOut, setCheckOut] = useState<Date | undefined>();
  const [availabilityStatus, setAvailabilityStatus] = useState<"idle" | "checking" | "available" | "unavailable">("idle");

  // Step 2: Customer info
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [nic, setNic] = useState("");

  const nights =
    checkIn && checkOut
      ? Math.max(0, Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)))
      : 0;

  const totalAmount = nights * room.price;

  const resetForm = () => {
    setStep(1);
    setCheckIn(undefined);
    setCheckOut(undefined);
    setAvailabilityStatus("idle");
    setCustomerName("");
    setPhone("");
    setEmail("");
    setAddress("");
    setNic("");
  };

  // ── Check Availability ───────────────────────────────────────────
  const checkAvailability = async () => {
    if (!checkIn || !checkOut || checkOut <= checkIn) {
      toast.error("Please select valid check-in and check-out dates.");
      return;
    }

    setAvailabilityStatus("checking");

    try {
      // Call backend to check overlapping bookings
      const res = await apiClient.get("/bookings/check-availability", {
        params: {
          roomId: room.roomNumber,
          checkInDate: format(checkIn, "yyyy-MM-dd"),
          checkOutDate: format(checkOut, "yyyy-MM-dd"),
        },
      });

      const isAvailable = res.data.available;

      if (isAvailable) {
        setAvailabilityStatus("available");
      } else {
        setAvailabilityStatus("unavailable");
        toast.error(`Room "${room.name}" is already booked for the selected dates.`);
      }
    } catch {
      setAvailabilityStatus("idle");
      toast.error("Failed to check availability. Please try again.");
    }
  };

  // ── Create Customer Mutation ─────────────────────────────────────
  const createCustomerMutation = useMutation<CustomerResponse, Error, void>({
    mutationFn: async () => {
      const res = await apiClient.post<CustomerResponse>("/customers", {
        fullName: customerName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
        nicNumber: nic.trim(),
      });
      return res.data;
    },
  });

  // ── Create Booking Mutation ──────────────────────────────────────
  const createBookingMutation = useMutation<BookingResponse, Error, string>({
    mutationFn: async (customerId: string) => {
      const res = await apiClient.post<BookingResponse>("/bookings", {
        customerId,
        roomId: room.roomNumber,
        checkInDate: format(checkIn!, "yyyy-MM-dd"),
        checkOutDate: format(checkOut!, "yyyy-MM-dd"),
      });
      return res.data;
    },
    onSuccess: () => {
      setStep(3);
      toast.success(`Room "${room.name}" reserved successfully!`);
      onReserve?.();
    },
    onError: (err) => {
      toast.error(err.message || "Failed to create booking. Please try again.");
    },
  });

  // ── Submit Handler ───────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerName || !phone || !email || !nic) {
      toast.error("Please fill in all required customer details.");
      return;
    }

    try {
      // Step A: Create or find customer
      const customer = await createCustomerMutation.mutateAsync();
      // Step B: Create booking with customer ID
      await createBookingMutation.mutateAsync(customer.id);
    } catch (err: unknown) {
      // Handle duplicate NIC/email — customer might already exist
      const message = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message ?? "";

      if (message.includes("NIC number already exists") || message.includes("Email already exists")) {
        // Try to find existing customer by NIC
        try {
          const res = await apiClient.get<CustomerResponse[]>("/customers");
          const existing = res.data.find(
            (c) => c.nicNumber === nic.trim() || c.email === email.trim()
          );

          if (existing) {
            await createBookingMutation.mutateAsync(existing.id);
          } else {
            toast.error("Customer conflict. Please check your NIC or email.");
          }
        } catch {
          toast.error("Failed to process reservation. Please try again.");
        }
      }
    }
  };

  const isPending = createCustomerMutation.isPending || createBookingMutation.isPending;

  return (
    <Sheet open={open} onOpenChange={(o) => { setOpen(o); if (!o) resetForm(); }}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1 text-xs">
          <PlusCircle className="h-3.5 w-3.5" />
          Reserve
        </Button>
      </SheetTrigger>

      <SheetContent side="right" className="w-full sm:max-w-lg max-h-screen overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Reserve Room: {room.name}</SheetTitle>
          <SheetDescription>
            {step === 1 && "Step 1: Select & verify dates"}
            {step === 2 && "Step 2: Customer information"}
            {step === 3 && "Reservation confirmed!"}
          </SheetDescription>
        </SheetHeader>

        {/* ── STEP 3: Success ── */}
        {step === 3 && (
          <div className="mt-12 flex flex-col items-center gap-4 text-center">
            <CheckCircle className="h-16 w-16 text-green-500" />
            <h3 className="text-xl font-semibold">Booking Confirmed!</h3>
            <p className="text-muted-foreground">
              Room <strong>{room.name}</strong> has been reserved for{" "}
              <strong>{nights} night(s)</strong>.
            </p>
            <p className="text-muted-foreground">
              {checkIn && checkOut && (
                <>{format(checkIn, "PPP")} → {format(checkOut, "PPP")}</>
              )}
            </p>
            <p className="text-lg font-bold">Total: LKR {totalAmount.toLocaleString()}</p>
            <Button className="mt-4 w-full" onClick={() => { resetForm(); setOpen(false); }}>
              Done
            </Button>
          </div>
        )}

        {/* ── STEP 1: Dates ── */}
        {step === 1 && (
          <div className="mt-6 space-y-6">
            {/* Check-in */}
            <div className="space-y-2">
              <Label>Check-in Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !checkIn && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {checkIn ? format(checkIn, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={checkIn}
                    onSelect={(d) => { setCheckIn(d); setAvailabilityStatus("idle"); }}
                    initialFocus
                    disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Check-out */}
            <div className="space-y-2">
              <Label>Check-out Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !checkOut && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {checkOut ? format(checkOut, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={checkOut}
                    onSelect={(d) => { setCheckOut(d); setAvailabilityStatus("idle"); }}
                    initialFocus
                    disabled={(date) =>
                      date < (checkIn ?? new Date()) ||
                      date < new Date(new Date().setHours(0, 0, 0, 0))
                    }
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Summary */}
            {checkIn && checkOut && nights > 0 && (
              <div className="bg-muted p-4 rounded-lg space-y-1 text-sm">
                <p><strong>Nights:</strong> {nights}</p>
                <p><strong>Price per night:</strong> LKR {room.price.toLocaleString()}</p>
                <p className="font-medium">Estimated total: LKR {totalAmount.toLocaleString()}</p>
              </div>
            )}

            {/* Availability Status Banner */}
            {availabilityStatus === "unavailable" && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <p className="text-sm">
                  This room is <strong>already booked</strong> for the selected dates.
                  Please choose different dates.
                </p>
              </div>
            )}

            {availabilityStatus === "available" && (
              <div className="flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
                <CheckCircle className="h-4 w-4 shrink-0" />
                <p className="text-sm">Room is <strong>available</strong> for the selected dates!</p>
              </div>
            )}

            <SheetFooter className="flex flex-col gap-2">
              {/* Check Availability Button */}
              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={!checkIn || !checkOut || nights <= 0 || availabilityStatus === "checking"}
                onClick={checkAvailability}
              >
                {availabilityStatus === "checking" ? (
                  <><Loader2 className="h-4 w-4 animate-spin mr-2" />Checking...</>
                ) : (
                  "Check Availability"
                )}
              </Button>

              {/* Continue Button — only enabled if available */}
              <Button
                type="button"
                className="w-full"
                disabled={availabilityStatus !== "available"}
                onClick={() => setStep(2)}
              >
                Continue to Customer Details
              </Button>
            </SheetFooter>
          </div>
        )}

        {/* ── STEP 2: Customer Info ── */}
        {step === 2 && (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="customerName">Customer Name *</Label>
              <Input id="customerName" value={customerName}
                onChange={(e) => setCustomerName(e.target.value)} required />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone *</Label>
                <Input id="phone" value={phone}
                  onChange={(e) => setPhone(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input id="email" type="email" value={email}
                  onChange={(e) => setEmail(e.target.value)} required />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input id="address" value={address}
                onChange={(e) => setAddress(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="nic">NIC / Passport Number *</Label>
              <Input id="nic" value={nic}
                onChange={(e) => setNic(e.target.value)} required />
            </div>

            {/* Summary */}
            <div className="bg-muted p-4 rounded-lg space-y-1 text-sm">
              <p className="font-medium">Reservation Summary</p>
              <p>Room: {room.name} ({room.roomNumber})</p>
              <p>Dates: {checkIn && format(checkIn, "PPP")} → {checkOut && format(checkOut, "PPP")}</p>
              <p>Nights: {nights}</p>
              <p className="text-lg font-bold">Total: LKR {totalAmount.toLocaleString()}</p>
            </div>

            <SheetFooter className="flex flex-col sm:flex-row gap-2">
              <Button type="button" variant="outline"
                onClick={() => setStep(1)} className="w-full sm:w-auto" disabled={isPending}>
                Back to Dates
              </Button>
              <Button type="submit" className="w-full sm:w-auto" disabled={isPending}>
                {isPending ? (
                  <><Loader2 className="h-4 w-4 animate-spin mr-2" />Confirming...</>
                ) : (
                  "Confirm Reservation"
                )}
              </Button>
            </SheetFooter>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
}