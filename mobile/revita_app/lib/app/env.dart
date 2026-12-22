class Env {
  Env._();

  static const _configuredApiBaseUrl = String.fromEnvironment('API_BASE_URL');
  static final apiBaseUrl = _configuredApiBaseUrl.trim().isNotEmpty
      ? _configuredApiBaseUrl.trim()
      : 'http://10.0.2.2:3000/api/v1';
  static final useMockAuth = _configuredApiBaseUrl.trim().isEmpty;
}
