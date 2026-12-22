import 'dart:math';

import 'package:dio/dio.dart';

class ApiClient {
  ApiClient({required String baseUrl, Dio? dio})
    : dio =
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
    this.dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) {
          options.headers['X-Request-Id'] ??= _newRequestId();
          handler.next(options);
        },
      ),
    );
  }

  final Dio dio;

  static String _withTrailingSlash(String baseUrl) =>
      baseUrl.endsWith('/') ? baseUrl : '$baseUrl/';

  static String _newRequestId() {
    final random = Random.secure();
    final suffix = List.generate(
      16,
      (_) => random.nextInt(16).toRadixString(16),
    ).join();
    return '${DateTime.now().microsecondsSinceEpoch}-$suffix';
  }
}
