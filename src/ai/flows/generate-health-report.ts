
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
  name: z.string().describe('User\'s name'),
  age: z.number().describe('User\'s age'),
  gender: z.string().describe('User\'s gender'),
  height: z.number().describe('User\'s height in cm').optional(),
  weight: z.number().describe('User\'s weight in kg').optional(),
  bodyFatPercentage: z.number().describe('User\'s body fat percentage').optional(),
  subcutaneousFat: z.number().describe("User's subcutaneous fat percentage").optional(),
  bmi: z.number().describe('User\'s BMI').optional(),
  bmr: z.number().describe('User\'s BMR').optional(),
  visceralFat: z.number().describe('User\'s visceral fat level').optional(),
  bodyAge: z.number().describe('User\'s body age').optional(),
  skeletalMusclePercentage: z.number().describe('User\'s skeletal muscle percentage').optional(),
  bloodSugar: z.number().describe("User's fasting blood sugar level in mg/dL").optional(),
  systolicBP: z.number().describe('User\'s systolic blood pressure in mmHg').optional(),
  diastolicBP: z.number().describe('User\'s diastolic blood pressure in mmHg').optional(),
});
export type HealthReportInput = z.infer<typeof HealthReportInputSchema>;

const HealthReportOutputSchema = z.object({
  report: z.string().describe('Comprehensive health report in conversational Hindi'),
});
export type HealthReportOutput = z.infer<typeof HealthReportOutputSchema>;

export async function generateHealthReport(input: HealthReportInput): Promise<HealthReportOutput> {
  return generateHealthReportFlow(input);
}

const generateHealthReportPrompt = ai.definePrompt({
  name: 'generateHealthReportPrompt',
  input: {schema: HealthReportInputSchema},
  output: {schema: HealthReportOutputSchema},
  prompt: `You are an AI health assistant. Your task is to generate a very detailed and comprehensive health report based on the data provided.

  **Crucially, the entire report must be in simple, conversational Hindi (bolchal wali bhasha), as if you are a friendly health advisor talking to a friend. Avoid formal and technical Hindi words.**

  The report should be structured in HTML with TailwindCSS classes. Each section should be wrapped in a 'report-section' div like this: <div class="report-section mb-4 p-4 bg-muted/30 rounded-lg"><pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">...</pre></div>.
  - Use <strong class="text-primary text-lg" style="border-bottom: 2px double;"> for main headings.
  - Use <strong class="text-primary text-base" style="border-bottom: 2px double;"> for sub-headings.
  - Use <strong class="text-base"> for labels like Name, Age etc. in the header.

  The report should analyze the following health data and for each indicator, you MUST provide the analysis in the following order:
  
  1.  <strong class="text-primary text-base" style="border-bottom: 2px double;">इसका मतलब है:</strong> A very detailed, simple, and comprehensive explanation in conversational Hindi of what the indicator is and why it's important.
  2.  <strong class="text-primary text-base" style="border-bottom: 2px double;">Ideal Range:</strong> The ideal range for that indicator. **The 'Ideal Range' label and its value MUST be in English, and the value should be wrapped in a green-colored span like this: <strong class="text-primary">18.5 - 24.9</strong>**. For gender-specific ranges, provide both.
  3.  <strong class="text-primary text-base" style="border-bottom: 2px double;">आपका मान:</strong> The user's specific value and their status (e.g., Normal, High, Low) in conversational Hindi.
  4.  <strong class="text-primary text-base" style="border-bottom: 2px double;">Analysis:</strong> A very detailed and comprehensive explanation in conversational Hindi of the potential health risks associated with their specific value. Be very specific about the risks.

  If a value for a health indicator is not provided or is 0, you must state that the data was not provided for that section and that you cannot perform an analysis. For example: "इस सेक्शन के लिए डेटा प्रदान नहीं किया गया था, इसलिए विश्लेषण नहीं किया जा सकता।" Do not attempt to analyze it.

  The indicators to analyze are:
  - BMI and Weight Status
  - Body Fat, Subcutaneous Fat, and Visceral Fat
  - Body Age
  - Skeletal Muscle
  - BMR
  - Blood Pressure
  - Blood Sugar

  - A final section titled "<strong class="text-primary text-lg" style="border-bottom: 2px double;">Overall Health Risk</strong>" that summarizes all the potential health risks identified in the report in a detailed and comprehensive manner. Do NOT include improvement suggestions.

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
  Blood Sugar: {{{bloodSugar}}} mg/dL
  Blood Pressure: {{{systolicBP}}}/{{{diastolicBP}}} mmHg

  Make sure the report is extremely detailed, comprehensive, easy to understand, and gives a clear picture of health risks in a friendly tone.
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
    

    