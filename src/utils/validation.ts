export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password: string): boolean => {
  // At least 8 characters
  return password.length >= 8;
};

export const validateFullName = (name: string): boolean => {
  // At least 2 characters
  return name.trim().length >= 2;
};

export const VALIDATION_MESSAGES = {
  email: {
    required: 'Email is required',
    invalid: 'Please enter a valid email address',
  },
  password: {
    required: 'Password is required',
    minLength: 'Password must be at least 8 characters',
  },
  fullName: {
    required: 'Full name is required',
    minLength: 'Full name must be at least 2 characters',
  },
  terms: {
    required: 'You must agree to the terms and conditions',
  },
};
