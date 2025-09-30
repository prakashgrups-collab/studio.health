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

function getMusclePercentageStatus(percentage: number, gender: string): string {
    if (gender === 'Male') {
        if (percentage < 33) return 'कम (Low)';
        return 'सामान्य (Normal)';
    } else { // Female
        if (percentage < 24) return 'कम (Low)';
        return 'सामान्य (Normal)';
    }
}


function generateStaticReport(data: HealthReportInput): HealthReportOutput {
    const bmiStatus = getBmiStatus(data.bmi);
    const bodyFatStatus = getBodyFatStatus(data.bodyFatPercentage, data.gender);
    const visceralFatStatus = getVisceralFatStatus(data.visceralFat);
    const musclePercentageStatus = getMusclePercentageStatus(data.musclePercentage, data.gender);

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

4. मांसपेशी प्रतिशत (Muscle %): ${data.musclePercentage}%
   - स्थिति: ${musclePercentageStatus}
   - स्पष्टीकरण: यह आपके शरीर में मांसपेशियों के प्रतिशत का प्रतिनिधित्व करता है। उच्च मांसपेशी प्रतिशत एक स्वस्थ चयापचय (metabolism) में योगदान देता है और शरीर को मजबूत बनाए रखता है।

5. बेसल मेटाबोलिक रेट (BMR): ${data.bmr} कैलोरी/दिन
   - स्पष्टीकरण: BMR उन कैलोरी की संख्या है जो आपका शरीर आराम करते समय जलाता है। यह आपके शरीर को जीवित रखने के लिए आवश्यक न्यूनतम ऊर्जा है। इसे जानने से आपको अपने वजन प्रबंधन के लिए कैलोरी की जरूरत को समझने में मदद मिलती है।

--------------------------------
विस्तृत विश्लेषण और सुझाव
--------------------------------

**वजन और बीएमआई:**
आपका बीएमआई ${bmiStatus} श्रेणी में है।
${bmiStatus === 'सामान्य वजन (Normal weight)' ? 'यह एक बहुत अच्छी बात है! इसे बनाए रखने की कोशिश करें।' : (bmiStatus === 'कम वजन (Underweight)' ? 'आपको स्वस्थ तरीके से वजन बढ़ाने पर ध्यान देना चाहिए। अपने आहार में प्रोटीन और स्वस्थ वसा शामिल करें।' : 'आपको वजन कम करने पर विचार करना चाहिए ताकि आप एक स्वस्थ सीमा में आ सकें।')}

**शारीरिक संरचना:**
आपका शारीरिक वसा प्रतिशत ${bodyFatStatus} है और आंत का वसा स्तर ${visceralFatStatus} है।
${bodyFatStatus !== 'स्वस्थ (Healthy)' || visceralFatStatus !== 'स्वस्थ (Healthy)' ? 'आपके वसा का स्तर आदर्श सीमा में नहीं है। हृदय व्यायाम (cardio) और शक्ति प्रशिक्षण (strength training) दोनों को अपने रूटीन में शामिल करने से वसा कम करने और मांसपेशियों को बढ़ाने में मदद मिल सकती है।' : 'आपकी शारीरिक संरचना स्वस्थ श्रेणी में है। बहुत बढ़िया!'}

**मांसपेशियों का स्वास्थ्य:**
आपका मांसपेशी प्रतिशत ${musclePercentageStatus} है।
${musclePercentageStatus === 'कम (Low)' ? 'मांसपेशियों को बढ़ाने के लिए, अपने आहार में पर्याप्त प्रोटीन शामिल करें और नियमित रूप से शक्ति प्रशिक्षण (जैसे वजन उठाना) करें।' : 'आपकी मांसपेशियों का प्रतिशत सामान्य है, जो आपके चयापचय और समग्र शक्ति के लिए अच्छा है।'}

--------------------------------
सामान्य सुधार के लिए सुझाव
--------------------------------

*   **आहार (Diet):**
    *   विविधतापूर्ण और संतुलित आहार का सेवन करें। अपनी थाली में विभिन्न प्रकार की सब्जियां, फल, साबुत अनाज, दालें और लीन प्रोटीन (जैसे चिकन, मछली, टोफू) शामिल करें।
    *   प्रसंस्कृत खाद्य पदार्थ, शक्कर युक्त पेय और अस्वास्थ्यकर वसा (जैसे तला हुआ भोजन) का सेवन सीमित करें।
    *   दिन भर में पर्याप्त पानी पिएं (लगभग 8-10 गिलास)।

*   **व्यायाम (Exercise):**
    *   प्रति सप्ताह कम से कम 150 मिनट मध्यम-तीव्रता वाला एरोबिक व्यायाम (जैसे तेज चलना, साइकिल चलाना, तैरना) करने का लक्ष्य रखें।
    *   सप्ताह में कम से कम 2 दिन सभी प्रमुख मांसपेशी समूहों के लिए शक्ति प्रशिक्षण गतिविधियों को शामिल करें।

*   **जीवनशैली (Lifestyle):**
    *   हर रात 7-9 घंटे की गुणवत्ता वाली नींद लेने का लक्ष्य रखें।
    *   तनाव को प्रबंधित करने के लिए स्वस्थ तरीके खोजें, जैसे कि ध्यान, योग, गहरी सांस लेना या कोई शौक अपनाना।
    *   धूम्रपान और अत्यधिक शराब के सेवन से बचें।

--------------------------------
अस्वीकरण (Disclaimer)
--------------------------------
यह रिपोर्ट प्रदान किए गए डेटा पर आधारित एक सामान्यीकृत सारांश है। यह पेशेवर चिकित्सा सलाह का विकल्प नहीं है। किसी भी स्वास्थ्य संबंधी चिंता के लिए या अपनी दिनचर्या में कोई बड़ा बदलाव करने से पहले कृपया डॉक्टर या प्रमाणित स्वास्थ्य पेशेवर से सलाह लें।
`;
    return { report };
}

export async function isApiKeySet(): Promise<{ isSet: boolean }> {
    return { isSet: true }; // Always return true as we are not using the API key
}

export async function handleGenerateReport(
  data: HealthReportInput
): Promise<{ data: HealthReportoutput | null; error: string | null }> {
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
