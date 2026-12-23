import 'package:revita_app/features/reports/domain/entities/material_option.dart';
import 'package:revita_app/features/reports/domain/repositories/reports_repository.dart';

class GetMaterialsUseCase {
  const GetMaterialsUseCase(this._repository);

  final ReportsRepository _repository;

  Future<List<MaterialOption>> call() => _repository.getMaterials();
}
