import 'package:revita_app/features/reports/domain/entities/material_report.dart';

class ReportsPage {
  const ReportsPage({
    required this.items,
    required this.total,
    required this.page,
    required this.limit,
  });

  final List<MaterialReport> items;
  final int total;
  final int page;
  final int limit;

  bool get hasPrevious => page > 1;
  bool get hasNext => page * limit < total;
}
