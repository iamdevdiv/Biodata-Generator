
// ─── Deity / God Names ─────────────────────────────────────
export const GOD_NAMES = [
  '॥ Shree Ganeshay Namah ॥',
  '॥ Om Namah Shivay ॥',
  '॥ Shree Ram Jay Ram ॥',
  '॥ Jai Mata Di ॥',
  '॥ Om Sai Ram ॥',
  '॥ Radhe Radhe ॥',
  '॥ Shree Krishna Sharanam ॥',
  '॥ Jai Hanuman ॥',
  '॥ Bismillah ir-Rahman ir-Rahim ॥',
  '॥ Waheguru Ji Ka Khalsa Waheguru Ji Ki Fateh ॥',
  '॥ Namo Buddhay ॥',
  '॥ Jai Jinendra ॥',
  '॥ Jesus Is Lord ॥',
]

// ─── Rashi (Zodiac) ───────────────────────────────────────
export const RASHI_OPTIONS = [
  'Aries (Mesha)',
  'Taurus (Vrishabha)',
  'Gemini (Mithuna)',
  'Cancer (Karka)',
  'Leo (Simha)',
  'Virgo (Kanya)',
  'Libra (Tula)',
  'Scorpio (Vrishchika)',
  'Sagittarius (Dhanu)',
  'Capricorn (Makara)',
  'Aquarius (Kumbha)',
  'Pisces (Meena)',
]

// ─── Nakshatra ────────────────────────────────────────────
export const NAKSHATRA_OPTIONS = [
  'Anuradha', 'Ashvini / Aswini', 'Ardra', 'Ashlesha',
  'Uttara Phalguni', 'Uttara Bhadrapada', 'Uttara Ashadha',
  'Krittika / Krithika', 'Chitra', 'Jyeshtha', 'Dhanishtha',
  'Punarvasu', 'Pushya', 'Purva Phalguni', 'Purva Bhadrapada',
  'Purva Ashadha', 'Bharani', 'Magha', 'Mula', 'Mrigashira',
  'Revati', 'Rohini', 'Vishakha', 'Shatataraka', 'Shravana', 'Swati', 'Hasta',
]

// ─── Gotra ────────────────────────────────────────────────
export const GOTRA_OPTIONS = [
  'Kashyapa', 'Bharadwaj', 'Vashista', 'Vishvamitra', 'Gautam',
  'Angirasa', 'Atri', 'Kratu', 'Jamadagni', 'Pulastya',
  'Pulaha', 'Agastya', 'Kaundinya', 'Kaushika', 'Garg',
  'Durvas', 'Parashara', 'Bhargava', 'Bhrigu', 'Sandilya', 'Audala',
]

// ─── Height ───────────────────────────────────────────────
export const HEIGHT_OPTIONS = [
  '3 ft. 9 in. (114 cm)', '3 ft. 10 in. (117 cm)', '3 ft. 11 in. (119 cm)',
  '4 ft. (122 cm)', '4 ft. 1 in. (124 cm)', '4 ft. 2 in. (127 cm)',
  '4 ft. 3 in. (130 cm)', '4 ft. 4 in. (132 cm)', '4 ft. 5 in. (135 cm)',
  '4 ft. 6 in. (137 cm)', '4 ft. 7 in. (140 cm)', '4 ft. 8 in. (142 cm)',
  '4 ft. 9 in. (145 cm)', '4 ft. 10 in. (147 cm)', '4 ft. 11 in. (150 cm)',
  '5 ft. (152 cm)', '5 ft. 1 in. (155 cm)', '5 ft. 2 in. (157 cm)',
  '5 ft. 3 in. (160 cm)', '5 ft. 4 in. (163 cm)', '5 ft. 5 in. (165 cm)',
  '5 ft. 6 in. (168 cm)', '5 ft. 7 in. (170 cm)', '5 ft. 8 in. (173 cm)',
  '5 ft. 9 in. (175 cm)', '5 ft. 10 in. (178 cm)', '5 ft. 11 in. (180 cm)',
  '6 ft. (183 cm)', '6 ft. 1 in. (185 cm)', '6 ft. 2 in. (188 cm)',
  '6 ft. 3 in. (191 cm)', '6 ft. 4 in. (193 cm)', '6 ft. 5 in. (196 cm)',
  '6 ft. 6 in. (198 cm)', '6 ft. 7 in. (201 cm)', '6 ft. 8 in. (203 cm)',
  '6 ft. 9 in. (206 cm)', '6 ft. 10 in. (208 cm)', '6 ft. 11 in. (211 cm)',
  '7 ft. (213 cm)',
]

// ─── Complexion ───────────────────────────────────────────
export const COMPLEXION_OPTIONS = [
  'Very Fair', 'Fair', 'Light Neutral', 'Wheatish', 'Dark Brown',
]

// ─── Marital Status ───────────────────────────────────────
export const MARITAL_STATUS_OPTIONS = [
  'Never Married', 'Divorced', 'Widowed', 'Awaiting Divorce', 'Second Marriage',
]

// ─── Blood Group ──────────────────────────────────────────
export const BLOOD_GROUP_OPTIONS = [
  'O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-',
]

// ─── Day / Month Options ──────────────────────────────────
export const DAY_OPTIONS = Array.from({ length: 31 }, (_, i) =>
  String(i + 1).padStart(2, '0')
)

export const MONTH_OPTIONS = [
  { value: '01', label: 'January' }, { value: '02', label: 'February' },
  { value: '03', label: 'March' },   { value: '04', label: 'April' },
  { value: '05', label: 'May' },     { value: '06', label: 'June' },
  { value: '07', label: 'July' },    { value: '08', label: 'August' },
  { value: '09', label: 'September' },{ value: '10', label: 'October' },
  { value: '11', label: 'November' }, { value: '12', label: 'December' },
]

export const YEAR_OPTIONS = (() => {
  const years = []
  for (let y = 2010; y >= 1960; y--) years.push(String(y))
  return years
})()

// ─── Initial Form State ────────────────────────────────────
export const INITIAL_FORM_STATE = {
  // Spiritual
  godName: '॥ Shree Ganeshay Namah ॥',
  godIcon: '/god-icons/god-icon-3-1.png',   // default Ganesh icon (from download script)

  // Personal
  name: '',
  dobDay: '',
  dobMonth: '',
  dobYear: '',
  timeOfBirth: '',
  placeOfBirth: '',
  religion: '',
  caste: '',
  motherTongue: '',
  gotra: '',
  nakshatra: '',
  weight: '',
  rashi: '',
  maritalStatus: 'Never Married',
  complexion: '',
  height: '',
  bloodGroup: '',
  higherEducation: '',
  occupation: '',
  salary: '',
  photo: null,

  // Family
  fatherName: '',
  fatherOccupation: '',
  motherName: '',
  motherOccupation: '',
  brothers: '',
  sisters: '',
  uncle: '',
  relatives: '',

  // Contact
  mobile: '',
  whatsapp: '',
  email: '',
  address: '',

  // Template
  selectedTemplateId: null,
}

// ─── Form Steps Configuration ─────────────────────────────
export const FORM_STEPS = [
  { id: 1, label: 'Spiritual', icon: '🕉️' },
  { id: 2, label: 'Personal', icon: '👤' },
  { id: 3, label: 'Family', icon: '👨‍👩‍👧‍👦' },
  { id: 4, label: 'Contact', icon: '📞' },
  { id: 5, label: 'Template', icon: '🎨' },
]
