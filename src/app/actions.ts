'use server';

import { generateHealthReport, type HealthReportInput, type HealthReportOutput } from '@/ai/flows/generate-health-report';
import { z } from 'zod';

const HealthReportInputSchema = z.object({
  name: z.string().describe("User's name"),
  age: z.number().describe("User's age"),
  gender: z.string().describe("User's gender"),
  height: z.number().describe("User's height in cm"),
  weight: z.number().describe("User's weight in kg"),
  bodyFatPercentage: z.number().describe("User's body fat percentage"),
  bmi: z.number().describe("User's BMI"),
  bmr: z.number().describe("User's BMR"),
  visceralFat: z.number().describe("User's visceral fat level"),
  musclePercentage: z.number().describe("User's muscle percentage"),
});

export async function isApiKeySet(): Promise<{ isSet: boolean }> {
    return { isSet: !!process.env.GEMINI_API_KEY };
}

export async function handleGenerateReport(
  data: HealthReportInput
): Promise<{ data: HealthReportOutput | null; error: string | null }> {
  const validatedData = HealthReportInputSchema.safeParse(data);

  if (!validatedData.success) {
    return { data: null, error: 'Invalid input data.' };
  }
  
  if (!process.env.GEMINI_API_KEY) {
    return { data: null, error: 'GEMINI_API_KEY is not set.' };
  }
  
  try {
    const result = await generateHealthReport(validatedData.data);
    return { data: result, error: null };
  } catch (e: any) {
    console.error(e);
    return { data: null, error: e.message || 'An unexpected error occurred.' };
  }
}
