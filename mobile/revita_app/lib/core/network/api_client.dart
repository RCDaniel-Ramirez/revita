import 'dart:math';

import 'package:dio/dio.dart';
import 'package:revita_app/core/storage/secure_storage.dart';

class ApiClient {
  ApiClient({
    required String baseUrl,
    required SecureStorage secureStorage,
    required Future<void> Function() onSessionExpired,
    Dio? dio,
  }) : dio =
           dio ??
           Dio(
             BaseOptions(
               baseUrl: _withTrailingSlash(baseUrl),
               connectTimeout: const Duration(seconds: 10),
               receiveTimeout: const Duration(seconds: 10),
               sendTimeout: const Duration(seconds: 10),
               headers: const {'Accept': 'application/json'},
             ),
           ) {
    _secureStorage = secureStorage;
    _onSessionExpired = onSessionExpired;
    this.dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          options.headers['X-Request-Id'] ??= _newRequestId();
          try {
            if (!_isLoginRequest(options.path)) {
              final accessToken = await _secureStorage.read(
                key: 'access_token',
              );
              if (accessToken != null && accessToken.isNotEmpty) {
                options.headers['Authorization'] = 'Bearer $accessToken';
              }
            }
            handler.next(options);
          } on Exception catch (error) {
            handler.reject(DioException(requestOptions: options, error: error));
          }
        },
        onError: _handleError,
      ),
    );
  }

  static const skipAuthRefresh = 'skipAuthRefresh';
  static const retryDataFactory = 'retryDataFactory';
  static const _retriedAfterRefresh = 'retriedAfterRefresh';

  final Dio dio;
  late final SecureStorage _secureStorage;
  late final Future<void> Function() _onSessionExpired;
  Future<String?>? _refreshInProgress;
  Future<void>? _expirationInProgress;

  static String _withTrailingSlash(String baseUrl) =>
      baseUrl.endsWith('/') ? baseUrl : '$baseUrl/';

  static bool _isLoginRequest(String path) =>
      _pathEndsWith(path, const ['/auth/login', '/auth/register']);

  static bool _isAuthSessionRequest(String path) => _pathEndsWith(path, const [
    '/auth/login',
    '/auth/register',
    '/auth/refresh',
    '/auth/logout',
  ]);

  static bool _pathEndsWith(String path, List<String> suffixes) {
    final cleanPath =
        '/${path.split('?').first.replaceFirst(RegExp(r'^/+'), '')}';
    return suffixes.any(cleanPath.endsWith);
  }

  Future<void> _handleError(
    DioException error,
    ErrorInterceptorHandler handler,
  ) async {
    final request = error.requestOptions;
    if (error.response?.statusCode != 401 ||
        request.extra[skipAuthRefresh] == true ||
        request.extra[_retriedAfterRefresh] == true ||
        _isAuthSessionRequest(request.path)) {
      handler.next(error);
      return;
    }

    try {
      final accessToken = await _refreshAccessToken();
      if (accessToken == null) {
        await _expireAndReject(error, handler);
        return;
      }

      request
        ..headers['Authorization'] = 'Bearer $accessToken'
        ..extra[_retriedAfterRefresh] = true;
      final requestDataFactory = request.extra[retryDataFactory];
      if (requestDataFactory is FormData Function()) {
        request.data = requestDataFactory();
      }
      try {
        handler.resolve(await dio.fetch<dynamic>(request));
      } on DioException catch (retryError) {
        if (retryError.response?.statusCode == 401) {
          await _expireAndReject(retryError, handler);
          return;
        }
        handler.next(retryError);
      }
    } on DioException catch (refreshError) {
      await _expireAndReject(refreshError, handler);
    } on Exception catch (refreshError) {
      await _expireAndReject(
        DioException(requestOptions: request, error: refreshError),
        handler,
      );
    }
  }

  Future<void> _expireAndReject(
    DioException error,
    ErrorInterceptorHandler handler,
  ) async {
    try {
      await _expireSession();
    } on Exception catch (expirationError) {
      handler.reject(
        DioException(
          requestOptions: error.requestOptions,
          error: expirationError,
        ),
      );
      return;
    }
    handler.next(error);
  }

  Future<String?> _refreshAccessToken() async {
    final activeRefresh = _refreshInProgress;
    if (activeRefresh != null) return activeRefresh;

    final refresh = _performRefresh();
    _refreshInProgress = refresh;
    try {
      return await refresh;
    } finally {
      if (identical(_refreshInProgress, refresh)) {
        _refreshInProgress = null;
      }
    }
  }

  Future<String?> _performRefresh() async {
    final refreshToken = await _secureStorage.read(key: 'refresh_token');
    if (refreshToken == null || refreshToken.isEmpty) return null;

    final response = await dio.post<dynamic>(
      'auth/refresh',
      data: {'refreshToken': refreshToken},
      options: Options(extra: const {skipAuthRefresh: true}),
    );
    final data = response.data;
    if (data is! Map ||
        data['accessToken'] is! String ||
        data['refreshToken'] is! String) {
      throw const FormatException(
        'La respuesta de renovación de sesión no es válida.',
      );
    }

    final accessToken = data['accessToken'] as String;
    final newRefreshToken = data['refreshToken'] as String;
    if (accessToken.isEmpty || newRefreshToken.isEmpty) {
      throw const FormatException(
        'La respuesta de renovación de sesión no es válida.',
      );
    }

    await _secureStorage.write(key: 'access_token', value: accessToken);
    await _secureStorage.write(key: 'refresh_token', value: newRefreshToken);
    return accessToken;
  }

  Future<void> _expireSession() {
    final activeExpiration = _expirationInProgress;
    if (activeExpiration != null) return activeExpiration;

    final expiration = _clearExpiredSession();
    _expirationInProgress = expiration;
    return expiration.whenComplete(() {
      if (identical(_expirationInProgress, expiration)) {
        _expirationInProgress = null;
      }
    });
  }

  Future<void> _clearExpiredSession() async {
    try {
      await _secureStorage.clearSession();
    } finally {
      await _onSessionExpired();
    }
  }

  static String _newRequestId() {
    final random = Random.secure();
    final suffix = List.generate(
      16,
      (_) => random.nextInt(16).toRadixString(16),
    ).join();
    return '${DateTime.now().microsecondsSinceEpoch}-$suffix';
  }
}
