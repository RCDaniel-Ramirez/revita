import 'package:revita_app/features/reports/domain/entities/reports_page.dart';
import 'package:revita_app/features/reports/domain/entities/report_status.dart';
import 'package:revita_app/features/reports/domain/repositories/reports_repository.dart';

class GetMaterialReportsUseCase {
  const GetMaterialReportsUseCase(this._repository);

  final ReportsRepository _repository;

  Future<ReportsPage> call({
    ReportStatus? estado,
    int page = 1,
    int limit = 20,
  }) => _repository.getReports(estado: estado, page: page, limit: limit);
}
