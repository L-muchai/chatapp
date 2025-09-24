# Overview

This is a real-time chat application built with a modern full-stack architecture. The app provides instant messaging capabilities between users with features like user authentication, profile setup, user search, and real-time message delivery with read receipts. The frontend uses React with TypeScript and shadcn/ui components, while the backend runs on Express.js with WebSocket support for real-time communication.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for development tooling
- **UI Library**: shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling
- **State Management**: TanStack Query (React Query) for server state management and React Context for global app state
- **Routing**: Wouter for lightweight client-side routing
- **Real-time Communication**: Native WebSocket API for instant messaging

## Backend Architecture
- **Framework**: Express.js with TypeScript for the REST API server
- **Authentication**: Passport.js with local strategy using session-based authentication
- **Session Management**: Express sessions stored in PostgreSQL using connect-pg-simple
- **Real-time Features**: WebSocket server for instant messaging and typing indicators
- **Password Security**: Node.js crypto module with scrypt for password hashing

## Data Storage
- **Database**: PostgreSQL with Neon serverless driver for cloud deployment
- **ORM**: Drizzle ORM for type-safe database queries and schema management
- **Schema**: Three main entities - users, chats, and messages with proper foreign key relationships
- **Session Store**: PostgreSQL-backed session storage for authentication persistence

## Authentication & Authorization
- **Strategy**: Session-based authentication using Passport.js local strategy
- **Password Handling**: Secure password hashing with scrypt and random salt generation
- **Session Security**: HTTP-only session cookies with PostgreSQL storage
- **Route Protection**: Server-side authentication middleware and client-side protected routes

## External Dependencies
- **Database Provider**: Neon serverless PostgreSQL for cloud database hosting
- **UI Components**: Radix UI for accessible, unstyled component primitives
- **Styling**: Tailwind CSS with CSS custom properties for theming
- **Development Tools**: Vite for fast development builds and hot module replacement
- **Real-time Communication**: Native WebSocket implementation without external services
- **Form Handling**: React Hook Form with Zod for schema validation
- **Date Utilities**: date-fns for date formatting and manipulation