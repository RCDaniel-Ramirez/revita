import 'package:material_ui/material_ui.dart';
import 'package:revita_app/app/app_colors.dart';
import 'package:revita_app/app/router.dart';
import 'package:revita_app/features/reports/domain/entities/material_report.dart';
import 'package:revita_app/features/reports/domain/usecases/create_material_report_usecase.dart';
import 'package:revita_app/features/reports/domain/usecases/get_material_reports_usecase.dart';
import 'package:revita_app/features/reports/presentation/widgets/reports_bottom_navigation.dart';

class NewReportPage extends StatefulWidget {
  const NewReportPage({
    required this.createReport,
    required this.getReports,
    super.key,
  });

  final CreateMaterialReportUseCase createReport;
  final GetMaterialReportsUseCase getReports;

  @override
  State<NewReportPage> createState() => _NewReportPageState();
}

class _NewReportPageState extends State<NewReportPage> {
  static const _materials = ['Plástico', 'Vidrio', 'Cartón', 'Metal'];

  final _formKey = GlobalKey<FormState>();
  final _neighborhoodController = TextEditingController(text: 'Barrio Centro');
  String? _selectedMaterial = 'Plástico';
  double _latitude = 4.7110;
  double _longitude = -74.0721;
  bool _isSubmitting = false;
  int _earnedPoints = 0;

  @override
  void dispose() {
    _neighborhoodController.dispose();
    super.dispose();
  }

