type ErrorBag = Record<string, string[] | string | unknown>;

const firstString = (value: unknown): string | undefined => {
  if (typeof value === 'string' && value.trim()) {
    return value.trim();
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const message = firstString(item);
      if (message) {
        return message;
      }
    }
  }

  return undefined;
};

const firstErrorBagMessage = (errors: unknown): string | undefined => {
  if (!errors) {
    return undefined;
  }

  const directMessage = firstString(errors);
  if (directMessage) {
    return directMessage;
  }

  if (typeof errors === 'object') {
    for (const value of Object.values(errors as ErrorBag)) {
      const message = firstString(value);
      if (message) {
        return message;
      }
    }
  }

  return undefined;
};

export const extractErrorMessage = (
  error: unknown,
  fallback = 'Something went wrong',
): string => {
  if (!error) {
    return fallback;
  }

  const directMessage = firstString(error);
  if (directMessage) {
    return directMessage;
  }

  if (typeof error === 'object') {
    const err = error as {
      message?: unknown;
      errors?: unknown;
      data?: {message?: unknown; errors?: unknown};
      response?: {data?: {message?: unknown; errors?: unknown}};
    };

    return (
      firstErrorBagMessage(err.response?.data?.errors) ||
      firstString(err.response?.data?.message) ||
      firstErrorBagMessage(err.data?.errors) ||
      firstString(err.data?.message) ||
      firstErrorBagMessage(err.errors) ||
      firstString(err.message) ||
      fallback
    );
  }

  return fallback;
};
