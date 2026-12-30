import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Thought from '@/models/Thought';
import { parseJsonAnswer, requestLlama } from '@/lib/ai';
import { getDataFromToken } from '@/lib/auth';
import { fail, isText, serverError } from '@/lib/http';
import { isRateLimited } from '@/lib/rateLimit';

export async function POST(req) {
    try {
        const userId = getDataFromToken(req);
        if (!userId) return fail('Unauthorized', 401);
        if (isRateLimited(req, 'reframer', 15)) return fail('Too many requests. Please wait a minute.', 429);

        const { thought } = await req.json();
        if (!isText(thought, 1, 2000)) {
            return fail('Please share a thought of up to 2000 characters', 400);
        }

        const prompt = `Help someone reframe a negative thought using cognitive behavioral techniques.

The user shared: "${thought}"

Provide a comprehensive response in this EXACT JSON format (no markdown, no code blocks):
{
  "reframed": "A balanced, compassionate reframe of their thought (3-4 sentences)",
  "distortion": "The specific cognitive distortion identified (e.g., All-or-Nothing Thinking, Catastrophizing, etc.)",
  "explanation": "Brief explanation of why this is that distortion (2 sentences)",
  "actionSteps": [
    "Specific action step 1",
    "Specific action step 2",
    "Specific action step 3"
  ],
  "affirmation": "A powerful, personalized affirmation they can use"
}

Be warm, specific, and actionable. Focus on practical steps they can take today.`;

        const answer = await requestLlama(prompt);

        let result;
        try {
            result = parseJsonAnswer(answer);
            if (!result.reframed || !result.distortion || !Array.isArray(result.actionSteps)) {
                throw new Error('Incomplete AI answer');
            }
        } catch {
            // The AI answered, but not in the requested format: show its text with generic advice.
            result = {
                reframed: answer,
                distortion: 'Negative Thinking Pattern',
                explanation: 'This thought pattern may be limiting your perspective.',
                actionSteps: [
                    'Practice self-compassion',
                    'Challenge this thought when it arises',
                    'Seek support from others',
                ],
                affirmation: 'I am capable of changing my thought patterns.',
            };
        }

        await dbConnect();
        await Thought.create({
            userId,
            originalThought: thought,
            reframedThought: result.reframed,
            cognitiveDistortion: result.distortion,
        });

        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return serverError(error);
    }
}
