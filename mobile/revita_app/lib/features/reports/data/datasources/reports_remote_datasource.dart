import 'package:dio/dio.dart';
import 'package:revita_app/core/network/api_client.dart';
import 'package:revita_app/features/reports/data/models/material_model.dart';
import 'package:revita_app/features/reports/data/models/material_report_model.dart';
import 'package:revita_app/features/reports/data/models/reports_page_model.dart';
import 'package:revita_app/features/reports/domain/entities/create_material_report.dart';
import 'package:revita_app/features/reports/domain/entities/points_summary.dart';
import 'package:revita_app/features/reports/domain/entities/report_status.dart';

class ReportsRemoteDataSource {
  const ReportsRemoteDataSource(this._apiClient);

  final ApiClient _apiClient;

  Future<ReportsPageModel> getReports({
    required ReportStatus? estado,
    required int page,
    required int limit,
  }) async {
    final response = await _apiClient.dio.get<Map<String, dynamic>>(
      'reportes/mios',
      queryParameters: {
        if (estado != null) 'estado': estado.apiValue,
        'page': page,
        'limit': limit,
      },
    );
    final data = response.data;
    if (data == null) {
      throw const FormatException('El servidor devolvió una respuesta vacía.');
    }
    return ReportsPageModel.fromJson(data);
  }

  Future<List<MaterialModel>> getMaterials() async {
    final response = await _apiClient.dio.get<Map<String, dynamic>>(
      'catalogo/materiales',
    );
    final items = response.data?['items'];
    if (items is! List) {
      throw const FormatException(
        'El servidor devolvió un catálogo de materiales inválido.',
      );
    }
    return items
        .map(
          (item) =>
              MaterialModel.fromJson(Map<String, dynamic>.from(item as Map)),
        )
        .toList(growable: false);
  }

  Future<Map<int, String>> getNeighborhoods() async {
    final response = await _apiClient.dio.get<Map<String, dynamic>>(
      'catalogo/barrios',
    );
    final items = response.data?['items'];
    if (items is! List) {
      throw const FormatException(
        'El servidor devolvió un catálogo de barrios inválido.',
      );
    }

    final result = <int, String>{};
    for (final item in items) {
      if (item is! Map) {
        throw const FormatException('El servidor devolvió un barrio inválido.');
      }
      final json = Map<String, dynamic>.from(item);
      if (json['id'] is! int || json['nombre'] is! String) {
        throw const FormatException('El servidor devolvió un barrio inválido.');
      }
      result[json['id'] as int] = json['nombre'] as String;
    }
    return result;
  }

  Future<MaterialReportModel> createReport(CreateMaterialReport report) async {
    FormData createFormData() => FormData.fromMap({
      'foto': MultipartFile.fromBytes(
        report.photoBytes,
        filename: report.photoFileName,
      ),
      'materialId': report.materialId.toString(),
      if (report.descripcion?.trim().isNotEmpty == true)
        'descripcion': report.descripcion!.trim(),
      if (report.direccion?.trim().isNotEmpty == true)
        'direccion': report.direccion!.trim(),
      if (report.latitud != null && report.longitud != null) ...{
        'latitud': report.latitud.toString(),
        'longitud': report.longitud.toString(),
      },
    });
    final response = await _apiClient.dio.post<Map<String, dynamic>>(
      'reportes',
      data: createFormData(),
      options: Options(extra: {ApiClient.retryDataFactory: createFormData}),
    );
    final rawReport = response.data?['reporte'];
    if (rawReport is! Map) {
      throw const FormatException('El servidor no devolvió el reporte creado.');
    }
    return MaterialReportModel.fromJson(Map<String, dynamic>.from(rawReport));
  }

  Future<MaterialReportModel> cancelReport(String id) async {
    final response = await _apiClient.dio.patch<Map<String, dynamic>>(
      'reportes/${Uri.encodeComponent(id)}/cancelar',
    );
    final rawReport = response.data?['reporte'];
    if (rawReport is! Map) {
      throw const FormatException(
        'El servidor no devolvió el reporte cancelado.',
      );
    }
    return MaterialReportModel.fromJson(Map<String, dynamic>.from(rawReport));
  }

  Future<PointsSummary> getPoints() async {
    final response = await _apiClient.dio.get<dynamic>('puntos');
    final data = response.data;
    if (data is! Map || data.isEmpty) {
      return const PointsSummary(balance: 0, isFallback: true);
    }

    final balance = data['saldoPuntos'];
    if (balance == null) {
      return const PointsSummary(balance: 0, isFallback: true);
    }
    if (balance is! int || balance < 0) {
      throw const FormatException(
        'El servidor devolvió un saldo de puntos inválido.',
      );
    }
    return PointsSummary(balance: balance);
  }
}
