import 'package:material_ui/material_ui.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:revita_app/app/app_colors.dart';
import 'package:revita_app/app/router.dart';
import 'package:revita_app/core/error/failure.dart';
import 'package:revita_app/features/auth/presentation/cubit/login_cubit.dart';
import 'package:revita_app/features/reports/domain/entities/material_report.dart';
import 'package:revita_app/features/reports/domain/entities/points_summary.dart';
import 'package:revita_app/features/reports/domain/entities/report_status.dart';
import 'package:revita_app/features/reports/domain/entities/reports_page.dart';
import 'package:revita_app/features/reports/domain/usecases/cancel_material_report_usecase.dart';
import 'package:revita_app/features/reports/domain/usecases/get_material_reports_usecase.dart';
import 'package:revita_app/features/reports/domain/usecases/get_points_usecase.dart';
import 'package:revita_app/features/reports/presentation/widgets/reports_bottom_navigation.dart';

class ReportsListPage extends StatefulWidget {
  const ReportsListPage({
    required this.getReports,
    required this.cancelReport,
    required this.getPoints,
    required this.onLogout,
    super.key,
  });

  final GetMaterialReportsUseCase getReports;
  final CancelMaterialReportUseCase cancelReport;
  final GetPointsUseCase getPoints;
  final Future<void> Function() onLogout;

  @override
  State<ReportsListPage> createState() => _ReportsListPageState();
}

class _PointsDialog extends StatelessWidget {
  const _PointsDialog({required this.points});

  final PointsSummary points;

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Tus puntos'),
    content: Text(
      points.isFallback
          ? 'El servidor no devolvió saldo; mostrando 0 puntos por ahora.'
          : 'Tienes ${points.balance} puntos disponibles.',
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.of(context).pop(),
        child: const Text('Entendido'),
      ),
    ],
  );
}

class _ReportsListPageState extends State<ReportsListPage> {
  late Future<ReportsPage> _reportsFuture;
  ReportStatus? _statusFilter;
  int _page = 1;
  int _pointsBalance = 0;

  @override
  void initState() {
    super.initState();
    _reportsFuture = _loadReports();
    _loadPoints();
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
        child: FutureBuilder<ReportsPage>(
          future: _reportsFuture,
          builder: (context, snapshot) {
            if (snapshot.connectionState == ConnectionState.waiting) {
              return const Center(child: CircularProgressIndicator());
            }
            if (snapshot.hasError) {
              final error = snapshot.error;
              final errorMessage = error is Failure
                  ? error.message
                  : 'No pudimos cargar tus reportes.';
              return Center(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(errorMessage, textAlign: TextAlign.center),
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

            final reportsPage = snapshot.data!;
            final reports = reportsPage.items;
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
                    reportCount: reportsPage.total,
                    earnedPoints: _pointsBalance,
                  ),
                  const SizedBox(height: 22),
                  DropdownButtonFormField<ReportStatus?>(
                    initialValue: _statusFilter,
                    decoration: const InputDecoration(
                      labelText: 'Filtrar por estado',
                      prefixIcon: Icon(Icons.filter_list),
                    ),
                    items: [
                      const DropdownMenuItem<ReportStatus?>(
                        value: null,
                        child: Text('Todos los estados'),
                      ),
                      for (final status in ReportStatus.values)
                        DropdownMenuItem<ReportStatus?>(
                          value: status,
                          child: Text(status.label),
                        ),
                    ],
                    onChanged: (status) {
                      setState(() {
                        _statusFilter = status;
                        _page = 1;
                        _reportsFuture = _loadReports();
                      });
                    },
                  ),
                  const SizedBox(height: 18),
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
                        child: _ReportCard(
                          report: report,
                          onCancel: report.puedeCancelar
                              ? () => _cancelReport(report)
                              : null,
                        ),
                      ),
                  ],
                  if (reportsPage.total > reportsPage.limit)
                    Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          IconButton(
                            onPressed: reportsPage.hasPrevious
                                ? () => _changePage(_page - 1)
                                : null,
                            icon: const Icon(Icons.chevron_left),
                            tooltip: 'Página anterior',
                          ),
                          Text(
                            'Página ${reportsPage.page} de '
                            '${(reportsPage.total / reportsPage.limit).ceil()}',
                          ),
                          IconButton(
                            onPressed: reportsPage.hasNext
                                ? () => _changePage(_page + 1)
                                : null,
                            icon: const Icon(Icons.chevron_right),
                            tooltip: 'Página siguiente',
                          ),
                        ],
                      ),
                    ),
                ],
              ),
            );
          },
        ),
      ),
      bottomNavigationBar: ReportsBottomNavigation(
        selectedIndex: 1,
        onPointsSelected: _showPoints,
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
    await _loadPoints();
  }

  Future<void> _logout() async {
    String? logoutError;
    try {
      await widget.onLogout();
    } on Failure catch (failure) {
      logoutError = failure.message;
    }
    if (!mounted) return;
    context.read<LoginCubit>().logout();
    Navigator.of(context)
        .pushNamedAndRemoveUntil(AppRoutes.login, (_) => false);
    if (logoutError != null) _showMessage(logoutError);
  }

  Future<ReportsPage> _loadReports() =>
      widget.getReports(estado: _statusFilter, page: _page);

  void _changePage(int page) {
    setState(() {
      _page = page;
      _reportsFuture = _loadReports();
    });
  }

  Future<void> _loadPoints() async {
    try {
      final points = await widget.getPoints();
      if (mounted) setState(() => _pointsBalance = points.balance);
    } on Failure catch (failure) {
      if (mounted) _showMessage(failure.message);
    }
  }

  Future<void> _showPoints() async {
    try {
      final points = await widget.getPoints();
      if (!mounted) return;
      setState(() => _pointsBalance = points.balance);
      await showDialog<void>(
        context: context,
        builder: (context) => _PointsDialog(points: points),
      );
    } on Failure catch (failure) {
      if (mounted) _showMessage(failure.message);
    }
  }

  Future<void> _cancelReport(MaterialReport report) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Cancelar reporte'),
        content: const Text('¿Quieres cancelar este reporte pendiente?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text('Conservar'),
          ),
          TextButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: const Text('Cancelar reporte'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;

    try {
      await widget.cancelReport(report.id);
      if (mounted) _reload();
    } on Failure catch (failure) {
      if (mounted) _showMessage(failure.message);
    }
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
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
                  '$earnedPoints pts disponibles',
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
  const _ReportCard({required this.report, this.onCancel});

  final MaterialReport report;
  final VoidCallback? onCancel;

  @override
  Widget build(BuildContext context) {
    final statusColor = switch (report.estado) {
      ReportStatus.pendiente => const Color(0xFF9A6A14),
      ReportStatus.recogido => const Color(0xFF347841),
      ReportStatus.cancelado => const Color(0xFF68736A),
    };
    final statusBackground = switch (report.estado) {
      ReportStatus.pendiente => const Color(0xFFFFF3D9),
      ReportStatus.recogido => const Color(0xFFE9F3E7),
      ReportStatus.cancelado => const Color(0xFFEFF1EF),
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
          if (report.descripcion != null) ...[
            const SizedBox(height: 12),
            Text(
              report.descripcion!,
              style: const TextStyle(color: Color(0xFF68736A), fontSize: 13),
            ),
          ],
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
              if (onCancel != null)
                TextButton(
                  onPressed: onCancel,
                  child: const Text('Cancelar reporte'),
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
