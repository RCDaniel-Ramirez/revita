import 'package:revita_app/features/reports/domain/entities/report_status.dart';

class MaterialReport {
  const MaterialReport({
    required this.id,
    required this.materialId,
    required this.material,
    required this.barrioId,
    required this.barrio,
    required this.estado,
    required this.fecha,
    this.descripcion,
    this.latitud,
    this.longitud,
    this.fotoUrl,
  });

  final String id;
  final int materialId;
  final String material;
  final int barrioId;
  final String barrio;
  final String? descripcion;
  final double? latitud;
  final double? longitud;
  final ReportStatus estado;
  final DateTime fecha;
  final String? fotoUrl;

  bool get puedeCancelar => estado == ReportStatus.pendiente;
}
