import 'package:revita_app/features/auth/domain/entities/user_session.dart';

abstract interface class AuthRepository {
  Future<UserSession> login({required String email, required String password});
  Future<void> logout();
}
