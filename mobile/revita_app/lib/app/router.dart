import 'package:flutter/widgets.dart';
import 'package:revita_app/features/auth/presentation/pages/login_page.dart';
import 'package:revita_app/features/reports/domain/repositories/reports_repository.dart';
import 'package:revita_app/features/reports/domain/usecases/cancel_material_report_usecase.dart';
import 'package:revita_app/features/reports/domain/usecases/create_material_report_usecase.dart';
import 'package:revita_app/features/reports/domain/usecases/get_material_reports_usecase.dart';
import 'package:revita_app/features/reports/domain/usecases/get_materials_usecase.dart';
import 'package:revita_app/features/reports/domain/usecases/get_points_usecase.dart';
import 'package:revita_app/features/reports/presentation/pages/new_report_page.dart';
import 'package:revita_app/features/reports/presentation/pages/reports_list_page.dart';

class AppRoutes {
  AppRoutes._();

  static const login = '/login';
  static const reports = '/reports';
  static const newReport = '/reports/new';
}

Map<String, WidgetBuilder> buildAppRoutes({
  required bool useDemoFallback,
  required ReportsRepository reportsRepository,
  required Future<void> Function() onLogout,
}) => {
  AppRoutes.login: (_) => LoginPage(useDemoFallback: useDemoFallback),
  AppRoutes.reports: (_) => ReportsListPage(
    getReports: GetMaterialReportsUseCase(reportsRepository),
    cancelReport: CancelMaterialReportUseCase(reportsRepository),
    getPoints: GetPointsUseCase(reportsRepository),
    onLogout: onLogout,
  ),
  AppRoutes.newReport: (_) => NewReportPage(
    createReport: CreateMaterialReportUseCase(reportsRepository),
    getMaterials: GetMaterialsUseCase(reportsRepository),
    getPoints: GetPointsUseCase(reportsRepository),
  ),
};
