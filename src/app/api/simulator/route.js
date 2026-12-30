import { NextResponse } from 'next/server';
import { parseJsonAnswer, requestLlama } from '@/lib/ai';
import { getDataFromToken } from '@/lib/auth';
import { fail, isText, serverError } from '@/lib/http';
import { isRateLimited } from '@/lib/rateLimit';

const MAX_DECISIONS = 5;

function scenarioPrompt() {
    return `Generate a realistic everyday decision scenario for a decision simulator.

Return ONLY a JSON object (no markdown):
{
  "scenario": "A brief scenario description (max 30 words)",
  "choices": ["Choice 1 (max 15 words)", "Choice 2 (max 15 words)", "Choice 3 (max 15 words)"]
}

The scenario should relate to common stressors like work, relationships, self-care, or social situations.`;
}

function outcomePrompt(choice, history) {
    const previous = history.map((h, i) => `Choice ${i + 1}: ${h.choice} → ${h.outcome}`).join('\n');
    return `You are a decision simulator. The user made this choice: "${choice}"

Previous choices:
${previous || 'None'}

Generate a realistic outcome (max 30 words) showing consequences on their mental well-being, stress, or productivity.

Return ONLY a JSON object (no markdown):
{
  "outcome": "Brief outcome description (max 30 words)",
  "nextChoices": ["Choice 1 (max 15 words)", "Choice 2 (max 15 words)", "Choice 3 (max 15 words)"]
}`;
}

function analysisPrompt(history) {
    const decisions = history.map((h, i) => `${i + 1}. Choice: ${h.choice}\n   Outcome: ${h.outcome}`).join('\n\n');
    return `Analyze the decision-making patterns in this simulation.

Decisions:
${decisions}

Return ONLY valid JSON (no markdown, no code blocks):
{
  "mood": "One word mood (e.g., Anxious, Stressed, Balanced, Avoidant, Overwhelmed)",
  "patterns": "Key behavioral patterns observed in 3-4 sentences",
  "strengths": "Positive aspects of their decision-making in 2-3 sentences",
  "concerns": "Areas for growth or concern in 2-3 sentences",
  "recommendation": "Actionable advice for healthier decision-making in 2-3 sentences"
}

Be warm, specific, and insightful.`;
}

const isChoiceList = (value) => Array.isArray(value) && value.length > 0 && value.every((c) => typeof c === 'string');

const checks = {
    scenario: (d) => isText(d.scenario, 1, 1000) && isChoiceList(d.choices),
    outcome: (d) => isText(d.outcome, 1, 1000) && isChoiceList(d.nextChoices),
    analysis: (d) => ['mood', 'patterns', 'strengths', 'concerns', 'recommendation'].every((k) => isText(d[k], 1, 5000)),
};

export async function POST(req) {
    try {
        if (!getDataFromToken(req)) return fail('Unauthorized', 401);
        if (isRateLimited(req, 'simulator', 30)) return fail('Too many requests. Please wait a minute.', 429);

        const { action, choice, history = [] } = await req.json();

        const validHistory = Array.isArray(history)
            && history.length <= MAX_DECISIONS
            && history.every((h) => isText(h?.choice, 1, 500) && isText(h?.outcome, 1, 1000));
        if (!validHistory) return fail('Invalid history', 400);

        let prompt;
        if (action === 'scenario') prompt = scenarioPrompt();
        else if (action === 'outcome' && isText(choice, 1, 500)) prompt = outcomePrompt(choice, history);
        else if (action === 'analysis' && history.length > 0) prompt = analysisPrompt(history);
        else return fail('Invalid request', 400);

        const data = parseJsonAnswer(await requestLlama(prompt));
        if (!checks[action](data)) throw new Error('Incomplete AI answer');

        return NextResponse.json({ success: true, data });
    } catch (error) {
        return serverError(error);
    }
}
