import 'package:revita_app/features/reports/domain/repositories/reports_repository.dart';

class CancelMaterialReportUseCase {
  const CancelMaterialReportUseCase(this._repository);

  final ReportsRepository _repository;

  Future<void> call(String id) => _repository.cancelReport(id);
}
