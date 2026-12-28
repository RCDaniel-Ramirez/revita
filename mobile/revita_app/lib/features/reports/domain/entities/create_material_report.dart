import 'dart:typed_data';

class CreateMaterialReport {
  const CreateMaterialReport({
    required this.materialId,
    required this.photoBytes,
    required this.photoFileName,
    this.descripcion,
    this.direccion,
    this.latitud,
    this.longitud,
  });

  final int materialId;
  final Uint8List photoBytes;
  final String photoFileName;
  final String? descripcion;
  final String? direccion;
  final double? latitud;
  final double? longitud;
}
