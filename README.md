# RoadMath - Daily Math Challenges

<img width="1903" height="909" alt="1" src="https://github.com/user-attachments/assets/f571a407-970f-489e-a7f6-9dea41e9db24" />
<img width="1908" height="911" alt="2" src="https://github.com/user-attachments/assets/f72dfc51-0324-4be8-bc56-32e60ed48ac4" />

RoadMath is a free educational web application designed to improve mathematical reasoning through daily challenges. The platform provides three questions every day, organized by difficulty, with detailed solutions and tools to track learning progress over time.

**Live Demo:** https://roadmath.vercel.app

## Key Features

- **Daily Challenges**: Three mathematical questions per day, divided into easy, medium, and hard difficulty levels.
- **Detailed Solutions**: Step-by-step mathematical explanations displayed after submitting an answer.
- **Interactive Whiteboard**: A digital workspace for calculations, drawings, and mathematical reasoning.
- **Resolution Timer**: Optional time tracking for each question.
- **Performance Statistics**: Track accuracy, study streaks, completed challenges, and performance by subject and difficulty.
- **Review Recommendations**: Identification of subjects that require further practice based on previous answers.
- **Google Authentication**: Optional sign-in with a Google account.
- **Progress Synchronization**: Save and access learning progress across devices.
- **History Import**: Import previous browser activity with server-side answer validation.
- **Guest Mode**: Access daily challenges without creating an account.
- **Customizable Interface**: Light, dark, and system themes with a responsive design.

## Technologies Used

- **Frontend**: React, Next.js, TypeScript, Tailwind CSS
- **Backend**: Next.js, Node.js, PostgreSQL
- **Database and Authentication**: Supabase, Supabase Auth
- **Mathematical Rendering**: KaTeX
- **Icons**: Lucide React
- **Tools**: Docker, npm, Git, GitHub Actions
- **Deployment**: Vercel

## Question Bank

- 300 mathematical questions
- 100 daily challenges
- 17 mathematical subjects
- 123 subtopics
- Three difficulty levels

## Prerequisites

- Node.js 26.x
- npm
- Docker Desktop (for local database development)
- Git

## Project Setup

1. Clone the repository:

```bash
git clone https://github.com/Kuhora/RoadMath.git
cd RoadMath
```

2. Install dependencies:

```bash
npm ci
```

3. Configure the local environment and database following the [local setup guide](docs/development/local-setup.md).

4. Start the development server:

```bash
npm run dev
```

## How It Works

A new challenge becomes available every day according to the America/Sao_Paulo timezone.

After submitting an answer, the application displays the correct alternative and its mathematical explanation. Answer validation is performed on the server.

Guest progress is stored locally in the browser. Users can optionally sign in with Google to synchronize their progress across devices and import previous answers.

## Documentation

- [Question Bank Architecture](docs/architecture/question-bank.md)
- [Local Development](docs/development/local-setup.md)
- [Database](docs/development/database.md)
- [Testing](docs/development/testing.md)
- [Account Integration](docs/development/accounts.md)

## Project Status

The project is deployed and available for public use.
