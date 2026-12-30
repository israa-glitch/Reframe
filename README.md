# Reframe

An AI-powered mental wellness web app, built solo as a hackathon project.

![Home page](docs/home.png)

> **Not a medical tool.** Reframe is a demo. It does not diagnose, treat or replace a professional. If you or someone else is in danger, contact your local emergency services.

## Features

| Feature | What it does |
|---|---|
| **Thought Reframer** | Rewrites a negative thought in a balanced way, names the cognitive distortion and suggests actions |
| **Decision Simulator** | Generates a situation, plays out five choices and analyzes the pattern |
| **AI onboarding** | Creates a short quiz from the user's concern and suggests a type of specialist |
| **Support chatbot** | Answers questions about the app |
| **Bonkie** | An empathy game with 35 branching scenarios, driven by mood, trust and energy scores |
| **Mood log** | Saves a daily mood from 1 to 5 with a note |
| **Specialist directory** | Searchable list of doctors (fictional demo profiles) |

| Bonkie | Directory |
|---|---|
| ![Bonkie game](docs/bonkie.png) | ![Specialist directory](docs/doctors.png) |

## Tech stack

Next.js (App Router), React, Tailwind CSS, Framer Motion, MongoDB with Mongoose, JWT and bcrypt, and an LLM through OpenRouter. The hackathon version used Llama 3.3 70B; the default is now OpenRouter's free model router.

## How it works

```
Browser (React)  ->  Next.js API routes  ->  OpenRouter (LLM)
                             |
                             +->  MongoDB (users, patients, moods, thoughts)
```

- The browser never calls the AI directly. API routes check the session, build the prompt, call the model and validate its JSON answer.
- If the model fails, the quiz and the simulator fall back to default content.
- Passwords are hashed with bcrypt. The session is a JWT in an httpOnly cookie.
- Public sign-up creates patients only. Doctor accounts come from the seed script.

## Run it locally

You need Node.js 20.19 or later, a MongoDB database and an [OpenRouter](https://openrouter.ai/keys) API key.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run seed                 # adds the fictional doctors
npm run dev
```

Open http://localhost:3000.

## Known limits

- Booking an appointment is not implemented, and the resource library contains sample entries without content.
- The free model router picks a different model each time, so speed and answer quality vary.
- The chatbot answers from a fixed prompt and does not remember earlier messages.
- Rate limiting is kept in memory, so it only suits a single server.
- What users write is sent to OpenRouter to generate answers.
