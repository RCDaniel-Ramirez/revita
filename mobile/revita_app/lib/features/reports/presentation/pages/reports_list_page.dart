import 'package:material_ui/material_ui.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:revita_app/app/app_colors.dart';
import 'package:revita_app/app/router.dart';
import 'package:revita_app/features/auth/presentation/cubit/login_cubit.dart';
import 'package:revita_app/features/reports/domain/entities/material_report.dart';
import 'package:revita_app/features/reports/domain/usecases/get_material_reports_usecase.dart';
import 'package:revita_app/features/reports/presentation/widgets/reports_bottom_navigation.dart';

class ReportsListPage extends StatefulWidget {
  const ReportsListPage({
    required this.getReports,
    required this.onLogout,
    super.key,
  });

  final GetMaterialReportsUseCase getReports;
  final Future<void> Function() onLogout;

  @override
  State<ReportsListPage> createState() => _ReportsListPageState();
}

class _ReportsListPageState extends State<ReportsListPage> {
  late Future<List<MaterialReport>> _reportsFuture;
  int _earnedPoints = 0;

  @override
  void initState() {
    super.initState();
    _reportsFuture = _loadReports();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'Mis reportes',
          style: TextStyle(
            color: ReVitaColors.ink,
            fontSize: 21,
            fontWeight: FontWeight.w700,
          ),
        ),
        actions: [
          TextButton.icon(
            onPressed: _logout,
            icon: const Icon(Icons.logout_outlined, size: 19),
            label: const Text('Cerrar sesión'),
            style: TextButton.styleFrom(
              foregroundColor: const Color(0xFF526056),
            ),
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: SafeArea(
        child: FutureBuilder<List<MaterialReport>>(
          future: _reportsFuture,
          builder: (context, snapshot) {
            if (snapshot.connectionState == ConnectionState.waiting) {
              return const Center(child: CircularProgressIndicator());
            }
            if (snapshot.hasError) {
              return Center(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Text('No pudimos cargar tus reportes.'),
                      const SizedBox(height: 12),
                      OutlinedButton.icon(
                        onPressed: _reload,
                        icon: const Icon(Icons.refresh),
                        label: const Text('Intentar de nuevo'),
                      ),
                    ],
                  ),
                ),
              );
            }

            final reports = snapshot.data ?? const <MaterialReport>[];
            final earnedPoints = reports.fold<int>(
              0,
              (total, report) => total + report.puntosGanados,
            );
            return RefreshIndicator(
              onRefresh: _refresh,
              child: ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.fromLTRB(20, 18, 20, 28),
                children: [
                  const Text(
                    'Sigue el impacto de tus materiales en el barrio.',
                    style: TextStyle(color: Color(0xFF68736A), fontSize: 14),
                  ),
                  const SizedBox(height: 20),
                  _PointsSummary(
                    reportCount: reports.length,
                    earnedPoints: earnedPoints,
                  ),
                  const SizedBox(height: 22),
                  if (reports.isEmpty)
                    const _EmptyReports()
                  else ...[
                    const Text(
                      'Actividad reciente',
                      style: TextStyle(
                        color: ReVitaColors.ink,
                        fontSize: 18,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 12),
                    for (final report in reports)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: _ReportCard(report: report),
                      ),
                  ],
                ],
              ),
            );
          },
        ),
      ),
      bottomNavigationBar: ReportsBottomNavigation(
        selectedIndex: 1,
        totalPoints: _earnedPoints,
        onDestinationSelected: (index) {
          if (index == 0) {
            Navigator.of(context).pushNamed(AppRoutes.newReport);
          }
        },
      ),
    );
  }

  void _reload() {
    setState(() => _reportsFuture = _loadReports());
  }

  Future<void> _refresh() async {
    final future = _loadReports();
    setState(() => _reportsFuture = future);
    await future;
  }

  Future<void> _logout() async {
    await widget.onLogout();
    if (!mounted) return;
    context.read<LoginCubit>().logout();
    Navigator.of(context)
        .pushNamedAndRemoveUntil(AppRoutes.login, (_) => false);
  }

  Future<List<MaterialReport>> _loadReports() async {
    final reports = await widget.getReports();
    if (mounted) {
      setState(() {
        _earnedPoints = reports.fold<int>(
          0,
          (total, report) => total + report.puntosGanados,
        );
      });
    }
    return reports;
  }
}

class _PointsSummary extends StatelessWidget {
  const _PointsSummary({required this.reportCount, required this.earnedPoints});

