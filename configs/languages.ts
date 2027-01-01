/** Home languages JioSaavn publishes, with the name its speakers use. */
export const LANGUAGES = [
  { value: 'hindi', label: 'Hindi', native: 'हिन्दी' },
  { value: 'english', label: 'English', native: 'English' },
  { value: 'punjabi', label: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
  { value: 'tamil', label: 'Tamil', native: 'தமிழ்' },
  { value: 'telugu', label: 'Telugu', native: 'తెలుగు' },
  { value: 'bengali', label: 'Bengali', native: 'বাংলা' },
  { value: 'marathi', label: 'Marathi', native: 'मराठी' },
  { value: 'gujarati', label: 'Gujarati', native: 'ગુજરાતી' },
  { value: 'kannada', label: 'Kannada', native: 'ಕನ್ನಡ' },
  { value: 'malayalam', label: 'Malayalam', native: 'മലയാളം' },
  { value: 'bhojpuri', label: 'Bhojpuri', native: 'भोजपुरी' },
  { value: 'urdu', label: 'Urdu', native: 'اردو' },
  { value: 'haryanvi', label: 'Haryanvi', native: 'हरियाणवी' },
  { value: 'rajasthani', label: 'Rajasthani', native: 'राजस्थानी' },
  { value: 'odia', label: 'Odia', native: 'ଓଡ଼ିଆ' },
  { value: 'assamese', label: 'Assamese', native: 'অসমীয়া' },
] as const;

export type Language = (typeof LANGUAGES)[number]['value'];

export const languageLabel = (value: Language) => LANGUAGES.find((language) => language.value === value)?.label ?? value;
