const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./Database/db');
const seedRooms = require('./seed');
const path = require("path");

dotenv.config();

const app = express();
app.use(cors({
  origin: "http://localhost:5173" // The address of your React app
}));
app.use(express.json({ limit: '10mb' }));  


app.use('/api/auth', require('./routes/auth')); //
app.use('/api/rooms', require('./routes/Room')); //
app.use('/api/bookings', require('./routes/bookings')); //
app.use("/api/users", require('./routes/user')); //
app.use("/uploads", express.static(path.join(__dirname, "uploads"))); //
app.use('/api/reviews', require('./routes/Reviews')); //
app.use('/api/wishlist', require('./routes/wishlist'));
app.use('/api/admin', require('./routes/Admin'));
app.use('/api/analytics', require('./routes/Analytical'));
app.use('/api/payment', require('./routes/Payment'));
async function start() {
  await connectDB();
  await seedRooms();
  app.listen(process.env.PORT, () => {
    console.log(`Server running on port ${process.env.PORT}`);
  });
}

start().catch((error) => {
  console.error('Backend startup failed:', error.message);
  process.exit(1);
});
