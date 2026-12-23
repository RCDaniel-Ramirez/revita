import 'package:dio/dio.dart';

class Failure implements Exception {
  const Failure(this.message, {this.code});

  final String message;
  final int? code;

  factory Failure.fromDioException(
    DioException exception, {
    required String fallbackMessage,
  }) {
    final data = exception.response?.data;
    final serverMessage = data is Map ? data['error'] : null;
    return Failure(
      serverMessage is String && serverMessage.trim().isNotEmpty
          ? serverMessage
          : fallbackMessage,
      code: exception.response?.statusCode,
    );
  }

  @override
  String toString() => message;
}
