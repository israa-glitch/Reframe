import { NextResponse } from 'next/server';
import { parseJsonAnswer, requestLlama } from '@/lib/ai';
import { getDataFromToken } from '@/lib/auth';
import { fail, isText, serverError } from '@/lib/http';
import { isRateLimited } from '@/lib/rateLimit';

const FALLBACK_QUESTIONS = [
    "How would you describe your current emotional state?",
    "What situations or thoughts trigger these feelings most often?",
    "How do you typically cope when you're feeling this way?",
    "Do you have people you can talk to about how you're feeling?",
    "How has this been affecting your daily life (sleep, work, relationships)?"
];

export async function POST(req) {
    try {
        if (!getDataFromToken(req)) return fail('Unauthorized', 401);
        if (isRateLimited(req, 'generate-quiz', 10)) return fail('Too many requests. Please wait a minute.', 429);

        const { problemDescription } = await req.json();
        if (!isText(problemDescription, 1, 2000)) {
            return fail('Please describe your concern in up to 2000 characters', 400);
        }

        const prompt = `You are a compassionate mental health professional creating a personalized assessment quiz.

The patient described their concern as: "${problemDescription}"

Generate 5 relevant, thoughtful questions to better understand their mental state, personality, and needs. Questions should be:
- Open-ended and empathetic
- Focused on their specific concern
- Designed to reveal mood, coping mechanisms, support systems, and triggers
- Professional but warm in tone

Return ONLY a JSON array of question strings (no markdown, no code blocks):
["Question 1?", "Question 2?", "Question 3?", "Question 4?", "Question 5?"]`;

        let questions = FALLBACK_QUESTIONS;
        try {
            const generated = parseJsonAnswer(await requestLlama(prompt));
            if (!Array.isArray(generated) || generated.length < 3 || !generated.every((q) => typeof q === 'string')) {
                throw new Error('Invalid questions format');
            }
            questions = generated.slice(0, 5);
        } catch (aiError) {
            console.error('Quiz generation failed, using default questions:', aiError);
        }

        return NextResponse.json({ success: true, questions });
    } catch (error) {
        return serverError(error);
    }
}
