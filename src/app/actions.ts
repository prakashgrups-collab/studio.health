
'use server';

import type { HealthReportInput, HealthReportOutput } from '@/ai/flows/generate-health-report';
import { z } from 'zod';
import { generateHealthReport } from '@/ai/flows/generate-health-report';

const HealthReportInputSchema = z.object({
  name: z.string().describe("User's name"),
  age: z.number().describe("User's age"),
  gender: z.string().describe("User's gender"),
  height: z.number().describe("User's height in cm").optional(),
  weight: z.number().describe("User's weight in kg").optional(),
  bodyFatPercentage: z.number().describe("User's body fat percentage").optional(),
  subcutaneousFat: z.number().describe("User's subcutaneous fat percentage").optional(),
  bmi: z.number().describe("User's BMI").optional(),
  bmr: z.number().describe("User's BMR").optional(),
  visceralFat: z.number().describe("User's visceral fat level").optional(),
  bodyAge: z.number().describe("User's body age").optional(),
  skeletalMusclePercentage: z.number().describe("User's skeletal muscle percentage").optional(),
  bloodSugar: z.number().describe("User's fasting blood sugar level in mg/dL").optional(),
  systolicBP: z.number().describe("User's systolic blood pressure in mmHg").optional(),
  diastolicBP: z.number().describe("User's diastolic blood pressure in mmHg").optional(),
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

function getBloodSugarStatus(level: number): string {
    if (level < 70) return 'कम (Low)';
    if (level < 100) return 'सामान्य (Normal)';
    if (level < 126) return 'प्री-डायबिटीज़ (Pre-diabetes)';
    return 'डायबिटीज़ (Diabetes)';
}

function getBloodPressureStatus(systolic: number, diastolic: number): string {
    if (systolic < 90 || diastolic < 60) return 'कम (Low)';
    if (systolic < 120 && diastolic < 80) return 'सामान्य (Normal)';
    if (systolic >= 120 && systolic <= 129 && diastolic < 80) return 'बढ़ा हुआ (Elevated)';
    if (systolic >= 130 && systolic <= 139 || diastolic >= 80 && diastolic <= 89) return 'हाई - स्टेज 1 (High - Stage 1)';
    if (systolic >= 140 || diastolic >= 90) return 'हाई - स्टेज 2 (High - Stage 2)';
    if (systolic > 180 || diastolic > 120) return 'अत्यधिक हाई - आपातकालीन (Hypertensive Crisis)';
    return 'सामान्य (Normal)';
}


function generateStaticReport(data: HealthReportInput): HealthReportOutput {
    const bmiStatus = data.bmi ? getBmiStatus(data.bmi) : 'N/A';
    const bodyFatStatus = data.bodyFatPercentage ? getBodyFatStatus(data.bodyFatPercentage, data.gender) : 'N/A';
    const subcutaneousFatStatus = data.subcutaneousFat ? getSubcutaneousFatStatus(data.subcutaneousFat, data.gender) : 'N/A';
    const visceralFatStatus = data.visceralFat ? getVisceralFatStatus(data.visceralFat) : 'N/A';
    const skeletalMuscleStatus = data.skeletalMusclePercentage ? getSkeletalMuscleStatus(data.skeletalMusclePercentage, data.gender) : 'N/A';
    const bloodSugarStatus = data.bloodSugar ? getBloodSugarStatus(data.bloodSugar) : 'N/A';
    const bloodPressureStatus = data.systolicBP && data.diastolicBP ? getBloodPressureStatus(data.systolicBP, data.diastolicBP) : 'N/A';

    const noDataMessage = "इस सेक्शन के लिए डेटा प्रदान नहीं किया गया था, इसलिए विश्लेषण नहीं किया जा सकता।";

    const getOverallHealthRisks = () => {
        const risks = [];
        if (data.bmi && data.bmi >= 25) {
            risks.push("- **ज़्यादा बीएमआई (High BMI):** आपका बढ़ा हुआ बीएमआई टाइप 2 डायबिटीज़, दिल की बीमारी, और हाई ब्लड प्रेशर जैसी समस्याओं का खतरा बढ़ा सकता है। शरीर पर अतिरिक्त वजन आपके दिल और जोड़ों पर दबाव डालता है।");
        }
        if (data.bmi && data.bmi < 18.5) {
            risks.push("- **कम बीएमआई (Low BMI):** आपका कम बीएमआई कमज़ोर इम्युनिटी, हड्डियों के पतले होने (ऑस्टियोपोरोसिस), और ज़रूरी पोषक तत्वों की कमी का संकेत हो सकता है, जिससे आप जल्दी बीमार पड़ सकते हैं।");
        }

        if ( data.bodyFatPercentage && ((data.gender === 'Male' && data.bodyFatPercentage >= 25) || (data.gender === 'Female' && data.bodyFatPercentage >= 33)) ) {
            risks.push("- **ज़्यादा बॉडी फैट (High Body Fat):** शरीर में फैट की अधिक मात्रा, खासकर अगर यह आपके पेट के आस-पास जमा हो, तो यह दिल की बीमारियों, स्ट्रोक और कुछ प्रकार के कैंसर का खतरा बढ़ा सकती है।");
        }
         if ( data.bodyFatPercentage && ((data.gender === 'Male' && data.bodyFatPercentage < 8) || (data.gender === 'Female' && data.bodyFatPercentage < 21)) ) {
            risks.push("- **कम बॉडी फैट (Low Body Fat):** शरीर में फैट का बहुत कम होना भी हानिकारक है। यह हॉर्मोनल असंतुलन, ऊर्जा की कमी और विटामिन को सोखने में समस्या पैदा कर सकता है।");
        }
        
        if (data.visceralFat && data.visceralFat >= 10) {
            risks.push("- **ज़्यादा आंत का फैट (High Visceral Fat):** यह सबसे खतरनाक फैट माना जाता है क्योंकि यह आपके ज़रूरी अंगों के चारों ओर जमा होता है। इसका ज़्यादा होना दिल के दौरे, स्ट्रोक, और टाइप 2 डायबिटीज़ जैसी जानलेवा बीमारियों का एक प्रमुख कारण है।");
        }

        if ( data.skeletalMusclePercentage && ((data.gender === 'Male' && data.skeletalMusclePercentage < 33) || (data.gender === 'Female' && data.skeletalMusclePercentage < 24)) ) {
            risks.push("- **कम मांसपेशियां (Low Skeletal Muscle):** मांसपेशियों की कमी से आपका मेटाबॉलिज़्म धीमा हो जाता है, जिससे वजन बढ़ने लगता है। यह उम्र के साथ शरीर की ताकत और संतुलन को भी कम करता है, जिससे गिरने और चोट लगने का खतरा बढ़ जाता है।");
        }
        if ( data.skeletalMusclePercentage && ((data.gender === 'Male' && data.skeletalMusclePercentage > 40) || (data.gender === 'Female' && data.skeletalMusclePercentage > 30)) ) {
            risks.push("- **ज़्यादा मांसपेशियां (High Skeletal Muscle):** हालांकि यह आमतौर पर अच्छा होता है, लेकिन बहुत ज़्यादा मांसपेशियां शरीर पर अतिरिक्त तनाव डाल सकती हैं, खासकर अगर आप सही पोषण और आराम नहीं ले रहे हैं। इससे डिहाइड्रेशन और मांसपेशियों में खिंचाव का खतरा हो सकता है।");
        }
        
        if (data.bodyAge && data.bodyAge > data.age) {
            risks.push(`- **बॉडी ऐज (Body Age):** आपकी बॉडी ऐज आपकी असली उम्र से ज़्यादा होना एक चेतावनी है। इसका मतलब है कि आपकी जीवनशैली आपके शरीर को तेज़ी से बूढ़ा बना रही है, जिससे उम्र से जुड़ी बीमारियाँ जल्दी हो सकती हैं।`);
        }

        if (data.bloodSugar && data.bloodSugar >= 100) {
             risks.push("- **बढ़ा हुआ ब्लड शुगर (Elevated Blood Sugar):** आपका ब्लड शुगर लेवल नॉर्मल से ज़्यादा है, जो प्री-डायबिटीज़ या डायबिटीज़ का संकेत हो सकता है। इसे नज़रअंदाज़ करने पर यह दिल, किडनी, आँखों और नसों को नुकसान पहुँचा सकता है।");
        }
        if (data.bloodSugar && data.bloodSugar < 70) {
             risks.push("- **कम ब्लड शुगर (Low Blood Sugar):** ब्लड शुगर का बहुत कम होना भी खतरनाक है। इससे चक्कर आना, घबराहट और बेहोशी जैसी समस्याएँ हो सकती हैं।");
        }

        if (data.systolicBP && data.diastolicBP && (data.systolicBP >= 120 || data.diastolicBP >= 80)) {
            risks.push("- **हाई ब्लड प्रेशर (High Blood Pressure):** आपका ब्लड प्रेशर बढ़ा हुआ है, जो दिल के दौरे, स्ट्रोक, और किडनी की बीमारियों का एक बड़ा खतरा है। यह आपके दिल को ज़्यादा मेहनत करने पर मजबूर करता है, जिससे वह कमज़ोर हो सकता है।");
        }
         if (data.systolicBP && data.diastolicBP && (data.systolicBP < 90 || data.diastolicBP < 60)) {
            risks.push("- **लो ब्लड प्रेशर (Low Blood Pressure):** लो ब्लड प्रेशर से चक्कर आना, बेहोशी, और थकान हो सकती है। यह दिखाता है कि आपके अंगों तक पर्याप्त खून और ऑक्सीजन नहीं पहुँच रहा है।");
        }


        if (risks.length === 0) {
            return "आपकी रिपोर्ट के हिसाब से, सेहत से जुड़ा कोई बड़ा खतरा नहीं दिख रहा है। यह बहुत अच्छी बात है! एक हेल्दी लाइफ़स्टाइल बनाए रखें और समय-समय पर अपनी सेहत की जाँच कराते रहें ताकि भविष्य में कोई परेशानी न हो।";
        }

        return "आपकी रिपोर्ट के आधार पर, सेहत से जुड़े इन खतरों पर ध्यान देने की ज़रूरत है:\n\n" + risks.join("\n\n");
    }

    const reportDate = new Date().toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' });

    const getBmiRisk = () => {
        if (!data.bmi) return noDataMessage;
        if (data.bmi >= 25) return "आपका बीएमआई नॉर्मल से ज़्यादा है। इसका मतलब है कि आपके शरीर का वज़न आपकी लंबाई के हिसाब से ज़्यादा है। इससे भविष्य में टाइप 2 डायबिटीज़ (जिसमें शरीर शुगर को ठीक से कंट्रोल नहीं कर पाता), दिल की बीमारियाँ (जैसे हार्ट अटैक), और हाई ब्लड प्रेशर (उच्च रक्तचाप) जैसी गंभीर स्वास्थ्य समस्याओं का खतरा बढ़ जाता है।";
        if (data.bmi < 18.5) return "आपका बीएमआई नॉर्मल से कम है, जो यह दर्शाता है कि आपका वज़न आपकी लंबाई के हिसाब से कम है। यह कमज़ोर इम्युनिटी (बीमारियों से लड़ने की ताकत), हड्डियों के पतले होने (ऑस्टियोपोरोसिस), और शरीर में ज़रूरी पोषक तत्वों की कमी का संकेत हो सकता है, जिससे आप थका हुआ और कमज़ोर महसूस कर सकते हैं।";
        return "आपका बीएमआई स्वस्थ सीमा में है, जो एक बहुत अच्छा संकेत है। इसे बनाए रखें।";
    }

    const getBodyFatRisk = () => {
        if (!data.bodyFatPercentage) return noDataMessage;
        if ((data.gender === 'Male' && data.bodyFatPercentage >= 25) || (data.gender === 'Female' && data.bodyFatPercentage >= 33)) return "शरीर में फैट की अधिक मात्रा, खासकर अगर यह आपके पेट के आस-पास जमा हो, तो यह दिल की बीमारियों, स्ट्रोक और कुछ प्रकार के कैंसर का खतरा बढ़ा सकती है। यह आपके हॉर्मोन्स को भी असंतुलित कर सकता है।";
        if ((data.gender === 'Male' && data.bodyFatPercentage < 8) || (data.gender === 'Female' && data.bodyFatPercentage < 21)) return "बहुत कम बॉडी फैट भी सेहत के लिए ठीक नहीं है। शरीर को ऊर्जा, विटामिन सोखने और हॉर्मोन बनाने के लिए कुछ फैट की ज़रूरत होती है। इसकी कमी से हॉर्मोनल गड़बड़ी, हर समय थकान और शरीर का तापमान कंट्रोल न कर पाने जैसी समस्याएँ हो सकती हैं।";
        return "आपका बॉडी फैट स्वस्थ सीमा में है। यह दिखाता है कि आपके शरीर में ऊर्जा का संतुलन सही है।";
    }
    
    const getVisceralFatRisk = () => {
        if (!data.visceralFat) return noDataMessage;
        if (data.visceralFat >= 10) return "यह सबसे खतरनाक फैट माना जाता है क्योंकि यह आपके ज़रूरी अंगों (जैसे लिवर, दिल, किडनी) के चारों ओर जमा होता है और सूजन पैदा करता है। इसका ज़्यादा होना दिल के दौरे, स्ट्रोक, और टाइप 2 डायबिटीज़ जैसी जानलेवा बीमारियों का एक प्रमुख कारण है। इस पर तुरंत ध्यान देने की ज़रूरत है।";
        return "आपका आंत का फैट स्वस्थ स्तर पर है। यह आपके ज़रूरी अंगों को सुरक्षित रखने में मदद करता है।";
    }

    const getSkeletalMuscleRisk = () => {
        if (!data.skeletalMusclePercentage) return noDataMessage;
        if ((data.gender === 'Male' && data.skeletalMusclePercentage < 33) || (data.gender === 'Female' && data.skeletalMusclePercentage < 24)) return "मांसपेशियों की कमी से आपका मेटाबॉलिज़्म (कैलोरी जलाने की प्रक्रिया) धीमा हो जाता है, जिससे वजन आसानी से बढ़ने लगता है। यह उम्र के साथ शरीर की ताकत और संतुलन को भी कम करता है, जिससे गिरने और चोट लगने का खतरा बढ़ जाता है।";
        if ((data.gender === 'Male' && data.skeletalMusclePercentage > 40) || (data.gender === 'Female' && data.skeletalMusclePercentage > 30)) return "मांसपेशियों का उच्च स्तर आमतौर पर अच्छा होता है, लेकिन बहुत ज़्यादा होना भी शरीर पर अतिरिक्त तनाव डाल सकता है, खासकर अगर आप सही पोषण और आराम नहीं ले रहे हैं। इससे डिहाइड्रेशन और मांसपेशियों में खिंचाव का खतरा हो सकता है।";
        return "आपकी मांसपेशियों का स्तर स्वस्थ है। यह एक अच्छे मेटाबॉलिज़्म और शारीरिक ताकत का संकेत है।";
    }

    const getBodyAgeRisk = () => {
        if (!data.bodyAge) return noDataMessage;
        if (data.bodyAge > data.age) return `आपकी बॉडी ऐज (${data.bodyAge}) आपकी असली उम्र (${data.age}) से ज़्यादा है। यह एक चेतावनी है कि आपकी जीवनशैली (खान-पान, व्यायाम) आपके शरीर को तेज़ी से बूढ़ा बना रही है, जिससे उम्र से जुड़ी बीमारियाँ जल्दी हो सकती हैं।`;
        if (data.bodyAge < data.age) return `आपकी बॉडी ऐज (${data.bodyAge}) आपकी असली उम्र (${data.age}) से कम है। यह एक बहुत अच्छा संकेत है और दिखाता है कि आप अपनी उम्र के हिसाब से काफी फिट हैं और आपकी जीवनशैली स्वस्थ है।`;
        return "आपकी बॉडी ऐज आपकी असली उम्र के बराबर है, जो अच्छा है। इसका मतलब है कि आपकी सेहत आपकी उम्र के हिसाब से सही रास्ते पर है।";
    }
    
    const getSubcutaneousFatRisk = () => {
        if (!data.subcutaneousFat) return noDataMessage;
        const status = getSubcutaneousFatStatus(data.subcutaneousFat, data.gender);
        if (status === 'उच्च (High)') return "यह सीधे तौर पर किसी बड़ी बीमारी का कारण नहीं है, लेकिन यह बताता है कि शरीर में कुल फैट बढ़ रहा है। अगर विसरल फैट भी ज़्यादा है, तो यह चिंता का विषय हो सकता है।";
        if (status === 'कम (Low)') return "कम होना आमतौर पर चिंता की बात नहीं है, जब तक कि आपका कुल बॉडी फैट भी बहुत कम न हो।";
        return "आपका चमड़ी के नीचे का फैट सामान्य सीमा में है।";
    }

    const getBloodSugarRisk = () => {
        if (!data.bloodSugar) return noDataMessage;
        const status = getBloodSugarStatus(data.bloodSugar);
        if (status === 'प्री-डायबिटीज़ (Pre-diabetes)' || status === 'डायबिटीज़ (Diabetes)') return "आपका ब्लड शुगर लेवल नॉर्मल से ज़्यादा है, जो डायबिटीज़ का संकेत हो सकता है। इसे नज़रअंदाज़ करने पर यह दिल, किडनी, आँखों और नसों को स्थायी रूप से नुकसान पहुँचा सकता है। यह एक गंभीर स्थिति है जिस पर तत्काल ध्यान देने की आवश्यकता है।";
        if (status === 'कम (Low)') return "ब्लड शुगर का बहुत कम होना भी खतरनाक है। इससे चक्कर आना, घबराहट, पसीना आना और गंभीर मामलों में बेहोशी जैसी समस्याएँ हो सकती हैं।";
        return "आपका ब्लड शुगर लेवल सामान्य है, जो बहुत अच्छी बात है।";
    }
    
    const getBloodPressureRisk = () => {
        if (!data.systolicBP || !data.diastolicBP) return noDataMessage;
        const status = getBloodPressureStatus(data.systolicBP, data.diastolicBP);
        if (status.includes('High') || status.includes('Elevated') || status.includes('Hypertensive Crisis')) return "आपका ब्लड प्रेशर बढ़ा हुआ है, जो दिल के दौरे, स्ट्रोक, और किडनी की बीमारियों का एक बड़ा खतरा है। यह आपकी धमनियों को सख्त और संकरा बना सकता है, जिससे आपके दिल को ज़्यादा मेहनत करनी पड़ती है और वह कमज़ोर हो सकता है।";
        if (status.includes('Low')) return "लो ब्लड प्रेशर से लगातार चक्कर आना, धुंधला दिखना, थकान और बेहोशी हो सकती है। यह इस बात का संकेत हो सकता है कि आपके दिमाग और अन्य ज़रूरी अंगों तक पर्याप्त खून और ऑक्सीजन नहीं पहुँच रहा है।";
        return "आपका ब्लड प्रेशर सामान्य है। यह आपके दिल और संचार प्रणाली के स्वस्थ होने का एक अच्छा संकेत है।";
    }

    const report = `
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary text-xl">================================</strong>
<strong class="text-primary text-xl">**आपकी हेल्थ रिपोर्ट**</strong>
<strong class="text-primary text-xl">================================</strong>

<div style="text-align: right; margin-bottom: 1rem;"><strong class="text-base">**तारीख:** ${reportDate}</strong></div>

<strong class="text-base">नाम:</strong> ${data.name}
<strong class="text-base">उम्र:</strong> ${data.age} साल
<strong class="text-base">लिंग:</strong> ${data.gender}
<strong class="text-base">लंबाई:</strong> ${data.height || 'N/A'} सेमी
<strong class="text-base">वजन:</strong> ${data.weight || 'N/A'} किग्रा

<strong class="text-primary text-lg">--------------------------------</strong>
<strong class="text-primary text-lg">**आपकी सेहत के मुख्य संकेत**</strong>
<strong class="text-primary text-lg">--------------------------------</strong>
</pre>
</div>
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary text-lg" style="border-bottom: 2px double;">**1. बॉडी मास इंडेक्स (BMI):**</strong>
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">इसका मतलब है:</strong> BMI आपकी लंबाई के हिसाब से आपके वजन का एक माप है। यह बताता है कि आपका वजन स्वस्थ है, कम है या ज़्यादा है। यह पूरी सेहत का अकेला पैमाना नहीं है, लेकिन एक ज़रूरी संकेत ज़रूर है।
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Ideal Range:</strong> <strong class="text-primary">18.5 - 24.9</strong>
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">आपका मान:</strong> ${data.bmi ? `${data.bmi.toFixed(1)} (${bmiStatus})` : 'N/A'}
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Analysis:</strong> ${getBmiRisk()}
</pre>
</div>
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary text-lg" style="border-bottom: 2px double;">**2. बॉडी फैट (Body Fat %):**</strong>
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">इसका मतलब है:</strong> यह आपके शरीर के कुल वजन में फैट (चर्बी) का प्रतिशत बताता है। शरीर को ऊर्जा देने और ज़रूरी काम करने के लिए फैट ज़रूरी है, लेकिन इसकी सही मात्रा होना बहुत महत्वपूर्ण है।
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Ideal Range (Male):</strong> <strong class="text-primary">8% - 20%</strong>
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Ideal Range (Female):</strong> <strong class="text-primary">21% - 33%</strong>
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">आपका मान:</strong> ${data.bodyFatPercentage ? `${data.bodyFatPercentage}% (${bodyFatStatus})` : 'N/A'}
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Analysis:</strong> ${getBodyFatRisk()}
</pre>
</div>
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary text-lg" style="border-bottom: 2px double;">**3. चमड़ी के नीचे का फैट (Subcutaneous Fat):**</strong>
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">इसका मतलब है:</strong> यह वो फैट है जो आपकी त्वचा के ठीक नीचे जमा होता है, जिसे आप महसूस कर सकते हैं। यह शरीर के तापमान को कंट्रोल करने और अंगों को चोट से बचाने में मदद करता है।
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Ideal Range (Male):</strong> <strong class="text-primary">8.6% - 16.7%</strong>
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Ideal Range (Female):</strong> <strong class="text-primary">18.5% - 28.7%</strong>
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">आपका मान:</strong> ${data.subcutaneousFat ? `${data.subcutaneousFat}% (${subcutaneousFatStatus})` : 'N/A'}
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Analysis:</strong> ${getSubcutaneousFatRisk()}
</pre>
</div>
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary text-lg" style="border-bottom: 2px double;">**4. आंत का फैट (Visceral Fat):**</strong>
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">इसका मतलब है:</strong> यह वो फैट है जो आपके पेट के अंदरूनी अंगों (जैसे लिवर, किडनी, आंत) के आस-पास जमा होता है। यह दिखाई नहीं देता, लेकिन सेहत के लिए सबसे ज़्यादा खतरनाक हो सकता है।
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Ideal Range:</strong> <strong class="text-primary">1 - 9 (Healthy)</strong>
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">आपका मान:</strong> ${data.visceralFat ? `लेवल ${data.visceralFat} (${visceralFatStatus})` : 'N/A'}
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Analysis:</strong> ${getVisceralFatRisk()}
</pre>
</div>
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary text-lg" style="border-bottom: 2px double;">**5. मांसपेशियां (Skeletal Muscle):**</strong>
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">इसका मतलब है:</strong> ये वो मांसपेशियां हैं जो आपकी हड्डियों से जुड़ी होती हैं और आपके शरीर को चलने-फिरने, उठने-बैठने और काम करने में मदद करती हैं। ये जितनी ज़्यादा होती हैं, आपका मेटाबॉलिज़्म उतना ही तेज़ होता है।
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Ideal Range (Male):</strong> <strong class="text-primary">33% - 40%</strong>
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Ideal Range (Female):</strong> <strong class="text-primary">24% - 30%</strong>
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">आपका मान:</strong> ${data.skeletalMusclePercentage ? `${data.skeletalMusclePercentage}% (${skeletalMuscleStatus})` : 'N/A'}
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Analysis:</strong> ${getSkeletalMuscleRisk()}
</pre>
</div>
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary text-lg" style="border-bottom: 2px double;">**6. बॉडी ऐज (Body Age):**</strong>
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">इसका मतलब है:</strong> बॉडी ऐज आपके शरीर के मेटाबॉलिज़्म (BMR) के आधार पर आपकी सेहत और फिटनेस का अंदाज़ा लगाती है। यह बताती है कि आपका शरीर आपकी असली उम्र के मुकाबले कितना युवा या बूढ़ा महसूस करता है।
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Ideal:</strong> आपकी असली उम्र (${data.age}) के बराबर या उससे कम।
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">आपका मान:</strong> ${data.bodyAge ? `${data.bodyAge} साल` : 'N/A'}
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Analysis:</strong> ${getBodyAgeRisk()}
</pre>
</div>
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary text-lg" style="border-bottom: 2px double;">**7. बेसल मेटाबोलिक रेट (BMR):**</strong>
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">इसका मतलब है:</strong> BMR वो न्यूनतम कैलोरी है जिसकी आपके शरीर को आराम की स्थिति में (बिना कोई काम किए) ज़िंदा रहने और ज़रूरी काम करने (जैसे सांस लेना, दिल का धड़कना, सोचना) के लिए ज़रूरत होती है।
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">आपका मान:</strong> ${data.bmr ? `${data.bmr} कैलोरी/दिन` : 'N/A'}
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Analysis:</strong> ${data.bmr ? 'आपका BMR यह बताता है कि आपका मेटाबॉलिज़्म कितना तेज़ है। कम BMR का मतलब है कि आपका शरीर कम कैलोरी जलाता है, जिससे वजन बढ़ सकता है। ज़्यादा BMR का मतलब है कि आपको ज़्यादा कैलोरी की ज़रूरत है।' : noDataMessage}
</pre>
</div>
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary text-lg" style="border-bottom: 2px double;">**8. ब्लड प्रेशर (Blood Pressure):**</strong>
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">इसका मतलब है:</strong> ब्लड प्रेशर आपकी खून की नलियों (धमनियों) की दीवारों पर खून द्वारा लगाए गए दबाव का माप है। इसमें दो नंबर होते हैं: सिस्टोलिक (जब दिल धड़कता है) और डायस्टोलिक (जब दिल आराम करता है)। यह दिल की सेहत का एक बहुत ज़रूरी संकेत है।
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Ideal Range:</strong> <strong class="text-primary">Less than 120/80 mmHg</strong>
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">आपका मान:</strong> ${data.systolicBP && data.diastolicBP ? `${data.systolicBP}/${data.diastolicBP} mmHg (${bloodPressureStatus})` : 'N/A'}
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Analysis:</strong> ${getBloodPressureRisk()}
</pre>
</div>
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary text-lg" style="border-bottom: 2px double;">**9. ब्लड शुगर (Fasting Blood Sugar):**</strong>
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">इसका मतलब है:</strong> यह आपके खून में ग्लूकोज़ (एक तरह की चीनी) की मात्रा को मापता है, जब आपने कुछ घंटों से कुछ खाया न हो। यह डायबिटीज़ के खतरे का पता लगाने के लिए एक महत्वपूर्ण टेस्ट है।
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Ideal Range:</strong> <strong class="text-primary">70 - 99 mg/dL</strong>
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">आपका मान:</strong> ${data.bloodSugar ? `${data.bloodSugar} mg/dL (${bloodSugarStatus})` : 'N/A'}
   - <strong class="text-primary text-base" style="border-bottom: 2px double;">Analysis:</strong> ${getBloodSugarRisk()}
</pre>
</div>
<div class="report-section mb-4 p-4 bg-muted/30 rounded-lg">
<pre class="whitespace-pre-wrap font-body text-base bg-transparent p-0 border-0">
<strong class="text-primary text-lg" style="border-bottom: 2px double;">Overall Health Risk</strong>

${getOverallHealthRisks()}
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
  
  const payload: HealthReportInput = {
      name: validatedData.data.name,
      age: validatedData.data.age,
      gender: validatedData.data.gender,
      height: validatedData.data.height || 0,
      weight: validatedData.data.weight || 0,
      bodyFatPercentage: validatedData.data.bodyFatPercentage || 0,
      subcutaneousFat: validatedData.data.subcutaneousFat || 0,
      bmi: validatedData.data.bmi || 0,
      bmr: validatedData.data.bmr || 0,
      visceralFat: validatedData.data.visceralFat || 0,
      bodyAge: validatedData.data.bodyAge || 0,
      skeletalMusclePercentage: validatedData.data.skeletalMusclePercentage || 0,
      bloodSugar: validatedData.data.bloodSugar || 0,
      systolicBP: validatedData.data.systolicBP || 0,
      diastolicBP: validatedData.data.diastolicBP || 0,
  };


  try {
    const apiKeySet = await isApiKeySet();
    let result: HealthReportOutput;
    if (apiKeySet.isSet) {
       result = await generateHealthReport(payload);
    } else {
        console.warn("GOOGLE_API_KEY is not set. Falling back to static report generation. Please set the GOOGLE_API_KEY environment variable for AI-powered reports.");
        result = generateStaticReport(payload);
    }
    return { data: result, error: null };
  } catch (e: any) {
    console.error(e);
    return { data: null, error: e.message || 'An unexpected error occurred.' };
  }
}

    