  @override
  void initState() {
    super.initState();
    _loadEarnedPoints();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 24),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        'Nuevo reporte',
                        style: Theme.of(context).textTheme.headlineSmall
                            ?.copyWith(
                              color: ReVitaColors.ink,
                              fontWeight: FontWeight.w700,
                              letterSpacing: -0.5,
                            ),
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 16,
                        vertical: 10,
                      ),
                      decoration: BoxDecoration(
                        color: ReVitaColors.lime,
                        borderRadius: BorderRadius.circular(99),
                      ),
                      child: const Text(
                        '120 pts',
                        style: TextStyle(
                          color: ReVitaColors.ink,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 20),
                _PhotoPlaceholder(
                  onTap: () {
                    ScaffoldMessenger.of(context)
                      ..hideCurrentSnackBar()
                      ..showSnackBar(
                        const SnackBar(
                          content: Text(
                            'La captura de foto estará disponible próximamente. Puedes enviar el reporte sin foto.',
                          ),
                        ),
                      );
                  },
                ),
                const SizedBox(height: 24),
                const Text(
                  '¿Qué material es?',
                  style: TextStyle(
                    color: ReVitaColors.ink,
                    fontSize: 16,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 10,
                  runSpacing: 10,
                  children: [
                    for (final material in _materials)
                      ChoiceChip(
                        label: Text(material),
                        selected: _selectedMaterial == material,
                        onSelected: (_) =>
                            setState(() => _selectedMaterial = material),
                        selectedColor: const Color(0xFF347C3C),
                        backgroundColor: Colors.white,
                        labelStyle: TextStyle(
                          color: _selectedMaterial == material
                              ? Colors.white
                              : ReVitaColors.ink,
                          fontWeight: FontWeight.w600,
                        ),
                        side: BorderSide(
                          color: _selectedMaterial == material
                              ? const Color(0xFF347C3C)
                              : const Color(0xFFD7DED5),
                        ),
                        shape: const StadiumBorder(),
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 7,
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 22),
                const Text(
                  'Barrio',
                  style: TextStyle(
                    color: ReVitaColors.ink,
                    fontSize: 15,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 8),
                TextFormField(
                  controller: _neighborhoodController,
                  textCapitalization: TextCapitalization.words,
                  decoration: const InputDecoration(
                    hintText: 'Ej. Barrio Centro',
                    prefixIcon: Icon(Icons.location_city_outlined),
                  ),
                  validator: (value) => value == null || value.trim().isEmpty
                      ? 'Ingresa el barrio del reporte.'
                      : null,
                ),
                const SizedBox(height: 16),
                _LocationCard(
                  latitude: _latitude,
                  longitude: _longitude,
                  onEdit: _editLocation,
                ),
                const SizedBox(height: 14),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFF5DC),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: const Color(0xFFF5EBCF)),
                  ),
                  child: const Text(
                    'Ganas puntos cuando el gestor recoja y pese tu material.',
                    style: TextStyle(
                      color: Color(0xFF65562F),
                      fontSize: 13,
                      height: 1.35,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
      bottomNavigationBar: SafeArea(
        top: false,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 10, 20, 10),
              child: Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: _isSubmitting ? null : _cancel,
                      style: OutlinedButton.styleFrom(
                        foregroundColor: const Color(0xFF526056),
                        side: const BorderSide(color: Color(0xFFD7DED5)),
                        minimumSize: const Size.fromHeight(54),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                      child: const Text('Cancelar'),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: SizedBox(
                      height: 54,
                      child: ElevatedButton(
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
                            : const Text('Enviar reporte'),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            ReportsBottomNavigation(
              selectedIndex: 0,
              totalPoints: _earnedPoints,
              onDestinationSelected: (index) {
                if (index == 1) _returnToReports();
              },
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _editLocation() async {
    final latitudeController = TextEditingController(
      text: _latitude.toStringAsFixed(4),
    );
    final longitudeController = TextEditingController(
      text: _longitude.toStringAsFixed(4),
    );
    try {
      final location = await showDialog<(double, double)>(
        context: context,
        builder: (dialogContext) {
          String? errorMessage;
          return StatefulBuilder(
            builder: (context, setDialogState) => AlertDialog(
              title: const Text('Editar ubicación'),
              content: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  TextField(
                    controller: latitudeController,
                    keyboardType: const TextInputType.numberWithOptions(
                      decimal: true,
                      signed: true,
                    ),
                    decoration: const InputDecoration(labelText: 'Latitud'),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: longitudeController,
                    keyboardType: const TextInputType.numberWithOptions(
                      decimal: true,
                      signed: true,
                    ),
                    decoration: const InputDecoration(labelText: 'Longitud'),
                  ),
                  if (errorMessage != null) ...[
                    const SizedBox(height: 8),
                    Text(
                      errorMessage!,
                      style: const TextStyle(color: Color(0xFFB3261E)),
                    ),
                  ],
                ],
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.of(dialogContext).pop(),
                  child: const Text('Cancelar'),
                ),
                ElevatedButton(
                  onPressed: () {
                    final latitude = _parseCoordinate(latitudeController.text);
                    final longitude = _parseCoordinate(
                      longitudeController.text,
                    );
                    if (latitude == null ||
                        longitude == null ||
                        latitude < -90 ||
                        latitude > 90 ||
                        longitude < -180 ||
                        longitude > 180) {
                      setDialogState(
                        () => errorMessage = 'Ingresa coordenadas válidas.',
                      );
                      return;
                    }
                    Navigator.of(dialogContext).pop((latitude, longitude));
                  },
                  child: const Text('Guardar'),
                ),
              ],
            ),
          );
        },
      );
      if (location != null && mounted) {
        setState(() {
          _latitude = location.$1;
          _longitude = location.$2;
        });
      }
    } finally {
      latitudeController.dispose();
      longitudeController.dispose();
    }
  }

  Future<void> _loadEarnedPoints() async {
    final reports = await widget.getReports();
    if (!mounted) return;
    setState(() {
      _earnedPoints = reports.fold<int>(
        0,
        (total, report) => total + report.puntosGanados,
      );
    });
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    final material = _selectedMaterial;
    if (material == null) return;

    setState(() => _isSubmitting = true);
    try {
      await widget.createReport(
        MaterialReport(
          id: 'report-${DateTime.now().microsecondsSinceEpoch}',
          material: material,
          barrio: _neighborhoodController.text.trim(),
          lat: _latitude,
          lng: _longitude,
          estado: ReportStatus.pendiente,
          puntos: 120,
          fecha: DateTime.now(),
        ),
      );
      if (mounted) _returnToReports();
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  void _returnToReports() {
    Navigator.of(context)
        .pushNamedAndRemoveUntil(AppRoutes.reports, (_) => false);
  }

  void _cancel() {
    final navigator = Navigator.of(context);
    if (navigator.canPop()) {
      navigator.pop();
      return;
    }
    navigator.pushNamedAndRemoveUntil(AppRoutes.reports, (_) => false);
  }

  static double? _parseCoordinate(String value) =>
      double.tryParse(value.trim().replaceAll(',', '.'));
}

class _PhotoPlaceholder extends StatelessWidget {
  const _PhotoPlaceholder({required this.onTap});

  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: const Color(0xFFEAF4E8),
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(18),
        child: Container(
          width: double.infinity,
          height: 176,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: const Color(0xFF4B8750), width: 1.5),
          ),
          child: const Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                Icons.photo_camera_outlined,
                size: 42,
                color: Color(0xFF347C3C),
              ),
              SizedBox(height: 10),
              Text(
                'Tomar foto del material',
                style: TextStyle(
                  color: Color(0xFF286832),
                  fontSize: 16,
                  fontWeight: FontWeight.w700,
                ),
              ),
              SizedBox(height: 4),
              Text(
                'Opcional',
                style: TextStyle(color: Color(0xFF68736A), fontSize: 12),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _LocationCard extends StatelessWidget {
  const _LocationCard({
    required this.latitude,
    required this.longitude,
    required this.onEdit,
  });

  final double latitude;
  final double longitude;
  final VoidCallback onEdit;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(14, 12, 6, 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE0E6DD)),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.location_on_outlined,
            color: Color(0xFF347C3C),
            size: 26,
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Ubicación detectada por GPS',
                  style: TextStyle(
                    color: ReVitaColors.ink,
                    fontWeight: FontWeight.w700,
                    fontSize: 13,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  '${latitude.toStringAsFixed(4)}, ${longitude.toStringAsFixed(4)}',
                  style: const TextStyle(
                    color: Color(0xFF68736A),
                    fontSize: 13,
                  ),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: onEdit,
            tooltip: 'Editar ubicación',
            icon: const Icon(Icons.edit_outlined, size: 19),
            color: const Color(0xFF4B8750),
          ),
        ],
      ),
    );
  }
}
