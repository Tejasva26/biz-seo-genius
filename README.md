# RankForge AI

An AI-powered SEO platform designed to help businesses plan, create, analyze, and improve their search engine optimization strategy.

**Live Demo:** https://biz-seo-genius.vercel.app

**Repository:** https://github.com/Tejasva26/biz-seo-genius

---

## Overview

RankForge AI brings essential SEO workflows together in one application. It combines AI-assisted content generation, keyword research, content planning, SEO recommendations, and business profile management.

The platform uses Google Gemini for AI-powered workflows and Firebase for authentication and business profile data. Users receive structured outputs that they can review, refine, and use in their content strategy.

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
- Explore keyword opportunities based on business information and target audiences.
- Organize keyword research into actionable content ideas.

### Keyword Clustering
- Group related keywords into topic clusters.
- Support structured content planning around relevant topics.

### Internal Linking
- Generate internal linking suggestions.
- Identify related content opportunities.

### Local SEO
- Generate location-oriented SEO recommendations.
- Create locally relevant FAQ content.

### SEO Strategy
- Develop structured SEO planning recommendations based on business information.

### SEO Content Pack
- Organize SEO outputs into a consolidated content workflow.
- Export supported content formats, including PDF, DOCX, and HTML.

### Business Profile and Authentication
- Firebase Email/Password authentication.
- Business profile management.
- Firebase integration for profile and application data.
- Saved profile and application functionality.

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

### AI Integration

Google Gemini is integrated through server-side functionality maintained in `src/lib/gemini.server.ts`.

The Gemini API key is read from the server environment using `GEMINI_API_KEY` and should never be exposed through client-side code.

The blog generation workflow is organized into dedicated modules:

- `src/lib/blog/prompt.ts` — Blog generation prompts.
- `src/lib/blog/pipeline.ts` — Multi-stage generation workflow.
- `src/lib/blog/guard.ts` — Content validation and safeguards.
- `src/lib/blog/review.ts` — Generated content review.
- `src/lib/blog/article.ts` — Article processing.
- `src/lib/blog/text.ts` — Text utilities.

Zod schemas and validation help enforce expected data structures for supported workflows.

### Firebase Integration

Firebase Authentication supports user authentication, while Cloud Firestore provides data storage for supported application functionality, including business profile management.

This modular design helps keep application functionality maintainable and easier to test.

---

## Getting Started

### Prerequisites

- Node.js 20 LTS or a compatible version supported by the project dependencies.
- npm.
- A Firebase project with the required Authentication and Firestore configuration.
- A Google Gemini API key for AI generation.

### 1. Clone the Repository

```bash
git clone https://github.com/Tejasva26/biz-seo-genius.git
cd biz-seo-genius
```

### 2. Install Dependencies

```bash
npm ci
```

### 3. Configure Environment Variables

Create a `.env.local` file in the project root.

Add the following variables using values from your own Firebase and Gemini projects:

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

Keep real credentials private. Never commit `.env.local` or expose server-side API keys in client-side code.

The `VITE_FIREBASE_*` values are Firebase client configuration values. Configure appropriate Firebase Authentication settings and Firestore security rules for your project.

### 4. Start the Development Server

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

### Run the Main Checks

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

Use this command intentionally because it may consume Gemini API quota.

---

## Deployment

The application uses Vite and Nitro for its build and server infrastructure.

The deployment preset is selected using the `DEPLOY_TARGET` environment variable.

**Important:** The default target in `vite.config.ts` is Cloudflare. For Vercel deployment, explicitly configure the Vercel target.

### Vercel Deployment

1. Import the GitHub repository into Vercel.
2. Select the appropriate production and preview branches.
3. Configure the required environment variables in Vercel Project Settings.
4. Set the following environment variable:

   ```env
   DEPLOY_TARGET=vercel
   ```

5. Configure `GEMINI_API_KEY` as a server-side environment variable.
6. Configure the required `VITE_FIREBASE_*` values.
7. Use the production build command:

   ```bash
   npm run build
   ```

8. Deploy the application and verify its routes and functionality.

For preview deployments, configure the required environment variables for the Preview environment as well.

### Local Vercel-Target Build

To build locally using the Vercel Nitro preset in Windows PowerShell:

```powershell
$env:DEPLOY_TARGET = "vercel"
npm run build
```

---

## Project Structure

rankforge-ai/
|-- docs/
|   `-- blog-evaluation.md
|-- src/
|   |-- components/
|   |   |-- layout/
|   |   |-- profile/
|   |   |-- seo/
|   |   `-- ui/
|   |-- lib/
|   |   |-- blog/
|   |   |-- api/
|   |   |-- auth-context.tsx
|   |   |-- firebase.ts
|   |   |-- gemini.server.ts
|   |   |-- schemas.ts
|   |   `-- seo-store.ts
|   |-- routes/
|   |-- styles.css
|   `-- routeTree.gen.ts
|-- tests/
|-- package.json
|-- package-lock.json
|-- tsconfig.json
|-- vite.config.ts
|-- vitest.config.ts
`-- vercel.json
---

## Testing and Quality Assurance

The project includes automated tests using Vitest and TypeScript checks.

Run the available checks with:

```bash
npm run test
npm run typecheck
npm run lint
npm run build
```

Additional quality assurance should cover:

- Authentication and business profile workflows.
- AI generation success and failure states.
- Input validation and unexpected responses.
- Keyboard navigation and visible focus states.
- Responsive layouts across desktop, tablet, and mobile.
- Production deployment and environment configuration.

Accessibility and performance should be evaluated using tools such as Lighthouse, axe, or WAVE. Report results from actual test runs rather than assumed results.

---

## AI Content Quality and Responsible Use

AI-generated content can contain inaccuracies, unsupported claims, or unsuitable recommendations.

RankForge AI includes validation and review stages intended to improve the quality and consistency of generated blog content.

However:

- Generated content should be reviewed before publication.
- Business-specific facts should be verified.
- SEO recommendations should be evaluated in their business context.
- AI-generated output should not be treated as a guarantee of search-engine rankings.
- AI service availability and response quality may vary.

---

## Security

- Keep API keys and server-side credentials private.
- Do not commit local environment files.
- Keep the Gemini API key on the server.
- Configure Firebase Authentication and Firestore security rules appropriately.
- Validate server-side inputs.
- Review deployment environment variables before publishing.
- Avoid logging sensitive credentials or personal information.

---

## Limitations and Future Improvements

Potential areas for further development include:

- Expanded automated end-to-end testing.
- Additional accessibility and performance audits.
- Improved AI response monitoring and evaluation.
- More comprehensive error reporting and recovery.
- Further improvements to SEO analysis and content recommendations.

AI-generated recommendations depend on the information supplied and the availability of the configured AI service. They should be treated as assistance rather than guaranteed SEO outcomes.

---

## Deployment Verification Checklist

Before considering a deployment complete:

- [ ] Confirm the production build succeeds.
- [ ] Confirm the deployment uses the correct Nitro preset.
- [ ] Verify required environment variables are configured.
- [ ] Verify authentication and business profile functionality.
- [ ] Test important AI-powered workflows.
- [ ] Check error handling and failure states.
- [ ] Verify responsive layouts and keyboard navigation.
- [ ] Check the production URL and important routes.
- [ ] Review deployment logs for unexpected errors.

If a deployment introduces a critical issue, use the hosting provider's deployment history to investigate and roll back to a previously working deployment when appropriate.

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

**RankForge AI** — Bringing AI-powered SEO workflows together.