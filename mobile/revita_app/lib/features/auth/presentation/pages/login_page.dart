import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:material_ui/material_ui.dart';
import 'package:revita_app/app/app_colors.dart';
import 'package:revita_app/app/router.dart';
import 'package:revita_app/features/auth/presentation/cubit/login_cubit.dart';
import 'package:revita_app/features/auth/presentation/cubit/login_state.dart';

class LoginPage extends StatefulWidget {
  const LoginPage({this.useDemoFallback = false, super.key});

  final bool useDemoFallback;

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _emailController;
  late final TextEditingController _passwordController;
  bool _obscurePassword = true;

  @override
  void initState() {
    super.initState();
    _emailController = TextEditingController(
      text: widget.useDemoFallback ? 'demo@revita.co' : '',
    );
    _passwordController = TextEditingController(
      text: widget.useDemoFallback ? 'Revita123*' : '',
    );
  }

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return BlocListener<LoginCubit, LoginState>(
      listenWhen: (previous, current) =>
          previous.status != current.status &&
          (current.status == LoginStatus.success ||
              current.status == LoginStatus.failure),
      listener: (context, state) {
        if (state.status == LoginStatus.success) {
          Navigator.of(context)
              .pushNamedAndRemoveUntil(AppRoutes.reports, (_) => false);
          return;
        }
        ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..showSnackBar(SnackBar(content: Text(state.errorMessage!)));
      },
      child: Scaffold(
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 28),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 440),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const _BrandHeader(),
                    const SizedBox(height: 28),
                    _LoginCard(
                      formKey: _formKey,
                      emailController: _emailController,
                      passwordController: _passwordController,
                      obscurePassword: _obscurePassword,
                      useDemoFallback: widget.useDemoFallback,
                      onTogglePassword: () {
                        setState(() => _obscurePassword = !_obscurePassword);
                      },
                      onSubmit: _submit,
                      onForgotPassword: () =>
                          _showPlaceholder('La recuperación de contraseña'),
                      onCreateAccount: () =>
                          _showPlaceholder('La creación de cuenta'),
                    ),
                    const SizedBox(height: 20),
                    const Text(
                      'Pequeñas acciones, grandes cambios.',
                      style: TextStyle(color: Color(0xFF68736A), fontSize: 13),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  void _submit() {
    if (!_formKey.currentState!.validate()) return;
    context.read<LoginCubit>().login(
      email: _emailController.text.trim(),
      password: _passwordController.text,
    );
  }

  void _showPlaceholder(String feature) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(content: Text('$feature estará disponible próximamente.')),
      );
  }
}

class _BrandHeader extends StatelessWidget {
  const _BrandHeader();

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        SizedBox(
          width: 76,
          height: 76,
          child: CustomPaint(
            key: const Key('revitaLeafLogo'),
            painter: _LeafLogoPainter(),
          ),
        ),
        const SizedBox(height: 6),
        const Text(
          'ReVita',
          style: TextStyle(
            color: ReVitaColors.ink,
            fontSize: 42,
            fontWeight: FontWeight.w600,
            letterSpacing: -1.8,
          ),
        ),
        const SizedBox(height: 4),
        const Text(
          'Tu barrio recicla, tu barrio gana.',
          textAlign: TextAlign.center,
          style: TextStyle(color: Color(0xFF4E5951), fontSize: 15),
        ),
      ],
    );
  }
}

class _LoginCard extends StatelessWidget {
  const _LoginCard({
    required this.formKey,
    required this.emailController,
    required this.passwordController,
    required this.obscurePassword,
    required this.useDemoFallback,
    required this.onTogglePassword,
    required this.onSubmit,
    required this.onForgotPassword,
    required this.onCreateAccount,
  });

