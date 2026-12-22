enum ReportStatus { pendiente, enRecoleccion, recolectado }

extension ReportStatusLabel on ReportStatus {
  String get label => switch (this) {
    ReportStatus.pendiente => 'Pendiente',
    ReportStatus.enRecoleccion => 'En recolección',
    ReportStatus.recolectado => 'Recolectado',
  };
}

class MaterialReport {
  const MaterialReport({
    required this.id,
    required this.material,
    required this.barrio,
    required this.lat,
    required this.lng,
    required this.estado,
    required this.puntos,
    required this.fecha,
    this.foto,
  });

  final String id;
  final String material;
  final String barrio;
  final double lat;
  final double lng;
  final ReportStatus estado;
  final int puntos;
  final DateTime fecha;
  final String? foto;

  int get puntosGanados => estado == ReportStatus.recolectado ? puntos : 0;
}
