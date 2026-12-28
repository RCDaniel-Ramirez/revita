import 'package:flutter_test/flutter_test.dart';
import 'package:revita_app/features/reports/data/models/material_report_model.dart';

void main() {
  Map<String, dynamic> reportJson({Object? fotoUrl}) => {
    'id': 'report-1',
    'materialId': 1,
    'barrioId': 2,
    'estado': 'PENDIENTE',
    'fechaCreacion': '2026-12-27T18:00:00.000Z',
    'fotoUrl': fotoUrl,
  };

  test('accepts a report with a null photo URL', () {
    final report = MaterialReportModel.fromJson(reportJson());

    expect(report.fotoUrl, isNull);
  });

  test('accepts a report with a photo URL', () {
    final report = MaterialReportModel.fromJson(
      reportJson(fotoUrl: 'https://example.com/report.jpg'),
    );

    expect(report.fotoUrl, 'https://example.com/report.jpg');
  });
}
