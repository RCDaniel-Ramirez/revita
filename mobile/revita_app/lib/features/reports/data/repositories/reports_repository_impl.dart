import 'package:dio/dio.dart';
import 'package:revita_app/core/error/failure.dart';
import 'package:revita_app/features/reports/data/datasources/reports_remote_datasource.dart';
import 'package:revita_app/features/reports/domain/entities/create_material_report.dart';
import 'package:revita_app/features/reports/domain/entities/material_option.dart';
import 'package:revita_app/features/reports/domain/entities/points_summary.dart';
import 'package:revita_app/features/reports/domain/entities/report_status.dart';
import 'package:revita_app/features/reports/domain/entities/reports_page.dart';
import 'package:revita_app/features/reports/domain/repositories/reports_repository.dart';

class ReportsRepositoryImpl implements ReportsRepository {
  const ReportsRepositoryImpl(this._dataSource);

  final ReportsRemoteDataSource _dataSource;

  @override
  Future<ReportsPage> getReports({
    ReportStatus? estado,
    int page = 1,
    int limit = 20,
  }) => _guard(() async {
    final response = await _dataSource.getReports(
      estado: estado,
      page: page,
      limit: limit,
    );
    final materials = await _dataSource.getMaterials();
    final neighborhoods = await _dataSource.getNeighborhoods();
    final materialNames = {for (final item in materials) item.id: item.nombre};
    return ReportsPage(
      items: response.items
          .map(
            (item) => item.toEntity(
              materialNames: materialNames,
              barrioNames: neighborhoods,
            ),
          )
          .toList(growable: false),
      total: response.total,
      page: response.page,
      limit: response.limit,
    );
  }, 'No fue posible cargar tus reportes.');

  @override
  Future<List<MaterialOption>> getMaterials() => _guard(
    () async => (await _dataSource.getMaterials())
        .map((material) => material.toEntity())
        .toList(growable: false),
    'No fue posible cargar los materiales.',
  );

  @override
  Future<void> createReport(CreateMaterialReport report) => _guard(() async {
    await _dataSource.createReport(report);
  }, 'No fue posible enviar el reporte.');

  @override
  Future<void> cancelReport(String id) => _guard(() async {
    await _dataSource.cancelReport(id);
  }, 'No fue posible cancelar el reporte.');

  @override
  Future<PointsSummary> getPoints() =>
      _guard(_dataSource.getPoints, 'No fue posible cargar tus puntos.');

  Future<T> _guard<T>(
    Future<T> Function() action,
    String fallbackMessage,
  ) async {
    try {
      return await action();
    } on DioException catch (error) {
      throw Failure.fromDioException(error, fallbackMessage: fallbackMessage);
    } on FormatException catch (error) {
      throw Failure(error.message);
    }
  }
}
