import 'package:revita_app/features/reports/domain/entities/material_report.dart';
import 'package:revita_app/features/reports/domain/entities/report_status.dart';

class MaterialReportModel {
  const MaterialReportModel({
    required this.id,
    required this.materialId,
    required this.barrioId,
    required this.estado,
    required this.fechaCreacion,
    required this.fotoUrl,
    this.descripcion,
    this.latitud,
    this.longitud,
  });

  final String id;
  final int materialId;
  final int barrioId;
  final ReportStatus estado;
  final DateTime fechaCreacion;
  final String? fotoUrl;
  final String? descripcion;
  final double? latitud;
  final double? longitud;

  factory MaterialReportModel.fromJson(Map<String, dynamic> json) {
    final id = json['id'];
    final materialId = json['materialId'];
    final barrioId = json['barrioId'];
    final estado = json['estado'];
    final fechaCreacion = json['fechaCreacion'];
    final fotoUrl = json['fotoUrl'];
    if (id is! String ||
        materialId is! int ||
        barrioId is! int ||
        estado is! String ||
        fechaCreacion is! String ||
        (fotoUrl != null && fotoUrl is! String)) {
      throw const FormatException('El servidor devolvió un reporte inválido.');
    }

    final parsedStatus = switch (estado) {
      'PENDIENTE' => ReportStatus.pendiente,
      'RECOGIDO' => ReportStatus.recogido,
      'CANCELADO' => ReportStatus.cancelado,
      _ => throw FormatException('Estado de reporte no reconocido: $estado.'),
    };

    return MaterialReportModel(
      id: id,
      materialId: materialId,
      barrioId: barrioId,
      estado: parsedStatus,
      fechaCreacion: DateTime.parse(fechaCreacion),
      fotoUrl: fotoUrl as String?,
      descripcion: json['descripcion'] as String?,
      latitud: _optionalDouble(json['latitud']),
      longitud: _optionalDouble(json['longitud']),
    );
  }

  MaterialReport toEntity({
    required Map<int, String> materialNames,
    required Map<int, String> barrioNames,
  }) {
    return MaterialReport(
      id: id,
      materialId: materialId,
      material: materialNames[materialId] ?? 'Material #$materialId',
      barrioId: barrioId,
      barrio: barrioNames[barrioId] ?? 'Barrio #$barrioId',
      descripcion: descripcion,
      latitud: latitud,
      longitud: longitud,
      estado: estado,
      fecha: fechaCreacion,
      fotoUrl: fotoUrl,
    );
  }

  static double? _optionalDouble(Object? value) {
    if (value == null) return null;
    if (value is num) return value.toDouble();
    throw const FormatException('El servidor devolvió coordenadas inválidas.');
  }
}
