import english from './lang/english';
import hindi from './lang/hindi';
import urdu from './lang/urdu';
import bengali from './lang/bengali';
import tamil from './lang/tamil';
import telugu from './lang/telugu';
import marathi from './lang/marathi';
import gujarati from './lang/gujarati';
import kannada from './lang/kannada';
import malayalam from './lang/malayalam';
import punjabi from './lang/punjabi';
import turkish from './lang/turkish';
import dutch from './lang/dutch';
import polish from './lang/polish';
import swedish from './lang/swedish';
import danish from './lang/danish';
import finnish from './lang/finnish';
import norwegian from './lang/norwegian';
import greek from './lang/greek';
import czech from './lang/czech';
import romanian from './lang/romanian';
import hungarian from './lang/hungarian';
import thai from './lang/thai';
import vietnamese from './lang/vietnamese';
import indonesian from './lang/indonesian';
import malay from './lang/malay';
import hebrew from './lang/hebrew';
import spanish from './lang/spanish';
import french from './lang/french';
import german from './lang/german';
import portuguese from './lang/portuguese';
import italian from './lang/italian';
import russian from './lang/russian';
import chineseSimplified from './lang/chineseSimplified';
import chineseTraditional from './lang/chineseTraditional';
import japanese from './lang/japanese';
import korean from './lang/korean';
import arabic from './lang/arabic';

export type Language =
  | 'english'
  | 'hindi'
  | 'urdu'
  | 'bengali'
  | 'tamil'
  | 'telugu'
  | 'marathi'
  | 'gujarati'
  | 'kannada'
  | 'malayalam'
  | 'punjabi'
  | 'turkish'
  | 'dutch'
  | 'polish'
  | 'swedish'
  | 'danish'
  | 'finnish'
  | 'norwegian'
  | 'greek'
  | 'czech'
  | 'romanian'
  | 'hungarian'
  | 'thai'
  | 'vietnamese'
  | 'indonesian'
  | 'malay'
  | 'hebrew'
  | 'spanish'
  | 'french'
  | 'german'
  | 'portuguese'
  | 'italian'
  | 'russian'
  | 'chineseSimplified'
  | 'chineseTraditional'
  | 'japanese'
  | 'korean'
  | 'arabic';

export type TranslationKey = keyof typeof english;

type LanguageTranslations = {
  [K in keyof typeof english]?: string;
};

const t: Record<Language, LanguageTranslations> = {
  english,
  hindi,
  urdu,
  bengali,
  tamil,
  telugu,
  marathi,
  gujarati,
  kannada,
  malayalam,
  punjabi,
  turkish,
  dutch,
  polish,
  swedish,
  danish,
  finnish,
  norwegian,
  greek,
  czech,
  romanian,
  hungarian,
  thai,
  vietnamese,
  indonesian,
  malay,
  hebrew,
  spanish,
  french,
  german,
  portuguese,
  italian,
  russian,
  chineseSimplified,
  chineseTraditional,
  japanese,
  korean,
  arabic,
};

export const languageOptions: Array<{
  value: Language;
  labelKey: TranslationKey;
  descKey: TranslationKey;
}> = [
  { value: 'english', labelKey: 'englishLabel', descKey: 'englishDesc' },
  { value: 'hindi', labelKey: 'hindiLabel', descKey: 'hindiDesc' },
  { value: 'urdu', labelKey: 'urduLabel', descKey: 'urduDesc' },
  { value: 'bengali', labelKey: 'bengaliLabel', descKey: 'bengaliDesc' },
  { value: 'tamil', labelKey: 'tamilLabel', descKey: 'tamilDesc' },
  { value: 'telugu', labelKey: 'teluguLabel', descKey: 'teluguDesc' },
  { value: 'marathi', labelKey: 'marathiLabel', descKey: 'marathiDesc' },
  { value: 'gujarati', labelKey: 'gujaratiLabel', descKey: 'gujaratiDesc' },
  { value: 'kannada', labelKey: 'kannadaLabel', descKey: 'kannadaDesc' },
  { value: 'malayalam', labelKey: 'malayalamLabel', descKey: 'malayalamDesc' },
  { value: 'punjabi', labelKey: 'punjabiLabel', descKey: 'punjabiDesc' },
  { value: 'turkish', labelKey: 'turkishLabel', descKey: 'turkishDesc' },
  { value: 'dutch', labelKey: 'dutchLabel', descKey: 'dutchDesc' },
  { value: 'polish', labelKey: 'polishLabel', descKey: 'polishDesc' },
  { value: 'swedish', labelKey: 'swedishLabel', descKey: 'swedishDesc' },
  { value: 'danish', labelKey: 'danishLabel', descKey: 'danishDesc' },
  { value: 'finnish', labelKey: 'finnishLabel', descKey: 'finnishDesc' },
  { value: 'norwegian', labelKey: 'norwegianLabel', descKey: 'norwegianDesc' },
  { value: 'greek', labelKey: 'greekLabel', descKey: 'greekDesc' },
  { value: 'czech', labelKey: 'czechLabel', descKey: 'czechDesc' },
  { value: 'romanian', labelKey: 'romanianLabel', descKey: 'romanianDesc' },
  { value: 'hungarian', labelKey: 'hungarianLabel', descKey: 'hungarianDesc' },
  { value: 'thai', labelKey: 'thaiLabel', descKey: 'thaiDesc' },
  { value: 'vietnamese', labelKey: 'vietnameseLabel', descKey: 'vietnameseDesc' },
  { value: 'indonesian', labelKey: 'indonesianLabel', descKey: 'indonesianDesc' },
  { value: 'malay', labelKey: 'malayLabel', descKey: 'malayDesc' },
  { value: 'hebrew', labelKey: 'hebrewLabel', descKey: 'hebrewDesc' },
  { value: 'spanish', labelKey: 'spanishLabel', descKey: 'spanishDesc' },
  { value: 'french', labelKey: 'frenchLabel', descKey: 'frenchDesc' },
  { value: 'german', labelKey: 'germanLabel', descKey: 'germanDesc' },
  { value: 'portuguese', labelKey: 'portugueseLabel', descKey: 'portugueseDesc' },
  { value: 'italian', labelKey: 'italianLabel', descKey: 'italianDesc' },
  { value: 'russian', labelKey: 'russianLabel', descKey: 'russianDesc' },
  { value: 'chineseSimplified', labelKey: 'chineseSimplifiedLabel', descKey: 'chineseSimplifiedDesc' },
  { value: 'chineseTraditional', labelKey: 'chineseTraditionalLabel', descKey: 'chineseTraditionalDesc' },
  { value: 'japanese', labelKey: 'japaneseLabel', descKey: 'japaneseDesc' },
  { value: 'korean', labelKey: 'koreanLabel', descKey: 'koreanDesc' },
  { value: 'arabic', labelKey: 'arabicLabel', descKey: 'arabicDesc' },
];

export const translate = (language: Language, key: TranslationKey): string => {
  const translation = t[language]?.[key];
  if (translation !== undefined && translation !== null && typeof translation === 'string') {
    return translation;
  }
  const fallback = t.english[key];
  if (fallback !== undefined && fallback !== null && typeof fallback === 'string') {
    return fallback;
  }
  return String(key);
};

export default t;
