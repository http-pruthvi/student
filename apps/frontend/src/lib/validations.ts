import { z } from 'zod';

// Authentication form validations
export const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Please enter a valid email address'),
  password: z
    .string()
    .min(1, 'Password is required')
    .min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .min(2, 'Name must be at least 2 characters')
    .max(50, 'Name must be less than 50 characters'),
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Please enter a valid email address'),
  password: z
    .string()
    .min(1, 'Password is required')
    .min(6, 'Password must be at least 6 characters')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must contain at least one uppercase letter, one lowercase letter, and one number'
    ),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
  age: z
    .number()
    .min(13, 'You must be at least 13 years old')
    .max(100, 'Please enter a valid age'),
  preferredLanguage: z.string().min(1, 'Please select a preferred language'),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

// Profile form validations
export const profileSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .min(2, 'Name must be at least 2 characters')
    .max(50, 'Name must be less than 50 characters'),
  age: z
    .number()
    .min(13, 'You must be at least 13 years old')
    .max(100, 'Please enter a valid age'),
  academicLevel: z.string().min(1, 'Please select your academic level'),
  subjects: z
    .array(z.string())
    .min(1, 'Please select at least one subject of interest'),
  interests: z
    .array(z.string())
    .min(1, 'Please select at least one area of interest'),
  careerAspirations: z
    .array(z.string())
    .min(1, 'Please select at least one career aspiration'),
  preferredLanguage: z.string().min(1, 'Please select a preferred language'),
});

// Type exports
export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
export type ProfileFormData = z.infer<typeof profileSchema>;