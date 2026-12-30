import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import { getDataFromToken } from '@/lib/auth';
import { serverError } from '@/lib/http';

export async function GET(req) {
    try {
        await dbConnect();
        const userId = getDataFromToken(req);

        if (!userId) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
        }

        const user = await User.findById(userId).select('-password');
        if (!user) {
            return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
        }

        return NextResponse.json({ success: true, data: user });
    } catch (error) {
        return serverError(error);
    }
}

export async function PUT(req) {
    try {
        await dbConnect();
        const userId = getDataFromToken(req);

        if (!userId) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
        }

        const { name, bio, specialization, rate, available } = await req.json();

        const user = await User.findByIdAndUpdate(userId, {
            name,
            bio,
            specialization,
            rate,
            available
        }, { returnDocument: 'after', runValidators: true }).select('-password');

        return NextResponse.json({ success: true, data: user });
    } catch (error) {
        return serverError(error);
    }
}
