import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:revita_app/app/app.dart';
import 'package:revita_app/features/auth/domain/entities/neighborhood_option.dart';
import 'package:revita_app/features/auth/domain/entities/user_session.dart';
import 'package:revita_app/features/auth/domain/repositories/auth_repository.dart';
import 'package:revita_app/features/auth/domain/usecases/login_usecase.dart';
import 'package:revita_app/features/auth/presentation/cubit/login_cubit.dart';
import 'package:revita_app/features/reports/domain/entities/create_material_report.dart';
import 'package:revita_app/features/reports/domain/entities/material_option.dart';
import 'package:revita_app/features/reports/domain/entities/points_summary.dart';
import 'package:revita_app/features/reports/domain/entities/report_status.dart';
import 'package:revita_app/features/reports/domain/entities/reports_page.dart';
import 'package:revita_app/features/reports/domain/repositories/reports_repository.dart';

void main() {
  testWidgets('ReVita app opens on the login screen', (tester) async {
    await tester.pumpWidget(
      BlocProvider(
        create: (_) => LoginCubit(LoginUseCase(_FakeAuthRepository())),
        child: ReVitaApp(
          navigatorKey: GlobalKey<NavigatorState>(),
          useDemoFallback: false,
          authRepository: _FakeAuthRepository(),
          reportsRepository: _FakeReportsRepository(),
          onLogout: () async {},
        ),
      ),
    );

    expect(find.text('ReVita'), findsOneWidget);
    expect(find.text('Tu barrio recicla, tu barrio gana.'), findsOneWidget);
  });
}

class _FakeAuthRepository implements AuthRepository {
  @override
  Future<UserSession> login({
    required String email,
    required String password,
  }) async => const UserSession(
    userId: 'test-user',
    name: 'Test',
    email: 'test@example.com',
    role: 'CIUDADANO',
    accessToken: 'test-access-token',
    refreshToken: 'test-refresh-token',
  );

  @override
  Future<void> logout() async {}

  @override
  Future<List<NeighborhoodOption>> getNeighborhoods() async => const [];

  @override
  Future<void> register({
    required String name,
    required String email,
    required String phone,
    required String password,
    required bool acceptsData,
    required int neighborhoodId,
  }) async {}

  @override
  Future<void> requestPasswordReset({required String email}) async {}

  @override
  Future<void> resetPassword({
    required String token,
    required String password,
  }) async {}
}

class _FakeReportsRepository implements ReportsRepository {
  @override
  Future<ReportsPage> getReports({
    ReportStatus? estado,
    int page = 1,
    int limit = 20,
  }) async => ReportsPage(items: const [], total: 0, page: page, limit: limit);

  @override
  Future<List<MaterialOption>> getMaterials() async => const [];

  @override
  Future<void> createReport(CreateMaterialReport report) async {}

  @override
  Future<void> cancelReport(String id) async {}

  @override
  Future<PointsSummary> getPoints() async => const PointsSummary(balance: 0);
}
