import 'package:revita_app/features/reports/domain/entities/material_option.dart';

class MaterialModel {
  const MaterialModel({
    required this.id,
    required this.nombre,
    required this.puntosPorKilo,
  });

  final int id;
  final String nombre;
  final int puntosPorKilo;

  factory MaterialModel.fromJson(Map<String, dynamic> json) {
    final id = json['id'];
    final nombre = json['nombre'];
    final puntosPorKilo = json['puntosPorKilo'];
    if (id is! int || nombre is! String || puntosPorKilo is! int) {
      throw const FormatException('El catálogo contiene un material inválido.');
    }
    return MaterialModel(id: id, nombre: nombre, puntosPorKilo: puntosPorKilo);
  }

  MaterialOption toEntity() =>
      MaterialOption(id: id, nombre: nombre, puntosPorKilo: puntosPorKilo);
}
