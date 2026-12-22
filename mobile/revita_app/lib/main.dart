import 'package:flutter/widgets.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:revita_app/app/app.dart';
import 'package:revita_app/app/env.dart';
import 'package:revita_app/core/network/api_client.dart';
import 'package:revita_app/core/storage/secure_storage.dart';
import 'package:revita_app/features/auth/data/datasources/auth_remote_datasource.dart';
import 'package:revita_app/features/auth/data/repositories/auth_repository_impl.dart';
import 'package:revita_app/features/auth/domain/usecases/login_usecase.dart';
import 'package:revita_app/features/auth/presentation/cubit/login_cubit.dart';
import 'package:revita_app/features/reports/data/datasources/reports_memory_datasource.dart';
import 'package:revita_app/features/reports/data/repositories/reports_repository_impl.dart';

void main() {
  final storage = InMemorySecureStorage();
  final apiClient = ApiClient(baseUrl: Env.apiBaseUrl);
  final authDataSource = AuthRemoteDataSource(
    apiClient: apiClient,
    useMock: Env.useMockAuth,
  );
  final authRepository = AuthRepositoryImpl(
    remoteDataSource: authDataSource,
    secureStorage: storage,
  );
  final reportsRepository = ReportsRepositoryImpl(ReportsMemoryDataSource());

  Future<void> clearSession() async {
    await storage.delete(key: 'access_token');
    await storage.delete(key: 'refresh_token');
  }

  runApp(
    BlocProvider(
      create: (_) => LoginCubit(LoginUseCase(authRepository)),
      child: ReVitaApp(
        isMockMode: Env.useMockAuth,
        reportsRepository: reportsRepository,
        onLogout: clearSession,
      ),
    ),
  );
}
