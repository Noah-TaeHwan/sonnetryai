# SonnetryAI Supabase Setup

This directory contains the Supabase configuration and database schema for SonnetryAI MVP.

## Setup Instructions

### 1. Install Supabase CLI

```bash
npm install -g supabase
```

### 2. Initialize Local Development

```bash
# Start local Supabase instance
supabase start

# Apply migrations
supabase db reset

# The local instance will be available at:
# - API: http://localhost:54321
# - Studio: http://localhost:54323
# - Database: postgresql://postgres:postgres@localhost:54322/postgres
```

### 3. Environment Variables

Create a `.env` file in the project root with:

```env
SUPABASE_URL=http://localhost:54321
SUPABASE_ANON_KEY=your_anon_key_from_supabase_start_output
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_from_supabase_start_output
```

### 4. Production Setup

1. Create a new Supabase project at https://supabase.com
2. Link your local project:
   ```bash
   supabase link --project-ref your-project-ref
   ```
3. Push migrations to production:
   ```bash
   supabase db push
   ```
4. Update environment variables with production values

## Database Schema

### Core Tables

- **profiles**: User profiles extending Supabase auth
- **projects**: Writing projects with metadata
- **documents**: Hierarchical document structure (parts > chapters > scenes)
- **characters**: Character information and relationships
- **locations**: Story locations and settings
- **text_segments**: Authorship tracking for AI/human content

### AI & Import Tables

- **import_jobs**: Smart Import processing status
- **ai_usage**: AI service usage tracking
- **chat_sessions**: AI chat conversations
- **chat_messages**: Individual chat messages

### Security

All tables have Row Level Security (RLS) enabled with policies ensuring users can only access their own data.

### Triggers & Functions

- Automatic user profile creation on signup
- Word count updates when document content changes
- Character mention count tracking
- Updated timestamp management

## Development Data

The `seed.sql` file contains sample data for development and testing, including:
- Demo user profile
- Sample projects with Korean content
- Hierarchical document structure
- Character and location data
- Text segments with authorship tracking
- AI usage examples

## Migrations

Migrations are stored in the `migrations/` directory:
- `001_initial_schema.sql`: Core database schema
- `002_rls_policies.sql`: Row Level Security policies

To create a new migration:
```bash
supabase migration new migration_name
```