  final GlobalKey<FormState> formKey;
  final TextEditingController emailController;
  final TextEditingController passwordController;
  final bool obscurePassword;
  final bool useDemoFallback;
  final VoidCallback onTogglePassword;
  final VoidCallback onSubmit;
  final VoidCallback onForgotPassword;
  final VoidCallback onCreateAccount;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(24, 26, 24, 22),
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
        key: formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              'Qué bueno verte',
              style: TextStyle(
                color: ReVitaColors.ink,
                fontSize: 23,
                fontWeight: FontWeight.w600,
              ),
            ),
            const SizedBox(height: 6),
            const Text(
              'Inicia sesión para seguir sumando por tu barrio.',
              style: TextStyle(color: Color(0xFF68736A), height: 1.45),
            ),
            if (useDemoFallback) ...[
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 9,
                ),
                decoration: BoxDecoration(
                  color: const Color(0xFFF3F9E9),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Text(
                  'Respaldo demo habilitado: solo se usa si la API no responde.',
                  style: TextStyle(color: Color(0xFF4C651F), fontSize: 12),
                ),
              ),
            ],
            const SizedBox(height: 22),
            TextFormField(
              key: const Key('loginEmailField'),
              controller: emailController,
              keyboardType: TextInputType.emailAddress,
              textInputAction: TextInputAction.next,
              autofillHints: const [
                AutofillHints.username,
                AutofillHints.email,
              ],
              decoration: const InputDecoration(
                labelText: 'Correo electrónico',
                hintText: 'tu@correo.com',
                prefixIcon: Icon(Icons.mail_outline_rounded),
              ),
              validator: _validateEmail,
            ),
            const SizedBox(height: 16),
            TextFormField(
              key: const Key('loginPasswordField'),
              controller: passwordController,
              obscureText: obscurePassword,
              textInputAction: TextInputAction.done,
              autofillHints: const [AutofillHints.password],
              onFieldSubmitted: (_) => onSubmit(),
              decoration: InputDecoration(
                labelText: 'Contraseña',
                prefixIcon: const Icon(Icons.lock_outline_rounded),
                suffixIcon: IconButton(
                  onPressed: onTogglePassword,
                  tooltip: obscurePassword
                      ? 'Mostrar contraseña'
                      : 'Ocultar contraseña',
                  icon: Icon(
                    obscurePassword
                        ? Icons.visibility_outlined
                        : Icons.visibility_off_outlined,
                  ),
                ),
              ),
              validator: (value) => value == null || value.isEmpty
                  ? 'La contraseña es obligatoria.'
                  : null,
            ),
            Align(
              alignment: Alignment.centerRight,
              child: TextButton(
                onPressed: onForgotPassword,
                style: TextButton.styleFrom(
                  foregroundColor: const Color(0xFF59665C),
                  padding: const EdgeInsets.symmetric(vertical: 10),
                ),
                child: const Text('Olvidé mi contraseña'),
              ),
            ),
            const SizedBox(height: 6),
            BlocBuilder<LoginCubit, LoginState>(
              builder: (context, state) {
                final isLoading = state.status == LoginStatus.loading;
                return ElevatedButton(
                  key: const Key('loginSubmitButton'),
                  onPressed: isLoading ? null : onSubmit,
                  child: isLoading
                      ? const SizedBox(
                          width: 22,
                          height: 22,
                          child: CircularProgressIndicator(
                            strokeWidth: 2.5,
                            color: ReVitaColors.ink,
                          ),
                        )
                      : const Text('Iniciar sesión'),
                );
              },
            ),
            const SizedBox(height: 14),
            Wrap(
              alignment: WrapAlignment.center,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 4),
                  child: Text(
                    '¿Aún no tienes cuenta?',
                    style: TextStyle(color: Color(0xFF68736A), fontSize: 13),
                  ),
                ),
                TextButton(
                  onPressed: onCreateAccount,
                  style: TextButton.styleFrom(
                    foregroundColor: ReVitaColors.ink,
                    padding: const EdgeInsets.symmetric(horizontal: 8),
                    textStyle: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                  child: const Text('Crear cuenta'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  static String? _validateEmail(String? value) {
    final email = value?.trim() ?? '';
    if (email.isEmpty) return 'El correo es obligatorio.';
    if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email)) {
      return 'Ingresa un correo electrónico válido.';
    }
    return null;
  }
}

class _LeafLogoPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final scale = size.width / 76;
    canvas.save();
    canvas.scale(scale);

    final outline = Paint()
      ..color = ReVitaColors.ink
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.4
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    final lime = Paint()
      ..color = ReVitaColors.lime
      ..style = PaintingStyle.fill;

    final leaf = Path()
      ..moveTo(16, 60)
      ..cubicTo(12, 37, 25, 15, 62, 10)
      ..cubicTo(62, 43, 45, 62, 16, 60)
      ..close();
    canvas.drawPath(leaf, outline);

    final vein = Path()
      ..moveTo(17, 59)
      ..lineTo(52, 20);
    canvas.drawPath(vein, outline);

    final arrowHead = Path()
      ..moveTo(43, 20)
      ..lineTo(53, 20)
      ..lineTo(53, 30);
    canvas.drawPath(arrowHead, outline);

    canvas.drawCircle(const Offset(31, 34), 5.5, lime);
    canvas.drawCircle(const Offset(42, 47), 3.7, lime);

    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _LeafLogoPainter oldDelegate) => false;
}
