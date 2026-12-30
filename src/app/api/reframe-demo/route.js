import { NextResponse } from 'next/server';
import { requestLlama } from '@/lib/ai';
import { fail, isText } from '@/lib/http';
import { isRateLimited } from '@/lib/rateLimit';

export async function POST(req) {
    try {
        if (isRateLimited(req, 'demo', 8)) {
            return fail('Too many requests. Please wait a minute.', 429);
        }

        const { thought } = await req.json();

        if (!isText(thought, 10, 1000)) {
            return NextResponse.json({
                success: false,
                error: 'Please provide a thought to reframe (at least 10 characters)'
            }, { status: 400 });
        }

        const prompt = `A user shared this negative thought: "${thought}"

Provide a BRIEF reframed perspective (2-3 sentences max) that:
1. Acknowledges their feelings
2. Offers a more balanced view
3. Is encouraging but realistic

Keep it concise and supportive. This is a demo, so don't include action steps.`;

        const aiResponse = await requestLlama(prompt);
        const reframed = aiResponse;

        return NextResponse.json({
            success: true,
            reframed: reframed
        });

    } catch (error) {
        console.error('Demo reframe error:', error);
        return NextResponse.json({
            success: false,
            error: 'Failed to process your thought. Please try again.'
        }, { status: 500 });
    }
}
