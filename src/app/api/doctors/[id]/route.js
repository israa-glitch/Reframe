import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import { PUBLIC_DOCTOR_FIELDS, toPublicDoctor } from '@/lib/doctors';
import { fail, serverError } from '@/lib/http';

export async function GET(req, { params }) {
    try {
        const { id } = await params;
        if (!mongoose.isValidObjectId(id)) {
            return fail('Doctor not found', 404);
        }

        await dbConnect();
        const doctor = await User.findOne({ _id: id, role: 'doctor' }).select(PUBLIC_DOCTOR_FIELDS);
        if (!doctor) {
            return fail('Doctor not found', 404);
        }

        return NextResponse.json({ success: true, data: toPublicDoctor(doctor) });
    } catch (error) {
        return serverError(error);
    }
}
