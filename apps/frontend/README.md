# Career Education Advisor - Frontend

This is the frontend application for the Career Education Advisor platform, built with Next.js, React, TypeScript, and TailwindCSS.

## Features

- **Modern React/Next.js Application**: Built with Next.js 14 and React 18
- **TypeScript Support**: Full TypeScript integration for type safety
- **TailwindCSS Styling**: Responsive design with utility-first CSS framework
- **Component Library**: Reusable UI components (Button, Input, Select, etc.)
- **Authentication System**: Complete auth flow with login, register, and protected routes
- **Form Validation**: Zod-based form validation with react-hook-form
- **Error Handling**: Comprehensive error boundaries and error pages
- **Responsive Design**: Mobile-first responsive design
- **Accessibility**: WCAG compliant components

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── auth/              # Authentication pages
│   ├── dashboard/         # Dashboard page
│   ├── profile/           # Profile management
│   ├── layout.tsx         # Root layout
│   ├── page.tsx           # Home page
│   ├── globals.css        # Global styles
│   ├── loading.tsx        # Global loading page
│   ├── error.tsx          # Global error page
│   └── not-found.tsx      # 404 page
├── components/            # Reusable components
│   ├── auth/              # Authentication components
│   ├── common/            # Common components (ErrorBoundary)
│   ├── layout/            # Layout components (Navigation, Footer)
│   └── ui/                # UI components (Button, Input, etc.)
├── contexts/              # React contexts
│   └── AuthContext.tsx    # Authentication context
├── hooks/                 # Custom React hooks
│   └── useFormError.ts    # Form error handling hook
├── lib/                   # Utility libraries
│   ├── api.ts             # API client
│   └── validations.ts     # Form validation schemas
└── utils/                 # Utility functions
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm test` - Run tests
- `npm run test:watch` - Run tests in watch mode

## Key Components

### UI Components
- **Button**: Flexible button component with variants and sizes
- **Input**: Form input with validation and error handling
- **Select**: Dropdown select component
- **Checkbox**: Checkbox input component
- **Loading**: Loading spinner component
- **Alert**: Alert/notification component

### Layout Components
- **Navigation**: Responsive navigation with mobile menu
- **Footer**: Site footer with links and information
- **ErrorBoundary**: Error boundary for graceful error handling

### Authentication
- **AuthContext**: Global authentication state management
- **ProtectedRoute**: Route protection component
- **Login/Register Pages**: Complete authentication flow

## Styling

The application uses TailwindCSS for styling with:
- Custom color palette (primary blue, secondary green)
- Responsive breakpoints
- Custom animations and transitions
- Utility classes for common patterns

## Form Handling

Forms use react-hook-form with Zod validation:
- Type-safe form validation
- Real-time error feedback
- Consistent error handling
- Accessibility support

## API Integration

The API client (`lib/api.ts`) provides:
- Centralized API configuration
- Automatic token handling
- Error handling and typing
- Request/response interceptors

## Testing

Testing setup includes:
- Jest for unit testing
- React Testing Library for component testing
- Custom test utilities
- Coverage reporting

## Environment Variables

Required environment variables:
- `NEXT_PUBLIC_API_URL`: Backend API URL

## Development Guidelines

1. Use TypeScript for all new code
2. Follow the established component patterns
3. Use TailwindCSS for styling
4. Write tests for new components
5. Follow accessibility best practices
6. Use the established error handling patterns

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)