import 'package:revita_app/features/reports/domain/entities/material_report.dart';

abstract interface class ReportsRepository {
  Future<List<MaterialReport>> getReports();
  Future<void> addReport(MaterialReport report);
}
