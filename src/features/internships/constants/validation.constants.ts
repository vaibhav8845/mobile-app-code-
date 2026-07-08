export const INTERN_VALIDATION = {
  EMAIL: {
    PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    MESSAGE: 'Please enter a valid email address',
    REQUIRED: 'Email is required',
  },
  PASSWORD: {
    MIN_LENGTH: 8,
    PATTERN: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
    MESSAGE: 'Password must be at least 8 characters with uppercase, lowercase, number and special character',
    REQUIRED: 'Password is required',
  },
  PHONE: {
    PATTERN: /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/,
    MESSAGE: 'Please enter a valid phone number',
    REQUIRED: 'Phone number is required',
  },
  URL: {
    PATTERN: /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/,
    MESSAGE: 'Please enter a valid URL',
  },
  NAME: {
    MIN_LENGTH: 2,
    MAX_LENGTH: 50,
    PATTERN: /^[a-zA-Z\s'-]+$/,
    MESSAGE: "Name must contain only letters, spaces, hyphens, and apostrophes",
    REQUIRED: 'Name is required',
  },
  CGPA: { MIN: 0, MAX: 10, MESSAGE: 'CGPA must be between 0 and 10' },
  EXPERIENCE: { MIN: 0, MAX: 70, MESSAGE: 'Experience must be between 0 and 70 years' },
  REQUIRED: 'This field is required',
  MIN_LENGTH: (length: number) => `Minimum ${length} characters required`,
  MAX_LENGTH: (length: number) => `Maximum ${length} characters allowed`,
  INVALID: 'Invalid value',
  MISMATCH: 'Values do not match',
};

export default INTERN_VALIDATION;
