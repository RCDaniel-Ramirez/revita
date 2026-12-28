import 'package:flutter/widgets.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:revita_app/app/app.dart';
import 'package:revita_app/app/env.dart';
import 'package:revita_app/app/router.dart';
import 'package:revita_app/core/network/api_client.dart';
import 'package:revita_app/core/storage/secure_storage.dart';
import 'package:revita_app/features/auth/data/datasources/auth_remote_datasource.dart';
import 'package:revita_app/features/auth/data/repositories/auth_repository_impl.dart';
import 'package:revita_app/features/auth/domain/usecases/login_usecase.dart';
import 'package:revita_app/features/auth/presentation/cubit/login_cubit.dart';
import 'package:revita_app/features/reports/data/datasources/reports_remote_datasource.dart';
import 'package:revita_app/features/reports/data/repositories/reports_repository_impl.dart';

void main() {
  final storage = PlatformSecureStorage();
  final navigatorKey = GlobalKey<NavigatorState>();
  final apiClient = ApiClient(
    baseUrl: Env.apiBaseUrl,
    secureStorage: storage,
    onSessionExpired: () async {
      final context = navigatorKey.currentContext;
      if (context != null) context.read<LoginCubit>().logout();
      navigatorKey.currentState?.pushNamedAndRemoveUntil(
        AppRoutes.login,
        (_) => false,
      );
    },
  );
  final authDataSource = AuthRemoteDataSource(
    apiClient: apiClient,
    useDemoFallback: Env.useDemoFallback,
  );
  final authRepository = AuthRepositoryImpl(
    remoteDataSource: authDataSource,
    secureStorage: storage,
  );
  final reportsRepository = ReportsRepositoryImpl(
    ReportsRemoteDataSource(apiClient),
  );

  runApp(
    BlocProvider(
      create: (_) => LoginCubit(LoginUseCase(authRepository)),
      child: ReVitaApp(
        navigatorKey: navigatorKey,
        useDemoFallback: Env.useDemoFallback,
        authRepository: authRepository,
        reportsRepository: reportsRepository,
        onLogout: authRepository.logout,
      ),
    ),
  );
}
