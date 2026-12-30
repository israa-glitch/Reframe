import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import { PUBLIC_DOCTOR_FIELDS, toPublicDoctor } from '@/lib/doctors';
import { serverError } from '@/lib/http';

export async function GET() {
    try {
        await dbConnect();
        const doctors = await User.find({ role: 'doctor', available: true }).select(PUBLIC_DOCTOR_FIELDS);
        return NextResponse.json({ success: true, data: doctors.map(toPublicDoctor) });
    } catch (error) {
        return serverError(error);
    }
}
