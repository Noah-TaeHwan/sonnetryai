# 🚀 SonnetryAI

<div align="center">

[![React](https://img.shields.io/badge/React-19.1.0-blue.svg)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8.3-blue.svg)](https://www.typescriptlang.org/)
[![React Router](https://img.shields.io/badge/React_Router-v7-green.svg)](https://reactrouter.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Enabled-orange.svg)](https://supabase.com/)
[![License](https://img.shields.io/badge/License-MIT-purple.svg)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

**AI-Powered Writing Platform for the Global Creator**

[🌐 Live Demo](https://sonnetryai.com) | [📖 Documentation](docs/README.md) | [🐛 Report Bug](https://github.com/sonnetryai/issues) | [✨ Request Feature](https://github.com/sonnetryai/issues)

</div>

---

## 🌟 Overview

SonnetryAI is a sophisticated AI-powered writing assistant that transforms how content creators work. Built with cutting-edge technology and enterprise-grade architecture, it offers intelligent writing assistance with seamless Korean/English multilingual support, real-time collaboration, and advanced authorship tracking.

### 🎯 Key Highlights

- **🤖 Advanced AI Integration** - Powered by Claude with context-aware Ghost Text predictions
- **🌐 True Multilingual Support** - Production-ready Korean/English with cultural adaptation
- **📊 Authorship Intelligence** - Industry-first tracking of human vs AI-generated content
- **⚡ Enterprise Performance** - Optimized with virtualization, caching, and SSR
- **🔒 Security First** - GDPR compliant with OAuth, RLS, and comprehensive security layers

## ✨ Features

### 🎨 Core Writing Features

#### Ghost Text Engine
Intelligent text prediction that learns from your writing style and adapts to your context. Our multilingual engine provides culturally-aware suggestions in both Korean and English.

```typescript
// Real-time, context-aware text predictions
const suggestion = await ghostTextEngine.predict(context);
```

#### Authorship Intelligence™
Revolutionary feature that tracks and visualizes the origin of content, distinguishing between human-written and AI-generated text with detailed analytics.

#### Smart Document Import
Seamlessly import and process documents from multiple formats:
- 📄 DOCX (Microsoft Word)
- 📝 Markdown files
- 📃 Plain text documents
- Automatic structure detection and formatting preservation

#### Focus Mode
Distraction-free writing environment with:
- ⏱️ Productivity timer and statistics
- 📊 Writing analytics and insights
- 🎯 Goal tracking and achievements
- 📈 Performance metrics

### 🚀 Advanced Capabilities

#### Real-time Collaboration
- WebSocket-powered synchronization
- Conflict-free editing with CRDT
- Live presence indicators
- Change tracking and version history

#### AI Chat Assistant
- Context-aware conversations
- Document-specific assistance
- Multi-session memory
- Export conversation history

#### Export Options
- Multiple format support (DOCX, MD, TXT, PDF)
- Metadata preservation
- Formatting retention
- Batch export capabilities

## 🛠️ Technology Stack

### Frontend
- **Framework**: React 19.1.0 with React Router v7
- **Language**: TypeScript 5.8.3
- **Styling**: TailwindCSS v4 with Vite plugin
- **UI Components**: Shadcn UI (Radix UI primitives)
- **State Management**: Zustand + Immer
- **Animations**: Framer Motion
- **Virtualization**: React Window

### Backend & Infrastructure
- **Database**: Supabase (PostgreSQL + Realtime + Auth)
- **AI Integration**: Anthropic Claude API
- **Authentication**: Supabase Auth with Google OAuth
- **Payments**: Lemon Squeezy integration
- **Deployment**: Vercel with Edge Functions
- **Monitoring**: Custom performance monitoring

### Architecture Highlights
- **65+ Service Modules** - Extreme modularity with clear separation of concerns
- **Multi-layer Caching** - Optimized performance with intelligent caching strategies
- **SSR with Hydration** - SEO-friendly with perfect hydration handling
- **Comprehensive Testing** - 4 test suites with 70+ automation scripts

## 🚀 Getting Started

### Prerequisites

- Node.js 20+ 
- npm 10+ or pnpm 8+
- Supabase CLI (for local development)
- Git

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/sonnetryai.git
cd sonnetryai
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. **Set up the database**
```bash
npm run db:setup
```

5. **Start the development server**
```bash
npm run dev
```

Your application will be available at `http://localhost:5173`

### Environment Configuration

Create a `.env` file with the following variables:

```env
# Supabase
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# AI Services
ANTHROPIC_API_KEY=your_anthropic_api_key

# Authentication
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Payments (Lemon Squeezy)
LEMONSQUEEZY_API_KEY=your_lemonsqueezy_key
LEMONSQUEEZY_WEBHOOK_SECRET=your_webhook_secret

# Optional Features
ENABLE_GHOST_TEXT=true
ENABLE_REAL_TIME_SYNC=true
```

## 📝 Development

### Project Structure

```
sonnetryai/
├── app/
│   ├── components/     # React components
│   │   ├── ui/         # Base UI components (Shadcn)
│   │   ├── editor/     # Editor components
│   │   └── ...         # Feature components
│   ├── lib/            # Business logic (65+ services)
│   │   ├── ai/         # AI integration services
│   │   ├── auth/       # Authentication services
│   │   └── ...         # Domain services
│   ├── routes/         # React Router v7 routes
│   ├── locales/        # i18n translations
│   └── styles/         # Global styles
├── supabase/           # Database migrations
├── scripts/            # Automation scripts
├── tests/              # Test suites
└── docs/               # Documentation
```

### Key Commands

```bash
# Development
npm run dev                 # Start dev server
npm run build               # Build for production
npm run typecheck           # Type checking

# Testing
npm run test                # Run unit tests
npm run test:ai-chat        # Test AI services
npm run test:e2e            # Run E2E tests
npm run test:performance    # Performance tests
npm run test:all            # Run all tests

# Database
npm run db:setup            # Setup local database
npm run db:verify           # Verify database
npm run migrate             # Run migrations

# Code Quality
npm run deps:audit          # Audit dependencies
npm run security:audit      # Security scan
npm run i18n:validate       # Validate translations

# Deployment
npm run deploy:production   # Deploy to production
npm run vercel:env          # Setup Vercel env
```

### Development Workflow

1. **Create a feature branch**
```bash
git checkout -b feature/your-feature
```

2. **Make your changes**
- Follow TypeScript best practices
- Use existing patterns and components
- Add tests for new features

3. **Run tests**
```bash
npm run test:all
npm run typecheck
```

4. **Commit with conventional commits**
```bash
git commit -m "feat: add new feature"
```

5. **Push and create PR**
```bash
git push origin feature/your-feature
```

## 🧪 Testing

### Testing Strategy

- **Unit Tests** - Vitest for utilities and hooks
- **Integration Tests** - API routes and services
- **E2E Tests** - Playwright for critical user flows
- **Performance Tests** - Custom performance benchmarks
- **AI Tests** - Dedicated AI service testing

### Running Tests

```bash
# Run specific test suites
npm run test                    # Unit tests
npm run test:ai-chat            # AI service tests
npm run test:e2e                # End-to-end tests
npm run test:performance        # Performance tests

# Coverage reports
npm run test:ai-chat:coverage   # AI test coverage

# Interactive modes
npm run test:ui                 # Vitest UI
npm run test:e2e:ui             # Playwright UI
```

## 🚀 Deployment

### Production Deployment

The application is configured for deployment on Vercel with automatic CI/CD:

```bash
# Build for production
npm run build

# Deploy to Vercel
npm run deploy:production

# Verify deployment
npm run monitoring:report
```

### Docker Deployment

```bash
# Build Docker image
docker build -t sonnetryai .

# Run container
docker run -p 3000:3000 sonnetryai
```

### Environment-specific Deployments

```bash
npm run deploy:dev          # Development environment
npm run deploy:staging      # Staging environment
npm run deploy:production   # Production environment
```

## 🌐 Internationalization

SonnetryAI features production-ready multilingual support with sophisticated SSR hydration handling:

### Supported Languages
- 🇰🇷 Korean (ko)
- 🇺🇸 English (en)

### Key Features
- SSR-safe hydration patterns
- Cultural adaptation beyond translation
- AI language-aware responses
- Automatic language detection

### Adding Translations

```bash
# Validate existing translations
npm run i18n:validate

# Add missing keys
npm run i18n:add-missing

# Generate translation report
npm run i18n:analyze
```

## 📊 Performance

### Optimization Strategies

- **Code Splitting** - Route-based automatic splitting
- **Virtualization** - Large document handling with react-window
- **Caching** - Multi-layer caching strategy
- **Lazy Loading** - Dynamic imports for heavy components
- **Bundle Optimization** - Manual chunk configuration

### Performance Monitoring

```bash
# Analyze bundle size
npm run analyze

# Performance testing
npm run test:performance

# Monitor Core Web Vitals
npm run monitoring:report
```

## 🔒 Security

### Security Features

- **Authentication** - Supabase Auth with OAuth providers
- **Authorization** - Row Level Security (RLS)
- **Data Protection** - GDPR compliance
- **Security Headers** - Comprehensive HTTP security headers
- **Input Validation** - Server and client-side validation
- **API Rate Limiting** - Request throttling and debouncing

### Security Auditing

```bash
# Security vulnerability scan
npm run security:audit

# Dependency audit
npm run deps:audit

# License compliance check
npm run license:check
```

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

### Development Guidelines

1. **Code Style** - Follow existing patterns and conventions
2. **TypeScript** - Maintain strict type safety
3. **Testing** - Add tests for new features
4. **Documentation** - Update docs for API changes
5. **Commits** - Use conventional commit format

### Reporting Issues

Found a bug or have a suggestion? Please [open an issue](https://github.com/sonnetryai/issues) with:
- Clear description
- Steps to reproduce
- Expected behavior
- Screenshots if applicable

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Anthropic** - For Claude API and AI capabilities
- **Supabase Team** - For the excellent BaaS platform
- **Radix UI** - For accessible component primitives
- **React Router Team** - For the modern routing solution
- **Open Source Community** - For invaluable contributions

## 📞 Support

- 📧 Email: support@sonnetryai.com
- 💬 Discord: [Join our community](https://discord.gg/sonnetryai)
- 🐦 Twitter: [@sonnetryai](https://twitter.com/sonnetryai)
- 📖 Documentation: [docs.sonnetryai.com](https://docs.sonnetryai.com)

---

<div align="center">

**Built with ❤️ by the SonnetryAI Team**

[Website](https://sonnetryai.com) • [Blog](https://blog.sonnetryai.com) • [Roadmap](https://roadmap.sonnetryai.com)

</div>