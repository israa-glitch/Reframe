import 'server-only';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'openrouter/free';

// Sent with every request, whatever the feature.
const SAFETY_PROMPT = `You are part of Reframe, a wellness demo app. You are not a therapist: never diagnose and never suggest medication.
If the user mentions suicide, self-harm or being in danger, tell them warmly to contact local emergency services or someone they trust now. If a JSON format is requested, put that message inside the JSON text fields.`;

// Calls the LLM and returns its text answer. Server only: the API key never reaches the browser.
export async function requestLlama(prompt) {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
        throw new Error('OPENROUTER_API_KEY is not set. See .env.example.');
    }

    const response = await fetch(OPENROUTER_URL, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            model: process.env.OPENROUTER_MODEL || DEFAULT_MODEL,
            messages: [
                { role: 'system', content: SAFETY_PROMPT },
                { role: 'user', content: prompt },
            ],
        }),
        signal: AbortSignal.timeout(45_000),
    });

    if (!response.ok) {
        throw new Error(`OpenRouter request failed with status ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
        throw new Error('OpenRouter returned no answer');
    }

    return content.trim();
}

// LLMs often wrap JSON in markdown or extra text, so keep only the outermost object or array.
export function parseJsonAnswer(text) {
    const match = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (!match) {
        throw new Error('No JSON found in the AI answer');
    }
    return JSON.parse(match[0]);
}
