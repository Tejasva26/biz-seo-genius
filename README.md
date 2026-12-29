# Biz SEO Genius

An AI-powered SEO platform designed to help businesses plan, create, analyze, and improve their search engine optimization strategy.

**Live Demo:** https://biz-seo-genius.vercel.app

**Repository:** https://github.com/Tejasva26/biz-seo-genius

---

## Overview

Biz SEO Genius brings essential SEO workflows together in one application. It combines AI-assisted content generation, keyword research, content planning, and SEO recommendations with business profile management.

The platform is built to make SEO workflows more accessible while giving users structured outputs they can review, refine, and use in their content strategy.

## Features

### AI Blog Generator
- Generate structured SEO-focused blog content.
- Create blog outlines and full-length articles.
- Generate SEO metadata.
- Use a multi-stage generation and review pipeline.
- Validate generated content and apply quality safeguards.
- Review and refine generated articles before publishing.

### Keyword Research
- Generate relevant keyword ideas.
- Explore keyword opportunities for a business and its target audience.
- Organize keyword research into actionable content ideas.

### Keyword Clustering
- Group related keywords into topic clusters.
- Support structured content planning around relevant topics.

### Internal Linking
- Generate internal linking suggestions.
- Organize related content opportunities.

### Local SEO
- Generate location-oriented SEO recommendations.
- Create locally relevant FAQ content.

### SEO Strategy
- Develop structured SEO planning recommendations based on business information.

### SEO Content Pack
- Organize SEO outputs into a consolidated content workflow.
- Export supported content formats.

### Business Profile and Authentication
- Firebase Email/Password authentication.
- Business profile management.
- Firebase integration for profile and application data.
- Session and saved-result functionality.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| React 19 | User interface |
| TypeScript | Type safety |
| TanStack Start | Application framework |
| TanStack Router | File-based routing |
| Vite | Development and build tooling |
| Tailwind CSS | Styling |
| Radix UI | Accessible UI primitives |
| Firebase Authentication | User authentication |
| Cloud Firestore | Data storage |
| Google Gemini | AI-powered generation |
| Zod | Schema validation |
| Vitest | Automated testing |
| ESLint | Code quality |
| Prettier | Code formatting |
| Nitro | Server and deployment infrastructure |

---

## Architecture

The application uses a modular structure that separates user-interface components, application routes, server-side functionality, and AI generation logic.

The blog generation workflow is organized into dedicated modules:

- `src/lib/blog/prompt.ts` — Blog generation prompts.
- `src/lib/blog/pipeline.ts` — Multi-stage generation workflow.
- `src/lib/blog/guard.ts` — Content validation and safeguards.
- `src/lib/blog/review.ts` — Generated content review.
- `src/lib/blog/article.ts` — Article processing.
- `src/lib/blog/text.ts` — Text utilities.

The server-side Gemini integration is maintained in `src/lib/gemini.server.ts`.

This modular design makes the blog workflow easier to test, maintain, and improve.

---

## Getting Started

### Prerequisites

- Node.js (20 LTS or a compatible version supported by the project dependencies).
- npm.
- A Firebase project for authentication and data services.
- A Google Gemini API key for AI generation.

### 1. Clone the repository

```bash
git clone https://github.com/Tejasva26/biz-seo-genius.git
cd biz-seo-genius
```

### 2. Install dependencies

```bash
npm ci
```

### 3. Configure environment variables

Create a `.env.local` file in the project root.

Add the following variables with values from your own Firebase and Gemini projects:

```env
# Google Gemini
GEMINI_API_KEY=your_gemini_api_key

# Firebase
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_firebase_messaging_sender_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
```

Keep real credentials private. Never commit `.env.local` or expose server-side secrets in client-side code.

Additional environment variables should only be configured if required by the relevant application functionality and deployment environment.

### 4. Start the development server

```bash
npm run dev
```

Open the local URL printed by Vite in your terminal.

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build the production application |
| `npm run build:dev` | Build using development mode |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |
| `npm run format` | Format files using Prettier |
| `npm run test` | Run automated tests |
| `npm run typecheck` | Run TypeScript checks |
| `npm run eval:blog` | Run live blog evaluation tests |

### Run tests

```bash
npm run test
npm run typecheck
npm run lint
npm run build
```

The live blog evaluation command may require a configured Gemini API key and can make real API requests:

```bash
npm run eval:blog
```

---

## Deployment

The application is configured for deployment using Vercel and its supported build infrastructure.

### Vercel deployment

1. Import the GitHub repository into Vercel.
2. Select the appropriate production and preview branches.
3. Configure the required environment variables in Vercel Project Settings.
4. Ensure the Gemini API key is configured as a server-side environment variable.
5. Configure Firebase environment variables for the deployed application.
6. Use the project's production build command:

```bash
npm run build
```

7. Deploy and verify the application.

For preview deployments, configure the necessary environment variables for the Preview environment as well.

---

## Project Structure

```text
biz-seo-genius/
├── docs/
│   └── blog-evaluation.md
├── src/
│   ├── components/
│   │   ├── layout/
│   │   ├── profile/
│   │   ├── seo/
│   │   └── ui/
│   ├── lib/
│   │   ├── blog/
│   │   ├── api/
│   │   ├── auth-context.tsx
│   │   ├── firebase.ts
│   │   ├── gemini.server.ts
│   │   ├── schemas.ts
│   │   └── seo-store.ts
│   ├── routes/
│   ├── styles.css
│   └── routeTree.gen.ts
├── tests/
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
└── vercel.json
```

---

## AI Content Quality and Responsible Use

AI-generated content can contain inaccuracies, unsupported claims, or unsuitable recommendations.

Biz SEO Genius includes validation and review stages intended to improve the quality and consistency of generated blog content.

However:

- Generated content should be reviewed before publication.
- Business-specific facts should be verified.
- SEO recommendations should be evaluated in their business context.
- AI-generated output should not be treated as a guarantee of search-engine rankings.

---

## Security

- Keep API keys and server-side credentials private.
- Do not commit local environment files.
- Configure Firebase Authentication and Firestore security rules appropriately.
- Validate server-side inputs.
- Review deployment environment variables before publishing.

---

## Contributing

Contributions, bug reports, and suggestions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Run the available tests and checks.
5. Submit a pull request with a clear description.

---

## License

See the [LICENSE](LICENSE) file for licensing information.

---

**Biz SEO Genius** — Bringing AI-powered SEO workflows together.
