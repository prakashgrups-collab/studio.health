
'use server';

/**
 * @fileOverview Generates a comprehensive health report in Hindi based on user input data.
 *
 * - generateHealthReport - A function that generates the health report.
 * - HealthReportInput - The input type for the generateHealthReport function.
 * - HealthReportOutput - The return type for the generateHealthReport function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const HealthReportInputSchema = z.object({
  name: z.string().describe('User\u0027s name'),
  age: z.number().describe('User\u0027s age'),
  gender: z.string().describe('User\u0027s gender'),
  height: z.number().describe('User\u0027s height in cm'),
  weight: z.number().describe('User\u0027s weight in kg'),
  bodyFatPercentage: z.number().describe('User\u0027s body fat percentage'),
  subcutaneousFat: z.number().describe("User's subcutaneous fat percentage"),
  bmi: z.number().describe('User\u0027s BMI'),
  bmr: z.number().describe('User\u0027s BMR'),
  visceralFat: z.number().describe('User\u0027s visceral fat level'),
  bodyAge: z.number().describe('User\u0027s body age'),
  skeletalMusclePercentage: z.number().describe('User\u0027s skeletal muscle percentage'),
});
export type HealthReportInput = z.infer<typeof HealthReportInputSchema>;

const HealthReportOutputSchema = z.object({
  report: z.string().describe('Comprehensive health report in Hindi'),
});
export type HealthReportOutput = z.infer<typeof HealthReportOutputSchema>;

export async function generateHealthReport(input: HealthReportInput): Promise<HealthReportOutput> {
  return generateHealthReportFlow(input);
}

const generateHealthReportPrompt = ai.definePrompt({
  name: 'generateHealthReportPrompt',
  input: {schema: HealthReportInputSchema},
  output: {schema: HealthReportOutputSchema},
  prompt: `You are an AI health assistant that generates health reports in Hindi.

  Analyze the following health data and generate a comprehensive health report in Hindi. The report should include:

  - Personal Information (Name, Age, Gender)
  - For each of the following health indicators, include the user's value, their status (e.g., Normal, High), the ideal range, and a brief explanation.
    - BMI and Weight Status
    - Analysis of Body Fat, Subcutaneous Fat, and Visceral Fat
    - Body Age
    - Skeletal Muscle
    - BMR
  - Potential Health Risks (Diabetes, Heart Issues, etc.) based on the data.
  - Improvement Suggestions (Diet, Exercise, Lifestyle)

  Health Data:
  Name: {{{name}}}
  Age: {{{age}}}
  Gender: {{{gender}}}
  Height: {{{height}}} cm
  Weight: {{{weight}}} kg
  Body Fat: {{{bodyFatPercentage}}}%
  Subcutaneous Fat: {{{subcutaneousFat}}}%
  BMI: {{{bmi}}}
  BMR: {{{bmr}}}
  Visceral Fat: {{{visceralFat}}}
  Body Age: {{{bodyAge}}}
  Skeletal Muscle: {{{skeletalMusclePercentage}}}%

  Ensure the report is detailed, easy to understand, and provides actionable advice. The final report must be in Hindi.
  `,
});

const generateHealthReportFlow = ai.defineFlow(
  {
    name: 'generateHealthReportFlow',
    inputSchema: HealthReportInputSchema,
    outputSchema: HealthReportOutputSchema,
  },
  async input => {
    const {output} = await generateHealthReportPrompt(input, {config: {safetySettings: [{
        category: 'HARM_CATEGORY_HATE_SPEECH',
        threshold: 'BLOCK_ONLY_HIGH',
      },
      {
        category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
        threshold: 'BLOCK_NONE',
      },
      {
        category: 'HARM_CATEGORY_HARASSMENT',
        threshold: 'BLOCK_MEDIUM_AND_ABOVE',
      },
      {
        category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
        threshold: 'BLOCK_LOW_AND_ABOVE',
      }]}});
    return output!;
  }
);
