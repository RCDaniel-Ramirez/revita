import 'package:revita_app/features/auth/domain/entities/user_session.dart';

class UserSessionModel extends UserSession {
  const UserSessionModel({
    required super.userId,
    required super.name,
    required super.email,
    required super.role,
    required super.accessToken,
    required super.refreshToken,
  });

  factory UserSessionModel.fromJson(Map<String, dynamic> json) {
    final user = json['usuario'];
    if (user is! Map<String, dynamic>) {
      throw const FormatException(
        'La respuesta no contiene un usuario válido.',
      );
    }

    return UserSessionModel(
      userId: _requiredString(user, 'id'),
      name: _requiredString(user, 'nombre'),
      email: _requiredString(user, 'correo'),
      role: _requiredString(user, 'rol'),
      accessToken: _requiredString(json, 'accessToken'),
      refreshToken: _requiredString(json, 'refreshToken'),
    );
  }

  Map<String, String> get userData => {
    'id': userId,
    'nombre': name,
    'correo': email,
    'rol': role,
  };

  static String _requiredString(Map<String, dynamic> json, String key) {
    final value = json[key];
    if (value is! String || value.isEmpty) {
      throw FormatException(
        'La respuesta no contiene un valor válido para "$key".',
      );
    }
    return value;
  }
}
