import 'dart:convert';

import 'package:material_ui/material_ui.dart';
import 'package:revita_app/app/app_colors.dart';
import 'package:revita_app/app/router.dart';
import 'package:revita_app/core/error/failure.dart';
import 'package:revita_app/features/auth/domain/entities/neighborhood_option.dart';
import 'package:revita_app/features/auth/domain/repositories/auth_repository.dart';

class CreateAccountPage extends StatefulWidget {
  const CreateAccountPage({required this.authRepository, super.key});

  final AuthRepository authRepository;

  @override
  State<CreateAccountPage> createState() => _CreateAccountPageState();
}

class _CreateAccountPageState extends State<CreateAccountPage> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();
  late Future<List<NeighborhoodOption>> _neighborhoodsFuture;
  int? _neighborhoodId;
  bool _acceptsData = false;
  bool _consentError = false;
  bool _obscurePassword = true;
  bool _obscureConfirmation = true;
  bool _isSubmitting = false;

  @override
  void initState() {
    super.initState();
    _neighborhoodsFuture = widget.authRepository.getNeighborhoods();
  }

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _passwordController.dispose();
    _confirmPasswordController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 440),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  TextButton.icon(
                    onPressed: _isSubmitting
                        ? null
                        : () => Navigator.of(context).pop(),
                    icon: const Icon(Icons.arrow_back),
                    label: const Text('Volver'),
                    style: TextButton.styleFrom(
                      alignment: Alignment.centerLeft,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Container(
                    padding: const EdgeInsets.all(24),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(24),
                      border: Border.all(color: const Color(0xFFE4E8E2)),
                      boxShadow: const [
                        BoxShadow(
                          color: Color(0x0D17211B),
                          blurRadius: 24,
                          offset: Offset(0, 10),
                        ),
                      ],
                    ),
                    child: Form(
                      key: _formKey,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Text(
                            'Crear cuenta',
                            style: Theme.of(context).textTheme.headlineSmall
                                ?.copyWith(
                                  color: ReVitaColors.ink,
                                  fontWeight: FontWeight.w700,
                                ),
                          ),
                          const SizedBox(height: 6),
                          const Text(
                            'Únete a tu barrio y empieza a sumar por reciclar.',
                            style: TextStyle(
                              color: Color(0xFF68736A),
                              height: 1.45,
                            ),
                          ),
                          const SizedBox(height: 22),
                          TextFormField(
                            controller: _nameController,
                            maxLength: 120,
                            textCapitalization: TextCapitalization.words,
                            textInputAction: TextInputAction.next,
                            decoration: const InputDecoration(
                              labelText: 'Nombre completo',
                              prefixIcon: Icon(Icons.person_outline),
                            ),
                            validator: (value) {
                              final name = value?.trim() ?? '';
                              if (name.length < 2) {
                                return 'Ingresa tu nombre completo.';
                              }
                              return null;
                            },
                          ),
                          const SizedBox(height: 12),
                          TextFormField(
                            controller: _emailController,
                            keyboardType: TextInputType.emailAddress,
                            textInputAction: TextInputAction.next,
                            autofillHints: const [AutofillHints.email],
                            decoration: const InputDecoration(
                              labelText: 'Correo electrónico',
                              prefixIcon: Icon(Icons.mail_outline),
                            ),
                            validator: _validateEmail,
                          ),
                          const SizedBox(height: 12),
                          TextFormField(
                            controller: _phoneController,
                            keyboardType: TextInputType.phone,
                            textInputAction: TextInputAction.next,
                            decoration: const InputDecoration(
                              labelText: 'Teléfono',
                              prefixIcon: Icon(Icons.phone_outlined),
                            ),
                            validator: (value) {
                              final phone = value?.trim() ?? '';
                              return RegExp(r'^[0-9+\s-]{7,25}$')
                                      .hasMatch(phone)
                                  ? null
                                  : 'Ingresa un teléfono válido.';
                            },
                          ),
                          const SizedBox(height: 12),
                          _buildNeighborhoodSelector(),
                          const SizedBox(height: 12),
                          TextFormField(
                            controller: _passwordController,
                            obscureText: _obscurePassword,
                            textInputAction: TextInputAction.next,
                            autofillHints: const [AutofillHints.newPassword],
                            decoration: InputDecoration(
                              labelText: 'Contraseña',
                              prefixIcon: const Icon(Icons.lock_outline),
                              suffixIcon: IconButton(
                                onPressed: () => setState(
                                  () => _obscurePassword = !_obscurePassword,
                                ),
                                icon: Icon(
                                  _obscurePassword
                                      ? Icons.visibility_outlined
                                      : Icons.visibility_off_outlined,
                                ),
                              ),
                            ),
                            validator: _validatePassword,
                          ),
                          const SizedBox(height: 12),
                          TextFormField(
                            controller: _confirmPasswordController,
                            obscureText: _obscureConfirmation,
                            textInputAction: TextInputAction.done,
                            onFieldSubmitted: (_) => _submit(),
                            decoration: InputDecoration(
                              labelText: 'Confirmar contraseña',
                              prefixIcon: const Icon(Icons.lock_outline),
                              suffixIcon: IconButton(
                                onPressed: () => setState(
                                  () => _obscureConfirmation =
                                      !_obscureConfirmation,
                                ),
                                icon: Icon(
                                  _obscureConfirmation
                                      ? Icons.visibility_outlined
                                      : Icons.visibility_off_outlined,
                                ),
                              ),
                            ),
                            validator: (value) =>
                                value != _passwordController.text
                                ? 'Las contraseñas no coinciden.'
                                : null,
                          ),
                          const SizedBox(height: 8),
                          Material(
                            color: Colors.transparent,
                            child: CheckboxListTile(
                              value: _acceptsData,
                              onChanged: _isSubmitting
                                  ? null
                                  : (value) => setState(() {
                                      _acceptsData = value ?? false;
                                      _consentError = false;
                                    }),
                              contentPadding: EdgeInsets.zero,
                              controlAffinity: ListTileControlAffinity.leading,
                              title: const Text(
                                'Acepto el tratamiento de mis datos personales.',
                                style: TextStyle(fontSize: 13),
                              ),
                            ),
                          ),
                          if (_consentError)
                            const Padding(
                              padding: EdgeInsets.only(bottom: 8),
                              child: Text(
                                'Debes aceptar el tratamiento de datos para continuar.',
                                style: TextStyle(
                                  color: Color(0xFFB3261E),
                                  fontSize: 12,
                                ),
                              ),
                            ),
                          const SizedBox(height: 8),
                          ElevatedButton(
                            onPressed: _isSubmitting ? null : _submit,
                            child: _isSubmitting
                                ? const SizedBox(
                                    width: 22,
                                    height: 22,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2.5,
                                      color: ReVitaColors.ink,
                                    ),
                                  )
                                : const Text('Crear cuenta'),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildNeighborhoodSelector() =>
      FutureBuilder<List<NeighborhoodOption>>(
        future: _neighborhoodsFuture,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const LinearProgressIndicator();
          }
          if (snapshot.hasError) {
            return Row(
              children: [
                const Expanded(
                  child: Text(
                    'No se pudieron cargar los barrios requeridos para el registro.',
                    style: TextStyle(color: Color(0xFF68736A), fontSize: 12),
                  ),
                ),
                IconButton(
                  tooltip: 'Reintentar carga de barrios',
                  onPressed: () => setState(
                    () => _neighborhoodsFuture = widget.authRepository
                        .getNeighborhoods(),
                  ),
                  icon: const Icon(Icons.refresh),
                ),
              ],
            );
          }
          final neighborhoods = snapshot.data ?? const <NeighborhoodOption>[];
          if (neighborhoods.isEmpty) {
            return const Text(
              'No hay barrios activos disponibles para el registro.',
              style: TextStyle(color: Color(0xFF68736A), fontSize: 12),
            );
          }
          return DropdownButtonFormField<int>(
            initialValue: _neighborhoodId,
            isExpanded: true,
            decoration: const InputDecoration(
              labelText: 'Barrio',
              prefixIcon: Icon(Icons.location_city_outlined),
            ),
            items: [
              for (final neighborhood in neighborhoods)
                DropdownMenuItem(
                  value: neighborhood.id,
                  child: Text(neighborhood.name),
                ),
            ],
            onChanged: (value) => setState(() => _neighborhoodId = value),
            validator: (value) =>
                value == null ? 'Selecciona un barrio.' : null,
          );
        },
      );

  Future<void> _submit() async {
    final formValid = _formKey.currentState!.validate();
    if (!_acceptsData) setState(() => _consentError = true);
    if (!formValid || !_acceptsData) return;
    final neighborhoodId = _neighborhoodId;
    if (neighborhoodId == null) {
      _showMessage('Selecciona un barrio para crear tu cuenta.');
      return;
    }

    setState(() => _isSubmitting = true);
    try {
      await widget.authRepository.register(
        name: _nameController.text.trim(),
        email: _emailController.text.trim(),
        phone: _phoneController.text.trim(),
        password: _passwordController.text,
        acceptsData: true,
        neighborhoodId: neighborhoodId,
      );
      if (!mounted) return;
      await showDialog<void>(
        context: context,
        builder: (dialogContext) => AlertDialog(
          title: const Text('Cuenta creada'),
          content: const Text('Ya puedes iniciar sesión en ReVita.'),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(),
              child: const Text('Ir al inicio de sesión'),
            ),
          ],
        ),
      );
      if (mounted) {
        Navigator.of(context)
            .pushNamedAndRemoveUntil(AppRoutes.login, (_) => false);
      }
    } on Failure catch (failure) {
      if (mounted) _showMessage(failure.message);
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  static String? _validateEmail(String? value) {
    final email = value?.trim() ?? '';
    return RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email)
        ? null
        : 'Ingresa un correo electrónico válido.';
  }

  String? _validatePassword(String? value) {
    final password = value ?? '';
    if (password.length < 8) return 'Usa al menos 8 caracteres.';
    if (utf8.encode(password).length > 72) {
      return 'La contraseña no puede superar 72 bytes.';
    }
    if (!RegExp(r'[A-Za-z]').hasMatch(password) ||
        !RegExp(r'\d').hasMatch(password)) {
      return 'Incluye al menos una letra y un número.';
    }
    return null;
  }
}
