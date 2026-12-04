const mongoose = require("mongoose");

const room_schema = new mongoose.Schema(
  {
    room_no: { type: Number },
    title: { type: String },
    description: { type: String },
    type: {
      type: String,
      enum: ["Single", "Double", "Deluxe", "Premium Delux", "Suite"],
      required: true,
    },
    price: { type: Number, required: true },
    capacity: { type: Number, required: true },
    amenities: { type: [String] }, // ["AC", "WiFi", "TV"]
    isAvailable: { type: Boolean, default: true },
    image_url: { type: [String] },

    // NEW FIELDS
    averageRating: {
      type: Number,
      default: 0,
    },
    totalReviews: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

room_schema.index({ room_no: 1 }, {
  unique: true,
  partialFilterExpression: { room_no: { $type: "number" } },
});

module.exports = mongoose.model("Room", room_schema);
