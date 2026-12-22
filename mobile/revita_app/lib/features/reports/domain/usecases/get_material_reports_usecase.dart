import 'package:revita_app/features/reports/domain/entities/material_report.dart';
import 'package:revita_app/features/reports/domain/repositories/reports_repository.dart';

class GetMaterialReportsUseCase {
  const GetMaterialReportsUseCase(this._repository);

  final ReportsRepository _repository;

  Future<List<MaterialReport>> call() => _repository.getReports();
}
