'use server';

import type { HealthReportInput, HealthReportOutput } from '@/ai/flows/generate-health-report';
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

function generateStaticReport(data: HealthReportInput): HealthReportOutput {
    const report = `
हेल्थ रिपोर्ट

नाम: ${data.name}
आयु: ${data.age}
लिंग: ${data.gender}

बीएमआई (BMI): ${data.bmi}
वजन की स्थिति: आपके बीएमआई के आधार पर, आपका वजन सामान्य सीमा के भीतर है।

शारीरिक वसा (Body Fat): ${data.bodyFatPercentage}%
आंत का वसा (Visceral Fat): ${data.visceralFat}
मांसपेशियाँ (Muscles): ${data.musclePercentage}%

सुझाव:
- आहार: संतुलित आहार लें जिसमें फल, सब्जियां और साबुत अनाज शामिल हों।
- व्यायाम: सप्ताह में कम से कम 150 मिनट मध्यम तीव्रता वाले व्यायाम का लक्ष्य रखें।
- जीवनशैली: पर्याप्त नींद लें और तनाव का प्रबंधन करें।

यह एक सामान्यीकृत रिपोर्ट है। विस्तृत सलाह के लिए कृपया डॉक्टर से सलाह लें।
`;
    return { report };
}

export async function isApiKeySet(): Promise<{ isSet: boolean }> {
    return { isSet: true }; // Always return true as we are not using the API key
}

export async function handleGenerateReport(
  data: HealthReportInput
): Promise<{ data: HealthReportOutput | null; error: string | null }> {
  const validatedData = HealthReportInputSchema.safeParse(data);

  if (!validatedData.success) {
    return { data: null, error: 'Invalid input data.' };
  }
  
  try {
    // Simulate a network delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    const result = generateStaticReport(validatedData.data);
    return { data: result, error: null };
  } catch (e: any) {
    console.error(e);
    return { data: null, error: e.message || 'An unexpected error occurred.' };
  }
}
