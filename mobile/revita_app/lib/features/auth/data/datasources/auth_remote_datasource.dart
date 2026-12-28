import 'package:dio/dio.dart';
import 'package:revita_app/core/error/failure.dart';
import 'package:revita_app/core/network/api_client.dart';
import 'package:revita_app/features/auth/domain/entities/neighborhood_option.dart';
import 'package:revita_app/features/auth/data/models/user_session_model.dart';

class AuthRemoteDataSource {
  const AuthRemoteDataSource({
    required this.apiClient,
    required this.useDemoFallback,
  });

  final ApiClient apiClient;
  final bool useDemoFallback;

  Future<List<NeighborhoodOption>> getNeighborhoods() async {
    try {
      final response = await apiClient.dio.get<Map<String, dynamic>>(
        'catalogo/barrios',
      );
      final items = response.data?['items'];
      if (items is! List) {
        throw const FormatException(
          'El servidor devolvió un catálogo de barrios inválido.',
        );
      }
      return items
          .map((item) {
            if (item is! Map ||
                item['id'] is! int ||
                item['nombre'] is! String) {
              throw const FormatException(
                'El servidor devolvió un barrio inválido.',
              );
            }
            return NeighborhoodOption(
              id: item['id'] as int,
              name: item['nombre'] as String,
            );
          })
          .toList(growable: false);
    } on DioException catch (error) {
      throw Failure.fromDioException(
        error,
        fallbackMessage: 'No fue posible cargar los barrios.',
      );
    } on FormatException catch (error) {
      throw Failure(error.message);
    }
  }

  Future<void> register({
    required String name,
    required String email,
    required String phone,
    required String password,
    required bool acceptsData,
    required int neighborhoodId,
  }) async {
    try {
      await apiClient.dio.post<void>(
        'auth/register',
        data: {
          'nombre': name.trim(),
          'correo': email.trim(),
          'telefono': phone.trim(),
          'password': password,
          'aceptaDatos': acceptsData,
          'barrioId': neighborhoodId,
        },
      );
    } on DioException catch (error) {
      throw Failure.fromDioException(
        error,
        fallbackMessage: 'No fue posible crear la cuenta.',
      );
    }
  }

  Future<void> requestPasswordReset({required String email}) async =>
      throw const Failure(
        'La recuperación todavía no está disponible: el servidor no expone un endpoint para solicitar el código.',
      );

  Future<void> resetPassword({
    required String token,
    required String password,
  }) async => throw const Failure(
    'El restablecimiento todavía no está disponible: el servidor no expone un endpoint para validar el código y guardar la contraseña nueva.',
  );

  Future<UserSessionModel> login({
    required String email,
    required String password,
  }) async {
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
      if (useDemoFallback &&
          error.response == null &&
          email.trim().toLowerCase() == 'demo@revita.co' &&
          password == 'Revita123*') {
        return _mockSession(email);
      }
      throw Failure.fromDioException(
        error,
        fallbackMessage: 'No fue posible iniciar sesión. Verifica tus datos e inténtalo de nuevo.',
      );
    } on FormatException catch (error) {
      throw Failure(error.message);
    }
  }

  Future<void> logout({required String refreshToken}) async {
    try {
      await apiClient.dio.post<void>(
        'auth/logout',
        data: {'refreshToken': refreshToken},
        options: Options(extra: const {ApiClient.skipAuthRefresh: true}),
      );
    } on DioException catch (error) {
      throw Failure.fromDioException(
        error,
        fallbackMessage: 'No fue posible cerrar la sesión en el servidor.',
      );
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
