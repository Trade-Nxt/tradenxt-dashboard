# TradeNXT Admin Dashboard

A comprehensive admin dashboard for the TradeNXT B2B e-commerce platform built with React, TypeScript, and Tailwind CSS.

## Features

- **Authentication**: Secure admin login with JWT tokens
- **Dashboard**: Overview with key metrics and recent orders
- **Customer Management**: View, search, and manage customer accounts
- **Product Management**: Manage product catalog with search and filters
- **Order Management**: Track and manage customer orders
- **Reports & Analytics**: Business insights with interactive charts

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS with professional design system
- **State Management**: Zustand
- **Forms**: React Hook Form with Zod validation
- **Charts**: Recharts
- **Icons**: Lucide React
- **Notifications**: Sonner

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- TradeNXT backend server running on port 5000

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open [http://localhost:3001](http://localhost:3001) in your browser

### Default Admin Credentials

Use the admin credentials from your backend seeded data:
- Username: `admin`
- Password: `admin123`

## Project Structure

```
src/
├── components/
│   ├── layout/          # Layout components
│   └── ui/              # Reusable UI components
├── pages/               # Page components
├── services/            # API services
├── stores/              # Zustand stores
├── types/               # TypeScript type definitions
├── lib/                 # Utility functions
└── main.tsx            # Application entry point
```

## API Integration

The dashboard integrates with the TradeNXT backend API:

- **Authentication**: `/api/auth/*`
- **Dashboard**: `/api/admin/dashboard/*`
- **Customers**: `/api/admin/customers/*`
- **Products**: `/api/admin/products/*`
- **Orders**: `/api/admin/orders/*`
- **Reports**: `/api/admin/reports/*`

## Design System

- **Colors**: Professional blue and gray palette
- **Typography**: Inter font family
- **Components**: Consistent card-based layout
- **Responsive**: Mobile-first responsive design

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

### Code Style

- TypeScript for type safety
- Functional components with hooks
- Tailwind CSS for styling
- ESLint for code quality

## Deployment

1. Build the application:
```bash
npm run build
```

2. Deploy the `dist` folder to your web server

3. Configure your web server to serve the React app and proxy API requests to the backend

## License

This project is part of the TradeNXT platform.