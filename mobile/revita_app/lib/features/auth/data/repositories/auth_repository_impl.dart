import 'dart:convert';

import 'package:revita_app/core/error/failure.dart';
import 'package:revita_app/core/storage/secure_storage.dart';
import 'package:revita_app/features/auth/data/datasources/auth_remote_datasource.dart';
import 'package:revita_app/features/auth/domain/entities/neighborhood_option.dart';
import 'package:revita_app/features/auth/domain/entities/user_session.dart';
import 'package:revita_app/features/auth/domain/repositories/auth_repository.dart';

class AuthRepositoryImpl implements AuthRepository {
  const AuthRepositoryImpl({
    required this.remoteDataSource,
    required this.secureStorage,
  });

  final AuthRemoteDataSource remoteDataSource;
  final SecureStorage secureStorage;

  @override
  Future<List<NeighborhoodOption>> getNeighborhoods() =>
      remoteDataSource.getNeighborhoods();

  @override
  Future<void> register({
    required String name,
    required String email,
    required String phone,
    required String password,
    required bool acceptsData,
    required int neighborhoodId,
  }) => remoteDataSource.register(
    name: name,
    email: email,
    phone: phone,
    password: password,
    acceptsData: acceptsData,
    neighborhoodId: neighborhoodId,
  );

  @override
  Future<void> requestPasswordReset({required String email}) =>
      remoteDataSource.requestPasswordReset(email: email);

  @override
  Future<void> resetPassword({
    required String token,
    required String password,
  }) => remoteDataSource.resetPassword(token: token, password: password);

  @override
  Future<UserSession> login({
    required String email,
    required String password,
  }) async {
    final session = await remoteDataSource.login(
      email: email,
      password: password,
    );
    try {
      await secureStorage.write(
        key: 'access_token',
        value: session.accessToken,
      );
      await secureStorage.write(
        key: 'refresh_token',
        value: session.refreshToken,
      );
      await secureStorage.write(
        key: 'user_data',
        value: jsonEncode(session.userData),
      );
    } on Exception {
      try {
        await secureStorage.clearSession();
      } on Exception catch (error) {
        throw Failure(
          'No fue posible guardar la sesión y limpiar los datos locales: $error',
        );
      }
      throw const Failure('No fue posible guardar la sesión de forma segura.');
    }
    return session;
  }

  @override
  Future<void> logout() async {
    Failure? logoutFailure;
    try {
      final refreshToken = await secureStorage.read(key: 'refresh_token');
      if (refreshToken != null &&
          refreshToken.isNotEmpty &&
          refreshToken != 'development-refresh-token') {
        await remoteDataSource.logout(refreshToken: refreshToken);
      }
    } on Failure catch (failure) {
      logoutFailure = failure;
    } on Exception {
      logoutFailure = const Failure(
        'No fue posible cerrar la sesión en el servidor.',
      );
    }

    try {
      await secureStorage.clearSession();
    } on Exception {
      throw const Failure(
        'No fue posible limpiar de forma segura la sesión local.',
      );
    }
    if (logoutFailure != null) throw logoutFailure;
  }
}
