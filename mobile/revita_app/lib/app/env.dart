class Env {
  Env._();

  static const _configuredApiBaseUrl = String.fromEnvironment('API_BASE_URL');
  static final apiBaseUrl = _configuredApiBaseUrl.trim().isNotEmpty
      ? _configuredApiBaseUrl.trim()
      : 'http://localhost:3000/api/v1';
  static const useDemoFallback = bool.fromEnvironment(
    'USE_DEMO_FALLBACK',
    defaultValue: false,
  );
}
