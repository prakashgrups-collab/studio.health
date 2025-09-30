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
  bodyAge: z.number().describe("User's body age"),
  skeletalMusclePercentage: z.number().describe("User's skeletal muscle percentage"),
});

function getBmiStatus(bmi: number): string {
  if (bmi < 18.5) return 'कम वजन (Underweight)';
  if (bmi < 24.9) return 'सामान्य वजन (Normal weight)';
  if (bmi < 29.9) return 'अधिक वजन (Overweight)';
  return 'मोटापा (Obesity)';
}

function getBodyFatStatus(percentage: number, gender: string): string {
    if (gender === 'Male') {
        if (percentage < 8) return 'बहुत कम (Too low)';
        if (percentage < 20) return 'स्वस्थ (Healthy)';
        if (percentage < 25) return 'अधिक (High)';
        return 'बहुत अधिक (Very high)';
    } else { // Female
        if (percentage < 21) return 'बहुत कम (Too low)';
        if (percentage < 33) return 'स्वस्थ (Healthy)';
        if (percentage < 39) return 'अधिक (High)';
        return 'बहुत अधिक (Very high)';
    }
}

function getVisceralFatStatus(level: number): string {
    if (level < 10) return 'स्वस्थ (Healthy)';
    if (level < 15) return 'अधिक (High)';
    return 'बहुत अधिक (Very high)';
}

function getSkeletalMuscleStatus(percentage: number, gender: string): string {
    if (gender === 'Male') {
        if (percentage < 33) return 'कम (Low)';
        if (percentage >= 33 && percentage <= 40) return 'सामान्य (Normal)';
        return 'उच्च (High)';
    } else { // Female
        if (percentage < 24) return 'कम (Low)';
        if (percentage >= 24 && percentage <= 30) return 'सामान्य (Normal)';
        return 'उच्च (High)';
    }
}


function generateStaticReport(data: HealthReportInput): HealthReportOutput {
    const bmiStatus = getBmiStatus(data.bmi);
    const bodyFatStatus = getBodyFatStatus(data.bodyFatPercentage, data.gender);
    const visceralFatStatus = getVisceralFatStatus(data.visceralFat);
    const skeletalMuscleStatus = getSkeletalMuscleStatus(data.skeletalMusclePercentage, data.gender);

    const report = `
================================
व्यक्तिगत स्वास्थ्य रिपोर्ट
================================

नाम: ${data.name}
आयु: ${data.age} वर्ष
लिंग: ${data.gender}
ऊंचाई: ${data.height} सेमी
वजन: ${data.weight} किग्रा

--------------------------------
मुख्य स्वास्थ्य संकेतक
--------------------------------

1. बॉडी मास इंडेक्स (BMI): ${data.bmi.toFixed(1)}
   - स्थिति: ${bmiStatus}
   - स्पष्टीकरण: बीएमआई आपके वजन और ऊंचाई के आधार पर शरीर में वसा का एक माप है। यह इंगित करता है कि आपकी ऊंचाई के लिए आपका वजन स्वस्थ है या नहीं। "${bmiStatus}" का मतलब है कि आप इस श्रेणी में आते हैं।

2. शारीरिक वसा प्रतिशत (Body Fat %): ${data.bodyFatPercentage}%
   - स्थिति: ${bodyFatStatus}
   - स्पष्टीकरण: यह आपके शरीर में वसा के कुल प्रतिशत को मापता है। स्वस्थ शरीर के लिए वसा आवश्यक है, लेकिन बहुत अधिक या बहुत कम वसा स्वास्थ्य समस्याओं का कारण बन सकती है।

3. आंत का वसा (Visceral Fat): स्तर ${data.visceralFat}
   - स्थिति: ${visceralFatStatus}
   - स्पष्टीकरण: यह आपके पेट के अंगों के आसपास जमा होने वाला वसा है। इसका उच्च स्तर हृदय रोग और टाइप 2 मधुमेह जैसी गंभीर स्वास्थ्य समस्याओं के बढ़ते जोखिम से जुड़ा है।

4. कंकाल की मांसपेशी (Skeletal Muscle): ${data.skeletalMusclePercentage}%
   - स्थिति: ${skeletalMuscleStatus}
   - स्पष्टीकरण: यह उन मांसपेशियों का प्रतिशत है जो आपकी हड्डियों से जुड़ी होती हैं और शरीर को स्थानांतरित करने में मदद करती हैं। एक स्वस्थ कंकाल की मांसपेशी प्रतिशत बेहतर चयापचय और समग्र शक्ति के लिए महत्वपूर्ण है।

5. शारीरिक आयु (Body Age): ${data.bodyAge} वर्ष
   - स्पष्टीकरण: शारीरिक आयु आपके शरीर की चयापचय दर और समग्र स्वास्थ्य के आधार पर एक अनुमान है। यदि आपकी शारीरिक आयु आपकी वास्तविक आयु से कम है, तो यह एक अच्छा संकेत है। यदि यह अधिक है, तो यह संकेत दे सकता है कि आपको अपनी जीवनशैली में सुधार करने की आवश्यकता है।

6. बेसल मेटाबोलिक रेट (BMR): ${data.bmr} कैलोरी/दिन
   - स्पष्टीकरण: BMR उन कैलोरी की संख्या है जो आपका शरीर आराम करते समय जलाता है। यह आपके शरीर को जीवित रखने के लिए आवश्यक न्यूनतम ऊर्जा है। इसे जानने से आपको अपने वजन प्रबंधन के लिए कैलोरी की जरूरत को समझने में मदद मिलती है।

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
