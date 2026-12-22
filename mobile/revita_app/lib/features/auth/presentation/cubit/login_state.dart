import 'package:revita_app/features/auth/domain/entities/user_session.dart';

enum LoginStatus { initial, loading, success, failure }

class LoginState {
  const LoginState._({required this.status, this.session, this.errorMessage});

  const LoginState.initial() : this._(status: LoginStatus.initial);
  const LoginState.loading() : this._(status: LoginStatus.loading);
  const LoginState.success(UserSession session)
    : this._(status: LoginStatus.success, session: session);
  const LoginState.failure(String message)
    : this._(status: LoginStatus.failure, errorMessage: message);

  final LoginStatus status;
  final UserSession? session;
  final String? errorMessage;
}
