import 'package:revita_app/features/reports/domain/entities/points_summary.dart';
import 'package:revita_app/features/reports/domain/repositories/reports_repository.dart';

class GetPointsUseCase {
  const GetPointsUseCase(this._repository);

  final ReportsRepository _repository;

  Future<PointsSummary> call() => _repository.getPoints();
}
