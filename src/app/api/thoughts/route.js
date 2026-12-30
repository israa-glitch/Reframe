import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Thought from '@/models/Thought';
import { getDataFromToken } from '@/lib/auth';
import { fail, serverError } from '@/lib/http';

// Thoughts are saved by /api/reframer.
export async function GET(req) {
    try {
        const userId = getDataFromToken(req);
        if (!userId) return fail('Unauthorized', 401);

        await dbConnect();
        const thoughts = await Thought.find({ userId }).sort({ createdAt: -1 });
        return NextResponse.json({ success: true, data: thoughts });
    } catch (error) {
        return serverError(error);
    }
}
