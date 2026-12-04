// controllers/bookingController.js
const mongoose = require("mongoose");
const Booking = require("../models/booking");
const Room = require("../models/room");
const path = require("path");
const { generateInvoiceAndSend } = require("../utils/generate_invoice");
require("dotenv").config({ path: path.resolve(__dirname, '../.env') });

// Utility: Check room availability
const checkAvailability = async (roomId, checkIn, checkOut) => {
  const conflict = await Booking.findOne({
    roomId,
    status: { $in: ["booked", "On-hold"] },
    $and: [
      { checkIn: { $lt: checkOut } },
      { checkOut: { $gt: checkIn } },
    ],
  });
  return conflict === null;
};

// Create booking (for mobile/online hold)
const createBooking = async (req, res) => {
  const { userId, roomId, checkIn, checkOut, guests, totalPrice } = req.body;
  if (!userId || !roomId || !checkIn || !checkOut || !guests || !totalPrice) {
    return res.status(400).json({ message: "All fields are required." });
  }

  try {
    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    if (checkInDate >= checkOutDate) {
      return res.status(400).json({ message: "Invalid dates." });
    }

    const isAvailable = await checkAvailability(roomId, checkInDate, checkOutDate);
    if (!isAvailable) {
      return res.status(409).json({ success: false, message: "Room not available." });
    }

    const booking = new Booking({
      userId,
      roomId,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      guests,
      totalPrice,
      status: "On-hold",
      holdExpires: Date.now() + 45 * 60 * 1000,
    });

    await booking.save();

    res.status(201).json({ success: true, message: "Room held for 45 minutes.", booking });
  } catch (err) {
    console.error("Create Booking Error:", err);
    res.status(500).json({ message: "Server error." });
  }
};

// Book a room immediately (confirmed booking + invoice)
const bookRoom = async (req, res) => {
  const { roomId, checkIn, checkOut, guests, totalPrice } = req.body;
  const userId = req.user.id;

  try {
    const room = await Room.findById(roomId);
    if (!room || !room.isAvailable) {
      return res.status(400).json({ msg: "Room not available" });
    }

    const booking = await Booking.create({
      userId, roomId, checkIn, checkOut, guests, totalPrice,
      status: "booked"
    });

    const populatedBooking = await Booking.findById(booking._id).populate("userId").populate("roomId");

    const invoiceData = {
      customerName: `${populatedBooking.userId.firstname} ${populatedBooking.userId.lastname}`,
      roomType: populatedBooking.roomId.type,
      amount: populatedBooking.totalPrice,
      email: populatedBooking.userId.email,
    };

    await generateInvoiceAndSend(invoiceData);
    await Room.findByIdAndUpdate(roomId, { isAvailable: false });

    res.status(201).json({ msg: "Room booked & invoice sent." });
  } catch (err) {
    console.error("Booking error:", err);
    res.status(500).json({ msg: "Server error." });
  }
};

// Get user's bookings and auto-complete if outdated
const getUserBookings = async (req, res) => {
  const userId = req.user.id;

  try {
    const bookings = await Booking.find({ userId }).populate("roomId");
    const today = new Date();

    const updated = await Promise.all(bookings.map(async (booking) => {
      if (booking.status === "booked" && new Date(booking.checkOut) < today) {
        booking.status = "completed";
        await booking.save();
      }
      return booking;
    }));

    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Failed to fetch bookings." });
  }
};

// Cancel booking and send cancellation invoice
const cancelBooking = async (req, res) => {
  const { id } = req.params;

  try {
    const booking = await Booking.findById(id).populate("userId").populate("roomId");

    if (!booking || booking.status === "cancelled") {
      return res.status(400).json({ msg: "Invalid booking or already cancelled." });
    }

    booking.status = "cancelled";
    await booking.save();

    await Room.findByIdAndUpdate(booking.roomId._id, { isAvailable: true });

    const invoiceData = {
      customerName: booking.userId.firstname,
      roomType: booking.roomId.type,
      amount: booking.totalPrice,
      email: booking.userId.email,
    };

    await generateInvoiceAndSend(invoiceData, "cancellation");

    res.json({ msg: "Cancelled and invoice sent." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Cancellation failed." });
  }
};

module.exports = {
  bookRoom,
  cancelBooking,
  getUserBookings,
  createBooking,
};
