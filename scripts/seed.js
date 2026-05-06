// Run with: node scripts/seed.js
// Make sure to set MONGODB_URI in .env.local first

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: '.env.local' });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/crm_app';

const UserSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  role: { type: String, enum: ['admin', 'agent'], default: 'agent' },
}, { timestamps: true });

const LeadSchema = new mongoose.Schema({
  name: String,
  email: String,
  propertyInterest: String,
  budget: Number,
  status: { type: String, default: 'new' },
  notes: String,
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  score: Number,
  scoreLevel: String,
}, { timestamps: true });

function getScore(budget) {
  if (budget > 20000000) return { score: 90, scoreLevel: 'high' };
  if (budget >= 10000000) return { score: 60, scoreLevel: 'medium' };
  return { score: 20, scoreLevel: 'low' };
}

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const User = mongoose.model('User', UserSchema);
    const Lead = mongoose.model('Lead', LeadSchema);

    // Clear existing
    await User.deleteMany({});
    await Lead.deleteMany({});

    // Create users
    const adminPass = await bcrypt.hash('admin123', 12);
    const agentPass = await bcrypt.hash('agent123', 12);

    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@demo.com',
      password: adminPass,
      role: 'admin',
    });

    const agent = await User.create({
      name: 'Sarah Agent',
      email: 'agent@demo.com',
      password: agentPass,
      role: 'agent',
    });

    console.log('✅ Created demo users');

    // Create sample leads
    const leads = [
      { name: 'Mohammed Al-Rashid', email: 'mrashid@example.com', propertyInterest: 'Penthouse in Palm Jumeirah', budget: 35000000, status: 'qualified', notes: 'Looking for sea view, 5+ bedrooms', assignedTo: agent._id },
      { name: 'Elena Petrov', email: 'epetrov@example.com', propertyInterest: 'Villa in Emirates Hills', budget: 25000000, status: 'proposal', notes: 'Interested in golf course view', assignedTo: admin._id },
      { name: 'James Chen', email: 'jchen@example.com', propertyInterest: 'Apartment in Downtown Dubai', budget: 12000000, status: 'contacted', assignedTo: agent._id },
      { name: 'Fatima Al-Zahra', email: 'falzahra@example.com', propertyInterest: 'Townhouse in Arabian Ranches', budget: 8500000, status: 'new', assignedTo: agent._id },
      { name: 'Robert Williams', email: 'rwilliams@example.com', propertyInterest: 'Studio in Business Bay', budget: 2200000, status: 'new' },
      { name: 'Aisha Khalid', email: 'akhalid@example.com', propertyInterest: 'Villa in Jumeirah', budget: 45000000, status: 'new', notes: 'Ultra-high-net-worth client, handle with priority', assignedTo: admin._id },
      { name: 'David Kim', email: 'dkim@example.com', propertyInterest: '2BR in Marina Walk', budget: 5000000, status: 'contacted' },
      { name: 'Priya Sharma', email: 'psharma@example.com', propertyInterest: 'Penthouse in City Walk', budget: 18000000, status: 'qualified', assignedTo: agent._id },
    ];

    for (const lead of leads) {
      const { score, scoreLevel } = getScore(lead.budget);
      await Lead.create({ ...lead, score, scoreLevel });
    }

    console.log('✅ Created 8 sample leads');
    console.log('\n🎉 Seed complete!');
    console.log('Admin login: admin@demo.com / admin123');
    console.log('Agent login: agent@demo.com / agent123');

    await mongoose.disconnect();
  } catch (err) {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  }
}

seed();
