import 'package:revita_app/features/reports/domain/entities/material_report.dart';

class ReportsMemoryDataSource {
  ReportsMemoryDataSource()
    : _reports = [
        MaterialReport(
          id: 'report-1',
          material: 'Plástico',
          barrio: 'Barrio Centro',
          lat: 4.7110,
          lng: -74.0721,
          estado: ReportStatus.pendiente,
          puntos: 120,
          fecha: DateTime.now().subtract(const Duration(days: 1)),
        ),
        MaterialReport(
          id: 'report-2',
          material: 'Metal',
          barrio: 'Chapinero',
          lat: 4.6486,
          lng: -74.0628,
          estado: ReportStatus.enRecoleccion,
          puntos: 180,
          fecha: DateTime.now().subtract(const Duration(days: 3)),
        ),
        MaterialReport(
          id: 'report-3',
          material: 'Cartón',
          barrio: 'Teusaquillo',
          lat: 4.6419,
          lng: -74.0794,
          estado: ReportStatus.recolectado,
          puntos: 90,
          fecha: DateTime.now().subtract(const Duration(days: 6)),
        ),
        MaterialReport(
          id: 'report-4',
          material: 'Vidrio',
          barrio: 'Usaquén',
          lat: 4.6953,
          lng: -74.0300,
          estado: ReportStatus.pendiente,
          puntos: 150,
          fecha: DateTime.now().subtract(const Duration(days: 9)),
        ),
      ];

  final List<MaterialReport> _reports;

  Future<List<MaterialReport>> getReports() async =>
      List.unmodifiable(_reports);

  Future<void> addReport(MaterialReport report) async {
    _reports.insert(0, report);
  }
}
