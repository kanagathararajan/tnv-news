/**
 * Frontend environment configuration.
 * Only non-sensitive public configuration belongs in VITE_* variables.
 * Never store secrets, database credentials, API keys, or private tokens here.
 */
export interface AppEnvConfig {
  /** Base URL for the future backend API (empty string when running locally without a backend). */
  apiBaseUrl: string;
}

/**
 * Normalizes an optional backend API base URL.
 * Returns an empty string when unset, blank, or non-string, and trims trailing slashes.
 */
export function normalizeApiBaseUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/\/+$/, '');
}

function readOptionalEnv(key: string): string {
  try {
    const meta = import.meta as { env?: Record<string, unknown> };
    return normalizeApiBaseUrl(meta?.env?.[key]);
  } catch {
    return '';
  }
}

export const APP_ENV: AppEnvConfig = {
  apiBaseUrl: readOptionalEnv('VITE_API_BASE_URL'),
};

/** True when a backend API base URL has been configured via environment variable. */
export const isBackendConfigured = (config: AppEnvConfig = APP_ENV): boolean =>
  config.apiBaseUrl.length > 0;
