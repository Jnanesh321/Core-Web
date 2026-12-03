
import { z } from "zod";
import { submitJoinApplicationSchema } from "@/types/join-application.schema";

export const joinSchema = submitJoinApplicationSchema;
export type JoinInput = z.infer<typeof joinSchema>;

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name")
    .max(80),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address"),
  subject: z
    .string()
    .trim()
    .min(3, "Subject is too short")
    .max(120),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters")
    .max(2000),
});

export type ContactInput = z.infer<typeof contactSchema>;

export const registrationSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  email: z.string().trim().email("Enter a valid email address"),
  teamName: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(500).optional(),
});
export type RegistrationInput = z.infer<typeof registrationSchema>;
