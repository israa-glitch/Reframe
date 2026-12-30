import jwt from 'jsonwebtoken';

const SESSION_SECONDS = 60 * 60 * 24 * 7;

function getJwtSecret() {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET is not set. See .env.example.');
    }
    return secret;
}

// Returns the logged-in user's id, or null if the session is missing or invalid.
export function getDataFromToken(req) {
    const secret = getJwtSecret();
    const token = req.cookies.get('token')?.value;
    if (!token) return null;

    try {
        return jwt.verify(token, secret).id;
    } catch {
        return null;
    }
}

// Stores the session in an httpOnly cookie, which page scripts cannot read.
export function setSessionCookie(response, user) {
    const token = jwt.sign({ id: user._id.toString(), role: user.role }, getJwtSecret(), {
        expiresIn: SESSION_SECONDS,
    });

    response.cookies.set('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: SESSION_SECONDS,
        path: '/',
    });
}
