import 'package:revita_app/features/reports/domain/entities/create_material_report.dart';
import 'package:revita_app/features/reports/domain/entities/material_option.dart';
import 'package:revita_app/features/reports/domain/entities/points_summary.dart';
import 'package:revita_app/features/reports/domain/entities/report_status.dart';
import 'package:revita_app/features/reports/domain/entities/reports_page.dart';

abstract interface class ReportsRepository {
  Future<ReportsPage> getReports({
    ReportStatus? estado,
    int page = 1,
    int limit = 20,
  });
  Future<List<MaterialOption>> getMaterials();
  Future<void> createReport(CreateMaterialReport report);
  Future<void> cancelReport(String id);
  Future<PointsSummary> getPoints();
}
