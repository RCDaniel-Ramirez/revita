enum ReportStatus { pendiente, recogido, cancelado }

extension ReportStatusContract on ReportStatus {
  String get apiValue => switch (this) {
    ReportStatus.pendiente => 'PENDIENTE',
    ReportStatus.recogido => 'RECOGIDO',
    ReportStatus.cancelado => 'CANCELADO',
  };

  String get label => switch (this) {
    ReportStatus.pendiente => 'Pendiente',
    ReportStatus.recogido => 'Recogido',
    ReportStatus.cancelado => 'Cancelado',
  };
}
