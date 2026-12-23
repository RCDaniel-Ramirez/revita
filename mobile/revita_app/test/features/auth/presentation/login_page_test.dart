import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:revita_app/app/router.dart';
import 'package:revita_app/features/auth/domain/entities/user_session.dart';
import 'package:revita_app/features/auth/domain/repositories/auth_repository.dart';
import 'package:revita_app/features/auth/domain/usecases/login_usecase.dart';
import 'package:revita_app/features/auth/presentation/cubit/login_cubit.dart';
import 'package:revita_app/features/auth/presentation/pages/login_page.dart';

void main() {
  group('LoginPage', () {
    testWidgets('renders the ReVita brand and slogan', (tester) async {
      await tester.pumpWidget(_buildPage(_FakeAuthRepository()));

      expect(find.text('ReVita'), findsOneWidget);
      expect(find.text('Tu barrio recicla, tu barrio gana.'), findsOneWidget);
      expect(find.byKey(const Key('revitaLeafLogo')), findsOneWidget);
    });

    testWidgets('validates empty required fields', (tester) async {
      await tester.pumpWidget(_buildPage(_FakeAuthRepository()));
      await tester.enterText(find.byKey(const Key('loginEmailField')), '');
      await tester.enterText(find.byKey(const Key('loginPasswordField')), '');
      await tester.ensureVisible(find.byKey(const Key('loginSubmitButton')));
      await tester.tap(find.byKey(const Key('loginSubmitButton')));
      await tester.pumpAndSettle();

      expect(find.text('El correo es obligatorio.'), findsOneWidget);
      expect(find.text('La contraseña es obligatoria.'), findsOneWidget);
    });

    testWidgets('submits valid credentials successfully', (tester) async {
      final repository = _FakeAuthRepository();
      await tester.pumpWidget(_buildPage(repository));

      await tester.enterText(
        find.byKey(const Key('loginEmailField')),
        'ana@example.com',
      );
      await tester.enterText(
        find.byKey(const Key('loginPasswordField')),
        'Password123',
      );
      await tester.ensureVisible(find.byKey(const Key('loginSubmitButton')));
      await tester.tap(find.byKey(const Key('loginSubmitButton')));
      await tester.pump();
      await tester.pumpAndSettle();

      expect(repository.receivedEmail, 'ana@example.com');
      expect(repository.receivedPassword, 'Password123');
      expect(find.text('Mis reportes de prueba'), findsOneWidget);
    });
  });
}

Widget _buildPage(AuthRepository repository) {
  return BlocProvider(
    create: (_) => LoginCubit(LoginUseCase(repository)),
    child: MaterialApp(
      home: const LoginPage(useDemoFallback: true),
      routes: {
        AppRoutes.reports: (_) =>
            const Scaffold(body: Text('Mis reportes de prueba')),
      },
    ),
  );
}

class _FakeAuthRepository implements AuthRepository {
  String? receivedEmail;
  String? receivedPassword;

  @override
  Future<UserSession> login({
    required String email,
    required String password,
  }) async {
    receivedEmail = email;
    receivedPassword = password;
    return const UserSession(
      userId: 'user-1',
      name: 'Ana',
      email: 'ana@example.com',
      role: 'CIUDADANO',
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    );
  }

  @override
  Future<void> logout() async {}
}
