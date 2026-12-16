import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { seedDatabase } from './seedData.js';

dotenv.config();

async function run() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB Atlas...');
    const summary = await seedDatabase();
    console.log('Database seeded successfully:', summary);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
}

run();