
'use server';

import type { HealthReportInput, HealthReportOutput } from '@/ai/flows/generate-health-report';
import { z } from 'zod';
import { generateHealthReport } from '@/ai/flows/generate-health-report';

const HealthReportInputSchema = z.object({
  name: z.string().describe("User's name"),
  age: z.number().describe("User's age"),
  gender: z.string().describe("User's gender"),
  height: z.number().describe("User's height in cm"),
  weight: z.number().describe("User's weight in kg"),
  bodyFatPercentage: z.number().describe("User's body fat percentage"),
  subcutaneousFat: z.number().describe("User's subcutaneous fat percentage"),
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

function getSubcutaneousFatStatus(percentage: number, gender: string): string {
    if (gender === 'Male') {
        if (percentage < 8.6) return 'कम (Low)';
        if (percentage <= 16.7) return 'सामान्य (Normal)';
        return 'उच्च (High)';
    } else { // Female
        if (percentage < 18.5) return 'कम (Low)';
        if (percentage <= 28.7) return 'सामान्य (Normal)';
        return 'उच्च (High)';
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
    const subcutaneousFatStatus = getSubcutaneousFatStatus(data.subcutaneousFat, data.gender);
    const visceralFatStatus = getVisceralFatStatus(data.visceralFat);
    const skeletalMuscleStatus = getSkeletalMuscleStatus(data.skeletalMusclePercentage, data.gender);

    const getHealthRisks = () => {
        const risks = [];
        if (data.bmi >= 25) {
            risks.push("- **ज़्यादा बीएमआई (High BMI):** आपका बीएमआई नॉर्मल से ज़्यादा है, जिससे टाइप 2 डायबिटीज़, दिल की बीमारी और हाई ब्लड प्रेशर का खतरा बढ़ सकता है।");
        }
        if (data.bmi < 18.5) {
            risks.push("- **कम बीएमआई (Low BMI):** आपका बीएमआई नॉर्मल से कम है, जो कमज़ोर इम्युनिटी, हड्डियों की कमज़ोरी और पोषक तत्वों की कमी का संकेत हो सकता है।");
        }

        if ( (data.gender === 'Male' && data.bodyFatPercentage >= 25) || (data.gender === 'Female' && data.bodyFatPercentage >= 33) ) {
            risks.push("- **ज़्यादा बॉडी फैट (High Body Fat):** शरीर में ज़्यादा फैट, खासकर पेट के आस-पास, दिल की बीमारियों का खतरा बढ़ा सकता है।");
        }
        if ( (data.gender === 'Male' && data.bodyFatPercentage < 8) || (data.gender === 'Female' && data.bodyFatPercentage < 21) ) {
            risks.push("- **कम बॉडी फैट (Low Body Fat):** बहुत कम बॉडी फैट भी सेहत के लिए ठीक नहीं है। इससे हॉर्मोनल गड़बड़ी और एनर्जी की कमी हो सकती है।");
        }
        
        if (data.visceralFat >= 10) {
            risks.push("- **ज़्यादा आंत का फैट (High Visceral Fat):** यह आपके अंदरूनी अंगों के पास का फैट है। इसका ज़्यादा होना दिल की बीमारी और स्ट्रोक जैसी गंभीर समस्याओं का बड़ा कारण बन सकता है।");
        }

        if ( (data.gender === 'Male' && data.skeletalMusclePercentage < 33) || (data.gender === 'Female' && data.skeletalMusclePercentage < 24) ) {
            risks.push("- **कम मांसपेशियां (Low Skeletal Muscle):** मांसपेशियों का कम होना मेटाबॉलिज़्म को धीमा कर सकता है और उम्र के साथ ताकत में कमी ला सकता है।");
        }
        if ( (data.gender === 'Male' && data.skeletalMusclePercentage > 40) || (data.gender === 'Female' && data.skeletalMusclePercentage > 30) ) {
            risks.push("- **ज़्यादा मांसपेशियां (High Skeletal Muscle):** अच्छी मांसपेशियां ज़रूरी हैं, लेकिन बहुत ज़्यादा होना भी शरीर पर तनाव का संकेत हो सकता है, खासकर अगर सही खान-पान और आराम न मिले।");
        }
        
        if (data.bodyAge > data.age) {
            risks.push(`- **बॉडी ऐज (Body Age):** आपकी बॉडी ऐज (${data.bodyAge}) आपकी असली उम्र (${data.age}) से ज़्यादा है। इसका मतलब है कि आपकी जीवनशैली आपके शरीर को तेज़ी से बूढ़ा बना रही है।`);
        }

        if (risks.length === 0) {
            return "आपकी रिपोर्ट के हिसाब से, सेहत से जुड़ा कोई बड़ा खतरा नहीं दिख रहा है। यह बहुत अच्छी बात है! फिर भी, एक हेल्दी लाइफ़स्टाइल बनाए रखें और समय-समय पर अपनी सेहत की जाँच कराते रहें ताकि भविष्य में कोई परेशानी न हो।";
        }

        return "आपकी रिपोर्ट के आधार पर, सेहत से जुड़े इन खतरों पर ध्यान देने की ज़रूरत है:\n\n" + risks.join("\n\n");
    }

    const reportDate = new Date().toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' });

    const getBmiRisk = () => {
        if (data.bmi >= 25) return "आपका बीएमआई नॉर्मल से ज़्यादा है, जिससे टाइप 2 डायबिटीज़, दिल की बीमारी और हाई ब्लड प्रेशर का खतरा बढ़ सकता है।";
        if (data.bmi < 18.5) return "आपका बीएमआई नॉर्मल से कम है, जो कमज़ोर इम्युनिटी, हड्डियों की कमज़ोरी और पोषक तत्वों की कमी का संकेत हो सकता है।";
        return "आपका बीएमआई स्वस्थ सीमा में है।";
    }

    const getBodyFatRisk = () => {
        if ((data.gender === 'Male' && data.bodyFatPercentage >= 25) || (data.gender === 'Female' && data.bodyFatPercentage >= 33)) return "शरीर में ज़्यादा फैट, खासकर पेट के आस-पास, दिल की बीमारियों का खतरा बढ़ा सकता है।";
        if ((data.gender === 'Male' && data.bodyFatPercentage < 8) || (data.gender === 'Female' && data.bodyFatPercentage < 21)) return "बहुत कम बॉडी फैट भी सेहत के लिए ठीक नहीं है। इससे हॉर्मोनल गड़बड़ी और एनर्जी की कमी हो सकती है।";
        return "आपका बॉडी फैट स्वस्थ सीमा में है।";
    }
    
    const getVisceralFatRisk = () => {
        if (data.visceralFat >= 10) return "यह आपके अंदरूनी अंगों के पास का फैट है। इसका ज़्यादा होना दिल की बीमारी और स्ट्रोक जैसी गंभीर समस्याओं का बड़ा कारण बन सकता है।";
        return "आपका आंत का फैट स्वस्थ स्तर पर है।";
    }

    const getSkeletalMuscleRisk = () => {
        if ((data.gender === 'Male' && data.skeletalMusclePercentage < 33) || (data.gender === 'Female' && data.skeletalMusclePercentage < 24)) return "मांसपेशियों का कम होना मेटाबॉलिज़्म को धीमा कर सकता है और उम्र के साथ ताकत में कमी ला सकता है।";
        if ((data.gender === 'Male' && data.skeletalMusclePercentage > 40) || (data.gender === 'Female' && data.skeletalMusclePercentage > 30)) return "अच्छी मांसपेशियां ज़रूरी हैं, लेकिन बहुत ज़्यादा होना भी शरीर पर तनाव का संकेत हो सकता है, खासकर अगर सही खान-पान और आराम न मिले।";
        return "आपकी मांसपेशियों का स्तर स्वस्थ है।";
    }

    const getBodyAgeRisk = () => {
        if (data.bodyAge > data.age) return `आपकी बॉडी ऐज (${data.bodyAge}) आपकी असली उम्र (${data.age}) से ज़्यादा है। इसका मतलब है कि आपकी जीवनशैली आपके शरीर को तेज़ी से बूढ़ा बना रही है।`;
        if (data.bodyAge < data.age) return `आपकी बॉडी ऐज (${data.bodyAge}) आपकी असली उम्र (${data.age}) से कम है। यह एक बहुत अच्छा संकेत है और दिखाता है कि आप अपनी उम्र के हिसाब से काफी फिट हैं।`;
        return "आपकी बॉडी ऐज आपकी असली उम्र के बराबर है, जो अच्छा है।";
    }

    const report = `
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary">================================</strong>
<strong class="text-primary">**आपकी हेल्थ रिपोर्ट**</strong>
<strong class="text-primary">================================</strong>

<div style="text-align: right; margin-bottom: 1rem;"><strong>**तारीख:** ${reportDate}</strong></div>

**नाम:** ${data.name}
**उम्र:** ${data.age} साल
**लिंग:** ${data.gender}
**लंबाई:** ${data.height} सेमी
**वजन:** ${data.weight} किग्रा

<strong class="text-primary">--------------------------------</strong>
<strong class="text-primary">**आपकी सेहत के मुख्य संकेत**</strong>
<strong class="text-primary">--------------------------------</strong>
</pre>
</div>
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary">**1. बॉडी मास इंडेक्स (BMI):**</strong>
   - **इसका मतलब है:** BMI आपकी लंबाई के हिसाब से आपके वजन को मापता है। यह बताता है कि आपका वजन हेल्दी है या नहीं।
   - **Ideal Range:** <strong class="text-primary">18.5 - 24.9</strong>
   - **आपका मान:** ${data.bmi.toFixed(1)} (${bmiStatus})
   - **सेहत का खतरा:** ${getBmiRisk()}
</pre>
</div>
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary">**2. बॉडी फैट (Body Fat %):**</strong>
   - **इसका मतलब है:** यह आपके शरीर के कुल वजन में फैट (चर्बी) का हिस्सा बताता है। शरीर के लिए फैट ज़रूरी है, लेकिन इसका ज़्यादा या कम होना सेहत के लिए ठीक नहीं है।
   - **Ideal Range (Male):** <strong class="text-primary">8% - 20%</strong>
   - **Ideal Range (Female):** <strong class="text-primary">21% - 33%</strong>
   - **आपका मान:** ${data.bodyFatPercentage}% (${bodyFatStatus})
   - **सेहत का खतरा:** ${getBodyFatRisk()}
</pre>
</div>
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary">**3. चमड़ी के नीचे का फैट (Subcutaneous Fat):**</strong>
   - **इसका मतलब है:** यह फैट आपकी त्वचा के ठीक नीचे होता है और शरीर का तापमान सही रखने में मदद करता है।
   - **Ideal Range (Male):** <strong class="text-primary">8.6% - 16.7%</strong>
   - **Ideal Range (Female):** <strong class="text-primary">18.5% - 28.7%</strong>
   - **आपका मान:** ${data.subcutaneousFat}% (${subcutaneousFatStatus})
   - **सेहत का खतरा:** इसका ज़्यादा होना सीधे तौर पर किसी बड़ी बीमारी का कारण नहीं है, लेकिन यह बताता है कि शरीर में कुल फैट बढ़ रहा है, जो आगे चलकर परेशानी दे सकता है।
</pre>
</div>
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary">**4. आंत का फैट (Visceral Fat):**</strong>
   - **इसका मतलब है:** यह फैट पेट में आपके अंगों (जैसे लिवर, किडनी) के आसपास जमा होता है।
   - **Ideal Range:** <strong class="text-primary">1 - 9 (Healthy)</strong>
   - **आपका मान:** लेवल ${data.visceralFat} (${visceralFatStatus})
   - **सेहत का खतरा:** ${getVisceralFatRisk()}
</pre>
</div>
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary">**5. मांसपेशियां (Skeletal Muscle):**</strong>
   - **इसका मतलब है:** ये वो मांसपेशियां हैं जो आपकी हड्डियों से जुड़ी होती हैं और शरीर को चलने-फिरने में मदद करती हैं।
   - **Ideal Range (Male):** <strong class="text-primary">33% - 40%</strong>
   - **Ideal Range (Female):** <strong class="text-primary">24% - 30%</strong>
   - **आपका मान:** ${data.skeletalMusclePercentage}% (${skeletalMuscleStatus})
   - **सेहत का खतरा:** ${getSkeletalMuscleRisk()}
</pre>
</div>
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary">**6. बॉडी ऐज (Body Age):**</strong>
   - **इसका मतलब है:** बॉडी ऐज आपके शरीर के मेटाबॉलिज़्म के आधार पर आपकी सेहत का अंदाज़ा लगाती है।
   - **Ideal:** आपकी असली उम्र (${data.age}) के बराबर या उससे कम।
   - **आपका मान:** ${data.bodyAge} साल
   - **सेहत का खतरा:** ${getBodyAgeRisk()}
</pre>
</div>
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary">**7. बेसल मेटाबोलिक रेट (BMR):**</strong>
   - **इसका मतलब है:** BMR वो कैलोरी है जो आपका शरीर आराम करते समय (जैसे सांस लेना, दिल का धड़कना) इस्तेमाल करता है।
   - **आपका मान:** ${data.bmr} कैलोरी/दिन
   - **सेहत का खतरा:** कम BMR का मतलब है कि आपका मेटाबॉलिज़्म धीमा है, जिससे वजन बढ़ सकता है। ज़्यादा BMR का मतलब है कि आपको ज़्यादा कैलोरी की ज़रूरत है।
</pre>
</div>
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary">सुधार के लिए सुझाव</strong>

- **खान-पान:** अपनी डाइट में ज़्यादा फल, सब्ज़ियां और सलाद शामिल करें। तली हुई और मीठी चीज़ें कम खाएं।
- **एक्सरसाइज़:** रोज़ कम से कम 30 मिनट टहलें या कोई हल्की-फुल्की एक्सरसाइज़ करें।
- **लाइफ़स्टाइल:** पर्याप्त नींद लें (7-8 घंटे) और तनाव कम करने की कोशिश करें।
</pre>
</div>
`;
    return { report };
}

export async function isApiKeySet(): Promise<{ isSet: boolean }> {
    return { isSet: !!process.env.GOOGLE_API_KEY };
}

export async function handleGenerateReport(
  data: HealthReportInput
): Promise<{ data: HealthReportOutput | null; error: string | null }> {
  const validatedData = HealthReportInputSchema.safeParse(data);

  if (!validatedData.success) {
    return { data: null, error: 'Invalid input data.' };
  }
  
  try {
    const apiKeySet = await isApiKeySet();
    let result: HealthReportOutput;
    if (apiKeySet.isSet) {
       result = await generateHealthReport(validatedData.data);
    } else {
        console.warn("GOOGLE_API_KEY is not set. Falling back to static report generation. Please set the GOOGLE_API_KEY environment variable for AI-powered reports.");
        result = generateStaticReport(validatedData.data);
    }
    return { data: result, error: null };
  } catch (e: any) {
    console.error(e);
    return { data: null, error: e.message || 'An unexpected error occurred.' };
  }
}
