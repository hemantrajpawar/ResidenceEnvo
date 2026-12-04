const mongoose = require('mongoose');
const connectDB = require('./Database/db');
const Room = require('./models/room');

const defaultRooms = [
  {
    "room_no": 101,
    "title": "Deluxe Room with Sea View",
    "description": "Spacious room with ocean-facing balcony and king-size bed.",
    "type": "Deluxe",
    "price": 2200,
    "capacity": 2,
    "amenities": ["WiFi", "AC", "TV", "Mini Fridge", "Balcony"],
    "isAvailable": true,
    "image_url": [
      "https://example.com/deluxe1.jpg",
      "https://example.com/deluxe2.jpg"
    ]
  },
  {
    "room_no": 102,
    "title": "Single Budget Room",
    "description": "Compact room ideal for solo travelers.",
    "type": "Single",
    "price": 700,
    "capacity": 1,
    "amenities": ["Fan", "WiFi"],
    "isAvailable": true,
    "image_url": [
      "https://example.com/single1.jpg"
    ]
  },
  {
    "room_no": 103,
    "title": "Double Room",
    "description": "Comfortable room for two with all basic facilities.",
    "type": "Double",
    "price": 1200,
    "capacity": 2,
    "amenities": ["WiFi", "TV", "AC"],
    "isAvailable": false,
    "image_url": [
      "https://example.com/double1.jpg"
    ]
  },
  {
    "room_no": 104,
    "title": "Luxury Suite",
    "description": "Premium suite with living area and private jacuzzi.",
    "type": "Suite",
    "price": 3500,
    "capacity": 4,
    "amenities": ["WiFi", "TV", "AC", "Bathtub", "Private Dining"],
    "isAvailable": true,
    "image_url": [
      "https://example.com/suite1.jpg",
      "https://example.com/suite2.jpg"
    ]
  }
];

async function seedRooms() {
  await Room.createIndexes();

  // Older versions of the Room model did not persist room_no.
  const legacyRooms = await Room.find({
    room_no: { $exists: false },
    title: { $in: defaultRooms.map(({ title }) => title) },
  }).select('title').lean();
  const legacyTitles = new Set(legacyRooms.map(({ title }) => title));
  const now = new Date();
  const operations = defaultRooms
    .filter(({ title }) => !legacyTitles.has(title))
    .map((room) => ({
      updateOne: {
        filter: { room_no: room.room_no },
        update: { $setOnInsert: { ...room, createdAt: now, updatedAt: now } },
        upsert: true,
        timestamps: false,
      },
    }));

  if (operations.length) {
    const { upsertedCount } = await Room.bulkWrite(operations);
    if (upsertedCount) console.log(`Inserted ${upsertedCount} default rooms.`);
  }
}

if (require.main === module) {
  require('dotenv').config();
  (async () => {
    try {
      await connectDB();
      await seedRooms();
    } catch (error) {
      console.error('Room seeding failed:', error.message);
      process.exitCode = 1;
    } finally {
      await mongoose.disconnect();
    }
  })();
}

module.exports = seedRooms;
