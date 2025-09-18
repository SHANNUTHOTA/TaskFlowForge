# Overview

This is a full-stack role-based access control (RBAC) web application built with React and Express. The system supports three distinct user roles: Admin, Manager, and Student, each with their own isolated dashboards and functionality. Admins can manage users, Managers can create and manage quizzes, and Students can take quizzes and view their results.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for client-side routing with role-based route protection
- **State Management**: React Query (TanStack Query) for server state management and React Context for authentication state
- **UI Framework**: Shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling
- **Forms**: React Hook Form with Zod validation schemas
- **Build Tool**: Vite for development and production builds

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Authentication**: Passport.js with local strategy using session-based authentication
- **Session Storage**: PostgreSQL-backed sessions using connect-pg-simple
- **Password Hashing**: Node.js crypto module with scrypt algorithm
- **API Design**: RESTful endpoints with role-based middleware protection

## Database Architecture
- **Database**: PostgreSQL with Neon serverless
- **ORM**: Drizzle ORM for type-safe database operations
- **Schema**: Four main tables (users, quizzes, questions, quiz_attempts) with proper relations
- **Migrations**: Drizzle Kit for schema migrations and database management

## Authentication & Authorization
- **Strategy**: Session-based authentication with HTTP-only cookies
- **Password Security**: Scrypt hashing with salt for password storage
- **Role-Based Access**: Middleware functions that check user roles before allowing access to protected routes
- **Frontend Protection**: Protected route components that redirect unauthorized users

## Application Structure
- **Monorepo Design**: Shared types and schemas between frontend and backend
- **Role Separation**: Complete isolation of functionality by user role with dedicated dashboards
- **API Layer**: Clean separation between client and server with standardized error handling

# External Dependencies

## Database & Storage
- **Neon Database**: Serverless PostgreSQL hosting
- **Drizzle ORM**: Database toolkit and ORM with PostgreSQL driver
- **Connect PG Simple**: PostgreSQL session store for Express sessions

## UI & Frontend Libraries
- **Shadcn/ui**: Complete UI component library built on Radix UI
- **Radix UI**: Headless UI primitives for accessible components
- **Tailwind CSS**: Utility-first CSS framework for styling
- **TanStack React Query**: Data synchronization and caching library
- **React Hook Form**: Form handling with validation
- **Wouter**: Lightweight routing library for React

## Backend Libraries
- **Passport.js**: Authentication middleware with local strategy
- **Express Session**: Session management middleware
- **BCryptJS**: Password hashing utility
- **Zod**: Schema validation library used across frontend and backend

## Development Tools
- **Vite**: Build tool and development server
- **TypeScript**: Type safety across the entire stack
- **ESBuild**: Fast bundler for production builds
- **Replit Plugins**: Development environment enhancements for Replit

## Validation & Type Safety
- **Drizzle Zod**: Automatic Zod schema generation from database schema
- **Shared Schema**: Common type definitions used by both frontend and backend