# QRFlow - Dynamic QR Code Management Platform

## Overview

QRFlow is a comprehensive SaaS platform for creating and managing dynamic QR codes with real-time analytics. The application enables users to generate QR codes that can have their destination URLs changed without needing to regenerate the code itself. Built with a modern tech stack, it features user authentication, subscription management, analytics tracking, and a responsive web interface.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **React 18** with TypeScript for type-safe component development
- **Vite** as the build tool for fast development and optimized production builds
- **Wouter** for lightweight client-side routing
- **Tailwind CSS** with **shadcn/ui** component library for consistent, modern UI design
- **TanStack Query** for server state management and API caching
- **React Hook Form** with Zod validation for form handling

### Backend Architecture
- **Express.js** server with TypeScript
- **PostgreSQL** database with **Drizzle ORM** for type-safe database operations
- **Neon Database** as the serverless PostgreSQL provider
- **RESTful API** design with structured error handling
- **Session-based authentication** using express-session with PostgreSQL storage

### Authentication & Authorization
- **Replit Auth** integration using OpenID Connect (OIDC)
- **Passport.js** for authentication strategy management
- Session management with secure cookies and CSRF protection
- User profile management with email, name, and avatar support

### Database Design
- **Users table** with subscription management fields (Stripe integration ready)
- **QR Codes table** for storing QR code metadata and destination URLs
- **QR Code Scans table** for analytics and tracking
- **Sessions table** for secure session storage (required for Replit Auth)

### Subscription & Payment System
- **Stripe** integration for payment processing (frontend components ready)
- Tiered subscription plans (free, basic, pro, enterprise)
- Credit-based system with free tier offering 10 QR codes
- Subscription status tracking and limit enforcement

### Analytics & Monitoring
- Real-time scan tracking and analytics
- User dashboard with QR code usage statistics
- Performance monitoring and error tracking

## External Dependencies

### Database & Infrastructure
- **Neon Database** - Serverless PostgreSQL hosting
- **WebSocket support** via 'ws' package for Neon connection pooling

### Authentication Services
- **Replit Auth** - OIDC-based authentication provider
- **OpenID Client** for OAuth2/OIDC implementation

### Payment Processing
- **Stripe** - Payment processing and subscription management
- **@stripe/stripe-js** and **@stripe/react-stripe-js** for frontend integration

### UI Framework & Styling
- **Radix UI** - Comprehensive component primitives library
- **Tailwind CSS** - Utility-first CSS framework
- **Lucide React** - Icon library
- **Inter Font** - Typography from Google Fonts

### Development & Build Tools
- **TypeScript** - Type safety across the entire stack
- **Vite** - Frontend build tool with HMR
- **ESBuild** - Fast backend bundling for production
- **Drizzle Kit** - Database migration and schema management

### State Management & API
- **TanStack React Query** - Server state synchronization
- **React Hook Form** - Form state management
- **Zod** - Runtime type validation

### Security & Utilities
- **bcryptjs** - Password hashing
- **nanoid** - Secure ID generation
- **memoizee** - Function memoization for performance

## Database Setup Instructions

### Required Tables
Приложение требует создания следующих таблиц в PostgreSQL/Supabase:

1. **sessions** - обязательная таблица для Replit Auth
2. **users** - пользователи с полями для подписки
3. **qr_codes** - QR коды с метаданными
4. **qr_code_scans** - аналитика сканирований

### Автоматическое создание таблиц
Схема базы данных определена в `shared/schema.ts`. Для создания таблиц выполните:

```bash
# Создание/обновление таблиц
npm run db:push

# Принудительное пересоздание при проблемах
npm run db:push --force
```

### Настройка Supabase
1. Создайте проект в [Supabase Dashboard](https://supabase.com/dashboard/projects)
2. Перейдите в раздел "Connect" → "Connection string" → "Transaction pooler"
3. Скопируйте URI и замените `[YOUR-PASSWORD]` на пароль базы данных
4. Добавьте DATABASE_URL в переменные окружения
5. Запустите `npm run db:push` для создания таблиц

### Структура таблиц
Все таблицы создаются автоматически на основе TypeScript схемы с:
- UUID первичными ключами
- Внешними ключами с каскадным удалением
- Индексами для производительности
- Значениями по умолчанию
- Временными метками created_at/updated_at