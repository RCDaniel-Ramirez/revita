import 'package:revita_app/features/reports/data/datasources/reports_memory_datasource.dart';
import 'package:revita_app/features/reports/domain/entities/material_report.dart';
import 'package:revita_app/features/reports/domain/repositories/reports_repository.dart';

class ReportsRepositoryImpl implements ReportsRepository {
  const ReportsRepositoryImpl(this._dataSource);

  final ReportsMemoryDataSource _dataSource;

  @override
  Future<List<MaterialReport>> getReports() => _dataSource.getReports();

  @override
  Future<void> addReport(MaterialReport report) =>
      _dataSource.addReport(report);
}
