import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import { setSessionCookie } from '@/lib/auth';
import { fail, isText, serverError } from '@/lib/http';
import { isRateLimited } from '@/lib/rateLimit';

export async function POST(req) {
    try {
        if (isRateLimited(req, 'login', 10)) {
            return fail('Too many attempts. Please wait a minute.', 429);
        }

        const { email, password } = await req.json();

        if (!isText(email, 1, 254) || !isText(password, 1, 200)) {
            return fail('Please provide email and password', 400);
        }

        await dbConnect();

        const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return fail('Invalid credentials', 401);
        }

        const response = NextResponse.json({
            success: true,
            user: { _id: user._id, name: user.name, email: user.email, role: user.role },
        });
        setSessionCookie(response, user);
        return response;
    } catch (error) {
        return serverError(error);
    }
}
