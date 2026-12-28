import 'dart:convert';

import 'package:material_ui/material_ui.dart';
import 'package:revita_app/app/app_colors.dart';
import 'package:revita_app/app/router.dart';
import 'package:revita_app/core/error/failure.dart';
import 'package:revita_app/features/auth/domain/repositories/auth_repository.dart';

class ForgotPasswordPage extends StatefulWidget {
  const ForgotPasswordPage({required this.authRepository, super.key});

  final AuthRepository authRepository;

  @override
  State<ForgotPasswordPage> createState() => _ForgotPasswordPageState();
}

class _ForgotPasswordPageState extends State<ForgotPasswordPage> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _tokenController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmationController = TextEditingController();
  int _step = 0;
  bool _isSubmitting = false;
  bool _obscurePassword = true;
  bool _obscureConfirmation = true;

  @override
  void dispose() {
    _emailController.dispose();
    _tokenController.dispose();
    _passwordController.dispose();
    _confirmationController.dispose();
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
                            _step == 0
                                ? 'Olvidé mi contraseña'
                                : 'Crea una contraseña nueva',
                            style: Theme.of(context).textTheme.headlineSmall
                                ?.copyWith(
                                  color: ReVitaColors.ink,
                                  fontWeight: FontWeight.w700,
                                ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            _step == 0
                                ? 'El servidor aún no ofrece recuperación por correo. Puedes solicitarla aquí cuando el endpoint esté disponible.'
                                : 'La vista está lista para ingresar un código y definir una contraseña nueva cuando el servidor habilite el endpoint.',
                            style: const TextStyle(
                              color: Color(0xFF68736A),
                              height: 1.45,
                            ),
                          ),
                          const SizedBox(height: 22),
                          if (_step == 0) _buildRequestStep(),
                          if (_step == 1) _buildResetStep(),
                          if (_step == 0)
                            TextButton(
                              onPressed: () => setState(() => _step = 1),
                              child: const Text('Ya tengo un código'),
                            ),
                          const SizedBox(height: 18),
                          ElevatedButton(
                            onPressed: _isSubmitting
                                ? null
                                : _step == 0
                                ? _requestCode
                                : _resetPassword,
                            child: _isSubmitting
                                ? const SizedBox(
                                    width: 22,
                                    height: 22,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2.5,
                                      color: ReVitaColors.ink,
                                    ),
                                  )
                                : Text(
                                    _step == 0
                                        ? 'Enviar código'
                                        : 'Restablecer contraseña',
                                  ),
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

  Widget _buildRequestStep() => TextFormField(
    controller: _emailController,
    keyboardType: TextInputType.emailAddress,
    textInputAction: TextInputAction.done,
    onFieldSubmitted: (_) => _requestCode(),
    decoration: const InputDecoration(
      labelText: 'Correo electrónico',
      prefixIcon: Icon(Icons.mail_outline),
    ),
    validator: (value) {
      final email = value?.trim() ?? '';
      return RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email)
          ? null
          : 'Ingresa un correo electrónico válido.';
    },
  );

  Widget _buildResetStep() => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      TextFormField(
        controller: _tokenController,
        maxLength: 64,
        textInputAction: TextInputAction.next,
        decoration: const InputDecoration(
          labelText: 'Código de recuperación',
          prefixIcon: Icon(Icons.key_outlined),
        ),
        validator: (value) =>
            RegExp(r'^[a-fA-F0-9]{64}$').hasMatch(value?.trim() ?? '')
            ? null
            : 'Ingresa el código de 64 caracteres.',
      ),
      TextFormField(
        controller: _passwordController,
        obscureText: _obscurePassword,
        textInputAction: TextInputAction.next,
        autofillHints: const [AutofillHints.newPassword],
        decoration: InputDecoration(
          labelText: 'Nueva contraseña',
          prefixIcon: const Icon(Icons.lock_outline),
          suffixIcon: IconButton(
            onPressed: () =>
                setState(() => _obscurePassword = !_obscurePassword),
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
        controller: _confirmationController,
        obscureText: _obscureConfirmation,
        textInputAction: TextInputAction.done,
        onFieldSubmitted: (_) => _resetPassword(),
        decoration: InputDecoration(
          labelText: 'Confirmar contraseña',
          prefixIcon: const Icon(Icons.lock_outline),
          suffixIcon: IconButton(
            onPressed: () =>
                setState(() => _obscureConfirmation = !_obscureConfirmation),
            icon: Icon(
              _obscureConfirmation
                  ? Icons.visibility_outlined
                  : Icons.visibility_off_outlined,
            ),
          ),
        ),
        validator: (value) => value != _passwordController.text
            ? 'Las contraseñas no coinciden.'
            : null,
      ),
    ],
  );

  Future<void> _requestCode() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _isSubmitting = true);
    try {
      await widget.authRepository.requestPasswordReset(
        email: _emailController.text.trim(),
      );
      if (!mounted) return;
      setState(() => _step = 1);
    } on Failure catch (failure) {
      if (mounted) _showMessage(failure.message);
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  Future<void> _resetPassword() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _isSubmitting = true);
    try {
      await widget.authRepository.resetPassword(
        token: _tokenController.text,
        password: _passwordController.text,
      );
      if (!mounted) return;
      await showDialog<void>(
        context: context,
        builder: (dialogContext) => AlertDialog(
          title: const Text('Contraseña actualizada'),
          content: const Text(
            'Ya puedes iniciar sesión con tu contraseña nueva.',
          ),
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

  static String? _validatePassword(String? value) {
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
