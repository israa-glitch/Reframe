import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import { setSessionCookie } from '@/lib/auth';
import { fail, isText, serverError } from '@/lib/http';
import { isRateLimited } from '@/lib/rateLimit';

export async function POST(req) {
    try {
        if (isRateLimited(req, 'register', 10)) {
            return fail('Too many attempts. Please wait a minute.', 429);
        }

        const { name, email, password } = await req.json();

        if (!isText(name, 1, 60) || !isText(email, 3, 254) || !isText(password, 6, 72)) {
            return fail('Please provide a name, an email and a password of 6 to 72 characters', 400);
        }

        await dbConnect();

        const normalizedEmail = email.trim().toLowerCase();
        if (await User.findOne({ email: normalizedEmail })) {
            return fail('User already exists', 400);
        }

        // Public sign-up always creates a patient. Doctor accounts are created by scripts/seed.mjs.
        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: await bcrypt.hash(password, 10),
            role: 'patient',
        });

        const response = NextResponse.json({
            success: true,
            user: { _id: user._id, name: user.name, email: user.email, role: user.role },
        }, { status: 201 });
        setSessionCookie(response, user);
        return response;
    } catch (error) {
        if (error.name === 'ValidationError') {
            return fail('Please provide a valid email', 400);
        }
        return serverError(error);
    }
}
