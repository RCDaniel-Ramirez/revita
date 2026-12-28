import 'package:material_ui/material_ui.dart';
import 'package:revita_app/app/app_colors.dart';
import 'package:revita_app/app/router.dart';
import 'package:revita_app/features/auth/domain/repositories/auth_repository.dart';
import 'package:revita_app/features/reports/domain/repositories/reports_repository.dart';

class ReVitaApp extends StatelessWidget {
  const ReVitaApp({
    required this.navigatorKey,
    required this.useDemoFallback,
    required this.authRepository,
    required this.reportsRepository,
    required this.onLogout,
    super.key,
  });

  final GlobalKey<NavigatorState> navigatorKey;
  final bool useDemoFallback;
  final AuthRepository authRepository;
  final ReportsRepository reportsRepository;
  final Future<void> Function() onLogout;

  @override
  Widget build(BuildContext context) {
    final colorScheme = ColorScheme.fromSeed(
      seedColor: ReVitaColors.lime,
      brightness: Brightness.light,
      primary: const Color(0xFF76D600),
      surface: Colors.white,
    );

    return MaterialApp(
      navigatorKey: navigatorKey,
      title: 'ReVita',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: colorScheme,
        scaffoldBackgroundColor: ReVitaColors.canvas,
        textTheme: ThemeData.light().textTheme.apply(
          bodyColor: ReVitaColors.ink,
          displayColor: ReVitaColors.ink,
        ),
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: const Color(0xFFFAFBF9),
          contentPadding: const EdgeInsets.symmetric(
            horizontal: 16,
            vertical: 16,
          ),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: const BorderSide(color: Color(0xFFE0E5DF)),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: const BorderSide(color: Color(0xFFE0E5DF)),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: const BorderSide(color: Color(0xFF76D600), width: 1.5),
          ),
          errorBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: const BorderSide(color: Color(0xFFB3261E)),
          ),
          focusedErrorBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: const BorderSide(color: Color(0xFFB3261E), width: 1.5),
          ),
        ),
        elevatedButtonTheme: ElevatedButtonThemeData(
          style: ElevatedButton.styleFrom(
            backgroundColor: ReVitaColors.lime,
            foregroundColor: ReVitaColors.ink,
            elevation: 0,
            minimumSize: const Size.fromHeight(54),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
            ),
            textStyle: const TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
      ),
      initialRoute: AppRoutes.login,
      routes: buildAppRoutes(
        useDemoFallback: useDemoFallback,
        authRepository: authRepository,
        reportsRepository: reportsRepository,
        onLogout: onLogout,
      ),
    );
  }
}
