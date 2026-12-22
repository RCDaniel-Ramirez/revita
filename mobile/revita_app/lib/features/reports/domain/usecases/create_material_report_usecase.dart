import 'package:revita_app/features/reports/domain/entities/material_report.dart';
import 'package:revita_app/features/reports/domain/repositories/reports_repository.dart';

class CreateMaterialReportUseCase {
  const CreateMaterialReportUseCase(this._repository);

  final ReportsRepository _repository;

  Future<void> call(MaterialReport report) => _repository.addReport(report);
}
