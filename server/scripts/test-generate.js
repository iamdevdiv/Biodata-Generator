import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(scriptDir, '../../.env') })

const { generateBiodata } = await import('../services/biodata.generator.js')

// Find a template
const templateDir = path.join(scriptDir, '../uploads/templates')
const files = fs.existsSync(templateDir) ? fs.readdirSync(templateDir) : []
const templateFile = files.find(f => f.endsWith('.png') || f.endsWith('.jpg'))

if (!templateFile) {
  console.log('No template file found in uploads/templates, test skipped')
  process.exit(0)
}

const mockOrder = {
  orderId: 'TEST-101',
  templateId: {
    filePath: path.join(templateDir, templateFile),
    fieldLayout: {
      godName: { top: 3.5, left: 10, width: 80, fontSize: 0.85, color: '#C8A951', align: 'center', bold: true },
      godIcon: { top: 7.5, left: 45, width: 10, height: 6.5 },
      photo:   { top: 7.5, left: 68, width: 24, height: 18 },
      name:    { top: 15.5, left: 10, width: 80, fontSize: 1.25, color: '#C8A951', align: 'center', bold: true },
      fields:  { top: 22, left: 7, width: 86, lineH: 2.8, labelColor: '#C8A951', valueColor: '#F1EFE7', fontSize: 0.72 },
    }
  },
  formDataSnapshot: {
    godName: '॥ Shree Ganeshay Namah ॥',
    godIcon: '/god-icons/god-icon-3-1.png',
    name: 'Priya Sharma',
    dobDay: '15',
    dobMonth: '08',
    dobYear: '1998',
    timeOfBirth: '10:30 AM',
    placeOfBirth: 'Mumbai, Maharashtra',
    religion: 'Hindu',
    caste: 'Brahmin',
    gotra: 'Kashyapa',
    nakshatra: 'Rohini',
    rashi: 'Taurus (Vrishabha)',
    maritalStatus: 'Never Married',
    complexion: 'Fair',
    height: '5 ft. 4 in. (163 cm)',
    bloodGroup: 'B+',
    higherEducation: 'B.Tech in Computer Science',
    occupation: 'Software Engineer at TCS',
    salary: '₹8 LPA',
    fatherName: 'Ramesh Sharma',
    fatherOccupation: 'Business',
    motherName: 'Sunita Sharma',
    motherOccupation: 'Homemaker',
    brothers: '1 (Married)',
    sisters: 'None',
    mobile: '+91 98765 43210',
    email: 'priya.sharma@email.com',
    address: 'Andheri West, Mumbai - 400053'
  }
}

try {
  console.log('Testing generateBiodata...')
  const result = await generateBiodata(mockOrder)
  console.log('✅ Generated successfully!')
  console.log('JPG Path:', result.jpgPath)
  console.log('PDF Path:', result.pdfPath)
} catch (err) {
  console.error('❌ Generation error:', err)
}
