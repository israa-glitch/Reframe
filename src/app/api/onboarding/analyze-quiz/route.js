import { NextResponse } from 'next/server';
import { parseJsonAnswer, requestLlama } from '@/lib/ai';
import { getDataFromToken } from '@/lib/auth';
import dbConnect from '@/lib/db';
import { fail, isText, serverError } from '@/lib/http';
import { isRateLimited } from '@/lib/rateLimit';
import Patient from '@/models/Patient';
import User from '@/models/User';

// Picks an available doctor whose specialty starts like the recommended one ("Anxiety ...").
function matchDoctor(doctors, recommendedSpecialty) {
    const findBy = (word) => doctors.find((d) => d.specialization?.toLowerCase().includes(word));
    return findBy(recommendedSpecialty.toLowerCase().split(' ')[0]) || findBy('clinical') || null;
}

export async function POST(req) {
    try {
        // The patient is always the logged-in user, never an id sent by the browser.
        const userId = getDataFromToken(req);
        if (!userId) return fail('Unauthorized', 401);
        if (isRateLimited(req, 'analyze-quiz', 10)) return fail('Too many requests. Please wait a minute.', 429);

        const { problemDescription, quizAnswers } = await req.json();

        const validAnswers = Array.isArray(quizAnswers)
            && quizAnswers.length > 0
            && quizAnswers.length <= 5
            && quizAnswers.every((qa) => isText(qa?.question, 1, 500) && isText(qa?.answer, 1, 2000));
        if (!isText(problemDescription, 1, 2000) || !validAnswers) {
            return fail('Missing or invalid fields', 400);
        }

        const quizContext = quizAnswers.map((qa, i) =>
            `Q${i + 1}: ${qa.question}\nA${i + 1}: ${qa.answer}`
        ).join('\n\n');

        const prompt = `Summarize a user's wellness questionnaire.

Initial Concern: "${problemDescription}"

Quiz Responses:
${quizContext}

Return ONLY valid JSON (no markdown):
{
  "moodAssessment": "One-word mood (e.g., Anxious, Depressed, Stressed, Overwhelmed, Uncertain)",
  "personalityTraits": ["Trait 1", "Trait 2", "Trait 3", "Trait 4"],
  "concerns": "2-3 sentence summary of their main concerns and emotional state",
  "recommendedSpecialty": "The type of therapist they need (e.g., Anxiety Specialist, Trauma Therapist, Clinical Psychologist, Depression Specialist)"
}

Be empathetic, specific, and professional.`;

        let analysis;
        try {
            analysis = parseJsonAnswer(await requestLlama(prompt));
            const complete = ['moodAssessment', 'concerns', 'recommendedSpecialty'].every((k) => isText(analysis[k], 1, 5000))
                && Array.isArray(analysis.personalityTraits);
            if (!complete) throw new Error('Incomplete AI answer');
        } catch (aiError) {
            console.error('Quiz analysis failed, using a default answer:', aiError);

            analysis = {
                moodAssessment: "Uncertain",
                personalityTraits: ["Seeking Support", "Self-Aware", "Motivated", "Resilient"],
                concerns: "You're taking important steps to understand and address your mental health. Your willingness to seek help shows strength and self-awareness.",
                recommendedSpecialty: "Clinical Psychologist"
            };
        }

        await dbConnect();
        const doctors = await User.find({ role: 'doctor', available: true }).select('name specialization');
        const doctor = matchDoctor(doctors, analysis.recommendedSpecialty);

        await Patient.findOneAndUpdate(
            { userId },
            {
                userId,
                problemDescription,
                quizQuestions: quizAnswers.map(({ question, answer }) => ({ question, answer })),
                moodAssessment: analysis.moodAssessment,
                personalityTraits: analysis.personalityTraits,
                concerns: analysis.concerns,
                recommendedDoctorId: doctor?._id,
                recommendedDoctorName: doctor?.name,
                recommendedDoctorSpecialty: doctor?.specialization,
                onboardingCompleted: true
            },
            { upsert: true }
        );

        return NextResponse.json({
            success: true,
            analysis: {
                moodAssessment: analysis.moodAssessment,
                personalityTraits: analysis.personalityTraits,
                concerns: analysis.concerns,
                recommendedSpecialty: analysis.recommendedSpecialty,
                recommendedDoctor: doctor
                    ? { id: doctor._id, name: doctor.name, specialty: doctor.specialization }
                    : null
            }
        });
    } catch (error) {
        return serverError(error);
    }
}