  final int reportCount;
  final int earnedPoints;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: ReVitaColors.ink,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        children: [
          Container(
            width: 46,
            height: 46,
            decoration: BoxDecoration(
              color: ReVitaColors.lime,
              borderRadius: BorderRadius.circular(14),
            ),
            child: const Icon(
              Icons.eco_outlined,
              color: ReVitaColors.ink,
              size: 25,
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '$reportCount reportes',
                  style: const TextStyle(color: Colors.white70, fontSize: 13),
                ),
                const SizedBox(height: 3),
                Text(
                  '$earnedPoints pts ganados',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 19,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
          const Icon(Icons.arrow_forward_ios, color: Colors.white54, size: 16),
        ],
      ),
    );
  }
}

class _ReportCard extends StatelessWidget {
  const _ReportCard({required this.report});

  final MaterialReport report;

  @override
  Widget build(BuildContext context) {
    final isCollected = report.estado == ReportStatus.recolectado;
    final statusColor = switch (report.estado) {
      ReportStatus.pendiente => const Color(0xFF9A6A14),
      ReportStatus.enRecoleccion => const Color(0xFF347841),
      ReportStatus.recolectado => const Color(0xFF347841),
    };
    final statusBackground = switch (report.estado) {
      ReportStatus.pendiente => const Color(0xFFFFF3D9),
      ReportStatus.enRecoleccion => const Color(0xFFE9F3E7),
      ReportStatus.recolectado => const Color(0xFFE9F3E7),
    };

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFE2E7E0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: const Color(0xFFF0F6E8),
                  borderRadius: BorderRadius.circular(13),
                ),
                child: Icon(
                  _iconFor(report.material),
                  color: const Color(0xFF3A7E43),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      report.material,
                      style: const TextStyle(
                        color: ReVitaColors.ink,
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      report.barrio,
                      style: const TextStyle(
                        color: Color(0xFF68736A),
                        fontSize: 13,
                      ),
                    ),
                  ],
                ),
              ),
              _StatusChip(
                label: report.estado.label,
                foreground: statusColor,
                background: statusBackground,
              ),
            ],
          ),
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 14),
            child: Divider(height: 1, color: Color(0xFFE9ECE7)),
          ),
          Row(
            children: [
              const Icon(
                Icons.calendar_today_outlined,
                size: 15,
                color: Color(0xFF7A857C),
              ),
              const SizedBox(width: 7),
              Expanded(
                child: Text(
                  _formatDate(report.fecha),
                  style: const TextStyle(
                    color: Color(0xFF68736A),
                    fontSize: 12,
                  ),
                ),
              ),
              Text(
                '${report.puntos} pts ${isCollected ? 'ganados' : 'estimados'}',
                style: TextStyle(
                  color: isCollected
                      ? const Color(0xFF347841)
                      : const Color(0xFF667332),
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  static IconData _iconFor(String material) => switch (material) {
    'Plástico' => Icons.local_drink_outlined,
    'Metal' => Icons.hardware_outlined,
    'Vidrio' => Icons.wine_bar_outlined,
    'Cartón' => Icons.inventory_2_outlined,
    _ => Icons.recycling_outlined,
  };

  static String _formatDate(DateTime date) {
    const months = [
      'ene',
      'feb',
      'mar',
      'abr',
      'may',
      'jun',
      'jul',
      'ago',
      'sep',
      'oct',
      'nov',
      'dic',
    ];
    return '${date.day} ${months[date.month - 1]} ${date.year}';
  }
}

class _StatusChip extends StatelessWidget {
  const _StatusChip({
    required this.label,
    required this.foreground,
    required this.background,
  });

  final String label;
  final Color foreground;
  final Color background;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(99),
      ),
      child: Text(
        label,
        style: TextStyle(
          color: foreground,
          fontSize: 11,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}

class _EmptyReports extends StatelessWidget {
  const _EmptyReports();

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(top: 30),
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFE2E7E0)),
      ),
      child: const Column(
        children: [
          Icon(Icons.recycling_outlined, color: Color(0xFF4B8C43), size: 38),
          SizedBox(height: 10),
          Text(
            'Todavía no tienes reportes.',
            style: TextStyle(fontWeight: FontWeight.w600),
          ),
          SizedBox(height: 4),
          Text(
            'Reporta un material y empieza a sumar por tu barrio.',
            textAlign: TextAlign.center,
            style: TextStyle(color: Color(0xFF68736A), fontSize: 13),
          ),
        ],
      ),
    );
  }
}
