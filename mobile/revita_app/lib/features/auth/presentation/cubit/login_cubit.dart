import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:revita_app/core/error/failure.dart';
import 'package:revita_app/features/auth/domain/usecases/login_usecase.dart';
import 'package:revita_app/features/auth/presentation/cubit/login_state.dart';

class LoginCubit extends Cubit<LoginState> {
  LoginCubit(this._loginUseCase) : super(const LoginState.initial());

  final LoginUseCase _loginUseCase;

  void logout() {
    emit(const LoginState.initial());
  }

  Future<void> login({required String email, required String password}) async {
    emit(const LoginState.loading());
    try {
      final session = await _loginUseCase(email: email, password: password);
      emit(LoginState.success(session));
    } on Failure catch (failure) {
      emit(LoginState.failure(failure.message));
    }
  }
}
