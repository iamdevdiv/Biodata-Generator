/**
 * Validation utilities for form fields and payment checkout.
 */

/**
 * Validates email address format.
 * @param {string} email
 * @returns {boolean}
 */
export function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false
  const trimmed = email.trim()
  // Standard RFC 5322 compatible regex for practical email validation
  return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(trimmed)
}

/**
 * Normalizes a phone number by removing spaces, dashes, brackets, and spaces around +91.
 * e.g., "+91 98765 43210" -> "+919876543210"
 * e.g., " 9876543210 " -> "9876543210"
 * @param {string} phone
 * @returns {string}
 */
export function normalizeMobile(phone) {
  if (!phone || typeof phone !== 'string') return ''
  return phone.replace(/[\s\-()]/g, '')
}

/**
 * Validates mobile / phone number format.
 * Must be either exactly 10 digits OR +91 followed by 10 digits.
 * @param {string} phone
 * @returns {boolean}
 */
export function isValidMobile(phone) {
  if (!phone || typeof phone !== 'string') return false
  const clean = normalizeMobile(phone)
  return /^(\+91)?[0-9]{10}$/.test(clean)
}
