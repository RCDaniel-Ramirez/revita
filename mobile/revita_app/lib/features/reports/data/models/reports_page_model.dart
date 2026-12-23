import 'package:revita_app/features/reports/data/models/material_report_model.dart';

class ReportsPageModel {
  const ReportsPageModel({
    required this.items,
    required this.total,
    required this.page,
    required this.limit,
  });

  final List<MaterialReportModel> items;
  final int total;
  final int page;
  final int limit;

  factory ReportsPageModel.fromJson(Map<String, dynamic> json) {
    final rawItems = json['items'];
    final total = json['total'];
    final page = json['page'];
    final limit = json['limit'];
    if (rawItems is! List || total is! int || page is! int || limit is! int) {
      throw const FormatException(
        'La respuesta de reportes no tiene un formato válido.',
      );
    }

    return ReportsPageModel(
      items: rawItems
          .map(
            (item) => MaterialReportModel.fromJson(
              Map<String, dynamic>.from(item as Map),
            ),
          )
          .toList(growable: false),
      total: total,
      page: page,
      limit: limit,
    );
  }
}
