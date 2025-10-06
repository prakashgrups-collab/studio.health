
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
  subcutaneousFat: z.number().describe("User's subcutaneous fat percentage"),
  bmi: z.number().describe("User's BMI"),
  bmr: z.number().describe("User's BMR"),
  visceralFat: z.number().describe("User's visceral fat level"),
  bodyAge: z.number().describe("User's body age"),
  skeletalMusclePercentage: z.number().describe("User's skeletal muscle percentage"),
  bloodPressure: z.string().describe("User's blood pressure"),
  bloodSugarLevel: z.number().describe("User's blood sugar level"),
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

function getBloodPressureStatus(bp: string): string {
    const parts = bp.split('/');
    if (parts.length !== 2) return 'अमान्य (Invalid)';
    const systolic = parseInt(parts[0], 10);
    const diastolic = parseInt(parts[1], 10);

    if (isNaN(systolic) || isNaN(diastolic)) return 'अमान्य (Invalid)';
    
    if (systolic < 90 || diastolic < 60) return 'निम्न (Low)';
    if (systolic <= 120 && diastolic <= 80) return 'सामान्य (Normal)';
    if (systolic >= 121 && systolic <= 129 && diastolic < 80) return 'बढ़ा हुआ (Elevated)';
    if (systolic >= 130 && systolic <= 139 || diastolic >= 80 && diastolic <= 89) return 'उच्च रक्तचाप स्टेज 1 (Hypertension Stage 1)';
    if (systolic >= 140 || diastolic >= 90) return 'उच्च रक्तचाप स्टेज 2 (Hypertension Stage 2)';
    if (systolic > 180 || diastolic > 120) return 'उच्च रक्तचाप संकट (Hypertensive Crisis)';
    
    return 'सामान्य (Normal)';
}

function getBloodSugarStatus(sugar: number): string {
    // Assuming fasting blood sugar
    if (sugar < 70) return 'निम्न (Low)';
    if (sugar >= 70 && sugar <= 100) return 'सामान्य (Normal)';
    if (sugar >= 101 && sugar <= 125) return 'प्रीडायबिटीज (Prediabetes)';
    return 'मधुमेह (Diabetes)';
}


