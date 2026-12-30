// Adds fictional doctor accounts so the directory and the specialist recommendation have data.
// Usage: npm run seed
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../src/models/User.js';

const doctors = [
    { name: 'Dr. Sarah Chen', email: 'sarah.chen@example.com', specialization: 'Anxiety Specialist', rate: 120 },
    { name: 'Dr. James Wilson', email: 'james.wilson@example.com', specialization: 'Trauma Therapist', rate: 150 },
    { name: 'Dr. Emily Davis', email: 'emily.davis@example.com', specialization: 'Clinical Psychologist', rate: 140 },
    { name: 'Dr. Omar Reed', email: 'omar.reed@example.com', specialization: 'Depression Specialist', rate: 130 },
];

const uri = process.env.MONGODB_URI;
if (!uri) {
    console.error('MONGODB_URI is not set. Copy .env.example to .env.local first.');
    process.exit(1);
}

await mongoose.connect(uri);

const password = randomBytes(9).toString('base64url');
const hash = await bcrypt.hash(password, 10);
let added = 0;

for (const doctor of doctors) {
    if (await User.findOne({ email: doctor.email })) continue;
    await User.create({
        ...doctor,
        password: hash,
        role: 'doctor',
        bio: 'Fictional profile used to demonstrate the directory.',
    });
    added += 1;
}

await mongoose.disconnect();
console.log(added ? `Added ${added} doctors. Password for these accounts: ${password}` : 'Doctors already exist, nothing added.');
