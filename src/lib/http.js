import { NextResponse } from 'next/server';

export function fail(error, status) {
    return NextResponse.json({ success: false, error }, { status });
}

// Logs the real error on the server and sends a neutral message to the client.
export function serverError(error) {
    console.error(error);
    return fail('Something went wrong. Please try again.', 500);
}

export function isText(value, min, max) {
    return typeof value === 'string' && value.trim().length >= min && value.length <= max;
}