function generateStaticReport(data: HealthReportInput): HealthReportOutput {
    const bmiStatus = getBmiStatus(data.bmi);
    const bodyFatStatus = getBodyFatStatus(data.bodyFatPercentage, data.gender);
    const subcutaneousFatStatus = getSubcutaneousFatStatus(data.subcutaneousFat, data.gender);
    const visceralFatStatus = getVisceralFatStatus(data.visceralFat);
    const skeletalMuscleStatus = getSkeletalMuscleStatus(data.skeletalMusclePercentage, data.gender);
    const bloodPressureStatus = getBloodPressureStatus(data.bloodPressure);
    const bloodSugarStatus = getBloodSugarStatus(data.bloodSugarLevel);

    const getHealthRisks = () => {
        const risks = [];
        if (data.bmi >= 25) {
            risks.push("- **उच्च बीएमआई (High BMI):** आपका बीएमआई सामान्य से अधिक है, जो टाइप 2 मधुमेह, हृदय रोग और उच्च रक्तचाप जैसी स्थितियों के लिए एक जोखिम कारक है।");
        }
        if (data.bmi < 18.5) {
            risks.push("- **कम बीएमआई (Low BMI):** आपका बीएमआई सामान्य से कम है, जो कमजोर प्रतिरक्षा प्रणाली, ऑस्टियोपोरोसिस और पोषक तत्वों की कमी का संकेत हो सकता है।");
        }

        if ( (data.gender === 'Male' && data.bodyFatPercentage >= 25) || (data.gender === 'Female' && data.bodyFatPercentage >= 33) ) {
            risks.push("- **उच्च शारीरिक वसा (High Body Fat):** अतिरिक्त शारीरिक वसा, विशेष रूप से पेट के आसपास, हृदय संबंधी समस्याओं और चयापचय संबंधी विकारों का खतरा बढ़ा सकता है।");
        }
        if ( (data.gender === 'Male' && data.bodyFatPercentage < 8) || (data.gender === 'Female' && data.bodyFatPercentage < 21) ) {
            risks.push("- **कम शारीरिक वसा (Low Body Fat):** बहुत कम शारीरिक वसा भी स्वास्थ्य के लिए हानिकारक हो सकता है, जिससे हार्मोनल असंतुलन, विटामिन की कमी और ऊर्जा की कमी हो सकती है।");
        }
        
        if (data.visceralFat >= 10) {
            risks.push("- **उच्च आंत का वसा (High Visceral Fat):** यह आपके अंगों के आसपास का वसा है और इसका उच्च स्तर हृदय रोग, स्ट्रोक और कुछ प्रकार के कैंसर के लिए एक गंभीर जोखिम है।");
        }

        if ( (data.gender === 'Male' && data.skeletalMusclePercentage < 33) || (data.gender === 'Female' && data.skeletalMusclePercentage < 24) ) {
            risks.push("- **कम कंकाल की मांसपेशी (Low Skeletal Muscle):** मांसपेशियों का कम प्रतिशत चयापचय को धीमा कर सकता है और उम्र के साथ ताकत और गतिशीलता में कमी ला सकता है।");
        }
        if ( (data.gender === 'Male' && data.skeletalMusclePercentage > 40) || (data.gender === 'Female' && data.skeletalMusclePercentage > 30) ) {
            risks.push("- **उच्च कंकाल की मांसपेशी (High Skeletal Muscle):** जबकि स्वस्थ मांसपेशियां महत्वपूर्ण हैं, अत्यधिक उच्च स्तर भी शरीर पर तनाव का संकेत दे सकता है, खासकर अगर यह उचित पोषण और आराम के साथ संतुलित न हो।");
        }
        
        const bpParts = data.bloodPressure.split('/');
        const systolic = parseInt(bpParts[0], 10);
        if (systolic >= 130) {
            risks.push("- **उच्च रक्तचाप (High Blood Pressure):** आपका रक्तचाप बढ़ा हुआ है, जिससे हृदय रोग, स्ट्रोक और गुर्दे की बीमारियों का खतरा बढ़ जाता है।");
        }

        if (data.bloodSugarLevel > 100) {
            risks.push("- **उच्च रक्त शर्करा (High Blood Sugar):** आपका रक्त शर्करा का स्तर सामान्य से अधिक है, जो प्रीडायबिटीज या मधुमेह का संकेत हो सकता है।");
        }

        if (data.bodyAge > data.age) {
            risks.push(`- **शारीरिक आयु (Body Age):** आपकी शारीरिक आयु (${data.bodyAge}) आपकी वास्तविक आयु (${data.age}) से अधिक है, जो यह दर्शाता है कि आपकी जीवनशैली आपके शरीर को तेजी से बूढ़ा कर रही है।`);
        }

        if (risks.length === 0) {
            return "आपकी रिपोर्ट के आधार पर, कोई महत्वपूर्ण तत्काल स्वास्थ्य जोखिम नहीं पाए गए हैं। यह एक उत्कृष्ट संकेत है! हालांकि, एक स्वस्थ जीवन शैली बनाए रखना और भविष्य में किसी भी संभावित जोखिम को रोकने के लिए नियमित रूप से अपने स्वास्थ्य की निगरानी करना महत्वपूर्ण है।";
        }

        return "आपकी रिपोर्ट के आधार पर, निम्नलिखित संभावित स्वास्थ्य जोखिमों पर ध्यान देने की आवश्यकता है:\n\n" + risks.join("\n\n");
    }

    const reportDate = new Date().toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' });

    const report = `
<H>================================</H>
<H>**व्यक्तिगत स्वास्थ्य रिपोर्ट**</H>
<H>================================</H>

<div style="text-align: right; margin-bottom: 1rem;">**तारीख:** ${reportDate}</div>

**नाम:** ${data.name}
**आयु:** ${data.age} वर्ष
**लिंग:** ${data.gender}
**ऊंचाई:** ${data.height} सेमी
**वजन:** ${data.weight} किग्रा

<H>--------------------------------</H>
<H>**मुख्य स्वास्थ्य संकेतक**</H>
<H>--------------------------------</H>

<H>**1. बॉडी मास इंडेक्स (BMI):**</H> ${data.bmi.toFixed(1)}
   - **स्थिति:** ${bmiStatus}
   - **स्पष्टीकरण:** बॉडी मास इंडेक्स (बीएमआई) आपकी ऊंचाई के संबंध में आपके वजन का मूल्यांकन करता है। यह एक सामान्य संकेतक है कि आपका वजन स्वस्थ श्रेणी में है या नहीं। आपका "${bmiStatus}" स्तर बताता है कि आपको अपने वजन पर ध्यान देने की आवश्यकता हो सकती है, चाहे वह कम हो या अधिक, क्योंकि यह समग्र स्वास्थ्य को प्रभावित कर सकता है।

<H>**2. रक्तचाप (Blood Pressure):**</H> ${data.bloodPressure} mmHg
   - **स्थिति:** ${bloodPressureStatus}
   - **स्पष्टीकरण:** रक्तचाप आपकी धमनियों की दीवारों पर रक्त द्वारा लगाए गए दबाव का माप है। सामान्य रक्तचाप बनाए रखना हृदय स्वास्थ्य के लिए महत्वपूर्ण है। आपका "${bloodPressureStatus}" स्तर एक महत्वपूर्ण संकेतक है।

<H>**3. रक्त शर्करा (Blood Sugar):**</H> ${data.bloodSugarLevel} mg/dL
   - **स्थिति:** ${bloodSugarStatus}
   - **स्पष्टीकरण:** रक्त शर्करा का स्तर आपके रक्त में ग्लूकोज की मात्रा को इंगित करता है। यह ऊर्जा चयापचय के लिए महत्वपूर्ण है। आपका "${bloodSugarStatus}" स्तर मधुमेह के जोखिम का आकलन करने में मदद करता है।

<H>**4. शारीरिक वसा प्रतिशत (Body Fat %):**</H> ${data.bodyFatPercentage}%
   - **स्थिति:** ${bodyFatStatus}
   - **स्पष्टीकरण:** यह आपके शरीर के कुल वजन में से वसा के हिस्से को प्रतिशत में मापता है। ऊर्जा भंडारण, विटामिन अवशोषण और हार्मोन विनियमन के लिए शारीरिक वसा आवश्यक है। हालांकि, "${bodyFatStatus}" श्रेणी का मतलब है कि वसा का स्तर आदर्श सीमा से बाहर हो सकता है, जिससे स्वास्थ्य संबंधी समस्याएं हो सकती हैं।

<H>**5. चमड़े के नीचे की वसा (Subcutaneous Fat):**</H> ${data.subcutaneousFat}%
   - **स्थिति:** ${subcutaneousFatStatus}
   - **स्पष्टीकरण:** यह वसा त्वचा के ठीक नीचे पाया जाता है और शरीर के तापमान को नियंत्रित करने में मदद करता है। आपका "${subcutaneousFatStatus}" स्तर यह इंगित करता है कि क्या यह एक स्वस्थ सीमा के भीतर है।

<H>**6. आंत का वसा (Visceral Fat):**</H> स्तर ${data.visceralFat}
   - **स्थिति:** ${visceralFatStatus}
   - **स्पष्टीकरण:** यह वसा आपके पेट के अंगों, जैसे कि यकृत, अग्न्याशय और आंतों के आसपास जमा होता है। यह चयापचय सिंड्रोम, टाइप 2 मधुमेह और हृदय रोग जैसी गंभीर स्वास्थ्य स्थितियों के लिए एक महत्वपूर्ण जोखिम कारक है। आपका "${visceralFatStatus}" स्तर यह दर्शाता है कि आपको जीवनशैली में बदलाव पर विचार करने की आवश्यकता हो सकती है।

<H>**7. कंकाल की मांसपेशी (Skeletal Muscle):**</H> ${data.skeletalMusclePercentage}%
   - **स्थिति:** ${skeletalMuscleStatus}
   - **स्पष्टीकरण:** यह उन मांसपेशियों का प्रतिशत है जो आपकी हड्डियों से जुड़ी होती हैं और शरीर की गति, मुद्रा और शक्ति के लिए जिम्मेदार होती हैं। एक स्वस्थ कंकाल की मांसपेशी प्रतिशत चयापचय को बढ़ावा देता है और उम्र बढ़ने के साथ ताकत बनाए रखने में मदद करता है। आपका "${skeletalMuscleStatus}" स्तर आपकी वर्तमान मांसपेशियों की स्थिति को इंगित करता है।

<H>**8. शारीरिक आयु (Body Age):**</H> ${data.bodyAge} वर्ष
   - **स्पष्टीकरण:** शारीरिक आयु आपके शरीर की चयापचय दर (BMR) और अन्य स्वास्थ्य संकेतकों के आधार पर एक गणना है। यह आपकी वास्तविक आयु की तुलना में आपके शरीर के समग्र स्वास्थ्य और फिटनेस का अनुमान लगाता है। यदि आपकी शारीरिक आयु आपकी वास्तविक आयु से अधिक है, तो यह संकेत हो सकता है कि आपकी जीवनशैली आपके शरीर को तेजी से बूढ़ा कर रही है।

<H>**9. बेसल मेटाबोलिक रेट (BMR):**</H> ${data.bmr} कैलोरी/दिन
   - **स्पष्टीकरण:** बेसल मेटाबोलिक रेट (बीएमआर) वह ऊर्जा या कैलोरी की मात्रा है जो आपके शरीर को आराम की स्थिति में बुनियादी कार्यों (जैसे सांस लेना, रक्त परिसंचरण) को बनाए रखने के लिए चाहिए। यह जानना वजन प्रबंधन के लिए महत्वपूर्ण है, क्योंकि यह आपको यह समझने में मदद करता है कि आपको प्रतिदिन कितनी कैलोरी का सेवन करना चाहिए।

<H>--------------------------------</H>
<H>**समग्र स्वास्थ्य जोखिम**</H>
<H>--------------------------------</H>

${getHealthRisks()}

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
    // Simulate a network delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    const result = generateStaticReport(validatedData.data);
    return { data: result, error: null };
  } catch (e: any) {
    console.error(e);
    return { data: null, error: e.message || 'An unexpected error occurred.' };
  }
}
