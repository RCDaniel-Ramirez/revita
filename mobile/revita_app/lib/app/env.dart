class Env {
  Env._();

  static const _configuredApiBaseUrl = String.fromEnvironment('API_BASE_URL');
  static String get apiBaseUrl {
    final value = _configuredApiBaseUrl.trim();
    if (value.isEmpty) {
      throw StateError(
        'API_BASE_URL no está configurada. '
        'Pásala con --dart-define=API_BASE_URL=<URL_BASE_DE_API>.',
      );
    }
    return value;
  }

  static const useDemoFallback = bool.fromEnvironment(
    'USE_DEMO_FALLBACK',
    defaultValue: false,
  );
}
