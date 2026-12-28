import 'package:revita_app/features/auth/domain/entities/neighborhood_option.dart';
import 'package:revita_app/features/auth/domain/entities/user_session.dart';

abstract interface class AuthRepository {
  Future<UserSession> login({required String email, required String password});
  Future<void> logout();
  Future<List<NeighborhoodOption>> getNeighborhoods();
  Future<void> register({
    required String name,
    required String email,
    required String phone,
    required String password,
    required bool acceptsData,
    required int neighborhoodId,
  });
  Future<void> requestPasswordReset({required String email});
  Future<void> resetPassword({required String token, required String password});
}
