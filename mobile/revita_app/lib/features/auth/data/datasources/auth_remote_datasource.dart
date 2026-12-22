import 'package:dio/dio.dart';
import 'package:revita_app/core/error/failure.dart';
import 'package:revita_app/core/network/api_client.dart';
import 'package:revita_app/features/auth/data/models/user_session_model.dart';

class AuthRemoteDataSource {
  const AuthRemoteDataSource({required this.apiClient, required this.useMock});

  final ApiClient apiClient;
  final bool useMock;

  Future<UserSessionModel> login({
    required String email,
    required String password,
  }) async {
    if (useMock) {
      if (email.trim().toLowerCase() != 'demo@revita.co' ||
          password != 'Revita123*') {
        throw const Failure(
          'Credenciales incorrectas. Usa las credenciales de demostración.',
        );
      }
      return _mockSession(email);
    }

    try {
      final response = await apiClient.dio.post<Map<String, dynamic>>(
        'auth/login',
        data: {'correo': email.trim(), 'password': password},
      );
      final data = response.data;
      if (data == null) {
        throw const Failure('El servidor devolvió una respuesta vacía.');
      }
      return UserSessionModel.fromJson(data);
    } on DioException catch (error) {
      final responseData = error.response?.data;
      final message = responseData is Map<String, dynamic>
          ? responseData['error']
          : null;
      throw Failure(
        message is String && message.isNotEmpty ? message : 'No fue posible iniciar sesión. Verifica tus datos e inténtalo de nuevo.',
        code: error.response?.statusCode,
      );
    } on FormatException catch (error) {
      throw Failure(error.message);
    }
  }

  UserSessionModel _mockSession(String email) {
    final normalizedEmail = email.trim().toLowerCase();
    final localPart = normalizedEmail.split('@').first;
    final name = localPart
        .split(RegExp(r'[._-]'))
        .where((part) => part.isNotEmpty)
        .map((part) => '${part[0].toUpperCase()}${part.substring(1)}')
        .join(' ');
    return UserSessionModel(
      userId: 'development-user',
      name: name.isEmpty ? 'Usuario ReVita' : name,
      email: normalizedEmail,
      role: 'CIUDADANO',
      accessToken: 'development-access-token',
      refreshToken: 'development-refresh-token',
    );
  }
}
