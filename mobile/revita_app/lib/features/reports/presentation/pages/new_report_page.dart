import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:geolocator/geolocator.dart';
import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';
import 'package:revita_app/app/app_colors.dart';
import 'package:revita_app/app/router.dart';
import 'package:revita_app/core/error/failure.dart';
import 'package:revita_app/features/reports/domain/entities/create_material_report.dart';
import 'package:revita_app/features/reports/domain/entities/material_option.dart';
import 'package:revita_app/features/reports/domain/entities/points_summary.dart';
import 'package:revita_app/features/reports/domain/usecases/create_material_report_usecase.dart';
import 'package:revita_app/features/reports/domain/usecases/get_materials_usecase.dart';
import 'package:revita_app/features/reports/domain/usecases/get_points_usecase.dart';
import 'package:revita_app/features/reports/presentation/widgets/reports_bottom_navigation.dart';

class NewReportPage extends StatefulWidget {
  const NewReportPage({
    required this.createReport,
    required this.getMaterials,
    required this.getPoints,
    super.key,
  });

  final CreateMaterialReportUseCase createReport;
  final GetMaterialsUseCase getMaterials;
  final GetPointsUseCase getPoints;

  @override
  State<NewReportPage> createState() => _NewReportPageState();
}

class _NewReportPageState extends State<NewReportPage> {
  final _formKey = GlobalKey<FormState>();
  final _descriptionController = TextEditingController();
  final _addressController = TextEditingController();
  final _imagePicker = ImagePicker();
  static final _geocoder = Dio(
    BaseOptions(
      connectTimeout: const Duration(seconds: 3),
      receiveTimeout: const Duration(seconds: 3),
    ),
  );
  late Future<List<MaterialOption>> _materialsFuture;
  int? _selectedMaterialId;
  Uint8List? _photoBytes;
  String? _photoFileName;
  double? _latitude;
  double? _longitude;
  String? _autoResolvedAddress;
  bool _isSubmitting = false;
  bool _isLocating = false;
  int _pointsBalance = 0;

  @override
  void initState() {
    super.initState();
    _materialsFuture = widget.getMaterials();
    _loadPoints();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _captureLocation();
    });
  }

  @override
  void dispose() {
    _descriptionController.dispose();
    _addressController.dispose();
    super.dispose();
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
                      child: Text(
                        '$_pointsBalance pts',
                        style: const TextStyle(
                          color: ReVitaColors.ink,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 20),
                _PhotoCard(photoBytes: _photoBytes, onTap: _pickImage),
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
                _buildMaterialSelector(),
                const SizedBox(height: 22),
                const Text(
                  'Descripción (opcional)',
                  style: TextStyle(
                    color: ReVitaColors.ink,
                    fontSize: 15,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 8),
                TextFormField(
                  controller: _descriptionController,
                  maxLength: 500,
                  maxLines: 3,
                  textCapitalization: TextCapitalization.sentences,
                  decoration: const InputDecoration(
                    hintText: 'Agrega detalles del material',
                    prefixIcon: Icon(Icons.notes_outlined),
                    alignLabelWithHint: true,
                  ),
                ),
                const SizedBox(height: 8),
                _LocationCard(
                  latitude: _latitude,
                  longitude: _longitude,
                  isLocating: _isLocating,
                  onLocate: _captureLocation,
                  onEdit: _editLocation,
                ),
                const SizedBox(height: 10),
                TextFormField(
                  controller: _addressController,
                  maxLength: 200,
                  maxLines: 2,
                  textCapitalization: TextCapitalization.sentences,
                  decoration: const InputDecoration(
                    labelText: 'Dirección (opcional)',
                    hintText: 'Escribe una dirección o referencia',
                    prefixIcon: Icon(Icons.home_outlined),
                    alignLabelWithHint: true,
                  ),
                  onChanged: (value) {
                    if (value.trim() != _autoResolvedAddress) {
                      _autoResolvedAddress = null;
                    }
                  },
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
              onPointsSelected: _showPoints,
              onDestinationSelected: (index) {
                if (index == 1) _returnToReports();
              },
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildMaterialSelector() => FutureBuilder<List<MaterialOption>>(
    future: _materialsFuture,
    builder: (context, snapshot) {
      if (snapshot.connectionState == ConnectionState.waiting) {
        return const Center(child: CircularProgressIndicator());
      }
      if (snapshot.hasError) {
        final error = snapshot.error;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              error is Failure
                  ? error.message
                  : 'No pudimos cargar los materiales.',
            ),
            TextButton.icon(
              onPressed: () {
                setState(() => _materialsFuture = widget.getMaterials());
              },
              icon: const Icon(Icons.refresh),
              label: const Text('Intentar de nuevo'),
            ),
          ],
        );
      }

      final materials = snapshot.data ?? const <MaterialOption>[];
      if (materials.isEmpty) {
        return const Text('No hay materiales activos disponibles.');
      }
      final selectedId = _selectedMaterialId ?? materials.first.id;
      return Wrap(
        spacing: 10,
        runSpacing: 10,
        children: [
          for (final material in materials)
            ChoiceChip(
              label: Text(
                '${material.nombre} · ${material.puntosPorKilo} pts/kg',
              ),
              selected: selectedId == material.id,
              onSelected: (_) =>
                  setState(() => _selectedMaterialId = material.id),
              selectedColor: const Color(0xFF347C3C),
              backgroundColor: Colors.white,
              labelStyle: TextStyle(
                color: selectedId == material.id
                    ? Colors.white
                    : ReVitaColors.ink,
                fontWeight: FontWeight.w600,
              ),
              side: BorderSide(
                color: selectedId == material.id
                    ? const Color(0xFF347C3C)
                    : const Color(0xFFD7DED5),
              ),
              shape: const StadiumBorder(),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
            ),
        ],
      );
    },
  );

  Future<void> _pickImage() async {
    final source = await showModalBottomSheet<ImageSource>(
      context: context,
      builder: (context) => SafeArea(
        child: Wrap(
          children: [
            ListTile(
              leading: const Icon(Icons.photo_camera_outlined),
              title: const Text('Tomar fotografía'),
              onTap: () => Navigator.of(context).pop(ImageSource.camera),
            ),
            ListTile(
              leading: const Icon(Icons.photo_library_outlined),
              title: const Text('Elegir de la galería'),
              onTap: () => Navigator.of(context).pop(ImageSource.gallery),
            ),
          ],
        ),
      ),
    );
    if (source == null) return;

    try {
      final photo = await _imagePicker.pickImage(
        source: source,
        imageQuality: 85,
      );
      if (photo == null) return;
      final bytes = await photo.readAsBytes();
      if (bytes.isEmpty) {
        _showMessage('No se pudo leer la fotografía seleccionada.');
        return;
      }
      if (!mounted) return;
      setState(() {
        _photoBytes = bytes;
        _photoFileName = photo.name.isEmpty ? 'foto.jpg' : photo.name;
      });
    } on PlatformException {
      if (mounted) {
        _showMessage('No se pudo abrir la cámara o galería.');
      }
    } on Exception {
      if (mounted) {
        _showMessage('No se pudo leer la fotografía seleccionada.');
      }
    }
  }

  Future<void> _captureLocation() async {
    setState(() => _isLocating = true);
    try {
      if (!await Geolocator.isLocationServiceEnabled()) {
        throw const Failure('Activa los servicios de ubicación para usar GPS.');
      }
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied ||
          permission == LocationPermission.deniedForever) {
        throw const Failure(
          'No se concedió permiso para acceder a la ubicación.',
        );
      }
      final position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
        ),
      );
      if (!mounted) return;
      setState(() {
        _latitude = position.latitude;
        _longitude = position.longitude;
      });
      if (_addressController.text.trim() == _autoResolvedAddress) {
        _addressController.clear();
      }
      _autoResolvedAddress = null;
      await _resolveAddress(position.latitude, position.longitude);
    } on Failure catch (failure) {
      if (mounted) _showMessage(failure.message);
    } on Exception {
      if (mounted) {
        _showMessage('No fue posible obtener la ubicación actual.');
      }
    } finally {
      if (mounted) setState(() => _isLocating = false);
    }
  }

  Future<void> _resolveAddress(double latitude, double longitude) async {
    try {
      final response = await _geocoder.get<dynamic>(
        'https://nominatim.openstreetmap.org/reverse',
        queryParameters: {
          'format': 'jsonv2',
          'lat': latitude,
          'lon': longitude,
          'zoom': 18,
          'addressdetails': 1,
        },
        options: Options(
          headers: {'User-Agent': 'revita_app/1.0.0', 'Accept-Language': 'es'},
        ),
      );
      final data = response.data;
      if (data is! Map) return;
      final address = data['address'];
      if (!mounted ||
          address is! Map ||
          _latitude != latitude ||
          _longitude != longitude) {
        return;
      }
      final street =
          [
            address['road'],
            address['pedestrian'],
            address['residential'],
            address['path'],
          ].whereType<String>().firstWhere(
            (value) => value.trim().isNotEmpty,
            orElse: () => '',
          );
      final houseNumber = address['house_number'];
      final parts = <String>[
        if (street.isNotEmpty)
          [street, if (houseNumber is String) houseNumber].join(' '),
        for (final key in [
          'neighbourhood',
          'suburb',
          'city',
          'town',
          'village',
        ])
          if (address[key] is String) address[key] as String,
      ];
      final resolvedAddress = parts
          .map((part) => part.trim())
          .where((part) => part.isNotEmpty)
          .toSet()
          .join(', ');
      if (resolvedAddress.isEmpty ||
          (_addressController.text.trim().isNotEmpty &&
              _addressController.text.trim() != _autoResolvedAddress)) {
        return;
      }
      _addressController.text = resolvedAddress.length > 200
          ? resolvedAddress.substring(0, 200)
          : resolvedAddress;
      _autoResolvedAddress = _addressController.text;
    } on DioException {
      // Reverse geocoding is best-effort; coordinates and manual entry remain available.
    }
  }

  Future<void> _editLocation() async {
    final latitudeController = TextEditingController(
      text: _latitude?.toStringAsFixed(6) ?? '',
    );
    final longitudeController = TextEditingController(
      text: _longitude?.toStringAsFixed(6) ?? '',
    );
    try {
      final location = await showDialog<(double?, double?)>(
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
                TextButton(
                  onPressed: () =>
                      Navigator.of(dialogContext).pop((null, null)),
                  child: const Text('Quitar ubicación'),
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

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    final photoBytes = _photoBytes;
    final photoFileName = _photoFileName;
    if (photoBytes == null || photoFileName == null) {
      _showMessage('Agrega una fotografía del material para continuar.');
      return;
    }
    setState(() => _isSubmitting = true);
    try {
      final materials = await _materialsFuture;
      if (!mounted) return;
      if (materials.isEmpty) {
        throw const Failure('No hay materiales activos disponibles.');
      }
      final materialId = _selectedMaterialId ?? materials.first.id;
      await widget.createReport(
        CreateMaterialReport(
          materialId: materialId,
          photoBytes: photoBytes,
          photoFileName: photoFileName,
          descripcion: _descriptionController.text.trim().isEmpty
              ? null
              : _descriptionController.text.trim(),
          direccion: _addressController.text.trim().isEmpty
              ? null
              : _addressController.text.trim(),
          latitud: _latitude,
          longitud: _longitude,
        ),
      );
      if (mounted) _returnToReports();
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

class _PhotoCard extends StatelessWidget {
  const _PhotoCard({required this.photoBytes, required this.onTap});

  final Uint8List? photoBytes;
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
          clipBehavior: Clip.antiAlias,
          child: photoBytes == null
              ? const Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(
                      Icons.photo_camera_outlined,
                      size: 42,
                      color: Color(0xFF347C3C),
                    ),
                    SizedBox(height: 10),
                    Text(
                      'Agregar foto del material',
                      style: TextStyle(
                        color: Color(0xFF286832),
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    SizedBox(height: 4),
                    Text(
                      'Obligatoria para enviar el reporte',
                      style: TextStyle(color: Color(0xFF68736A), fontSize: 12),
                    ),
                  ],
                )
              : Stack(
                  fit: StackFit.expand,
                  children: [
                    Image.memory(photoBytes!, fit: BoxFit.cover),
                    Align(
                      alignment: Alignment.bottomCenter,
                      child: Container(
                        width: double.infinity,
                        padding: const EdgeInsets.symmetric(vertical: 9),
                        color: Colors.black54,
                        child: const Text(
                          'Toca para cambiar la fotografía',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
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
    required this.isLocating,
    required this.onLocate,
    required this.onEdit,
  });

  final double? latitude;
  final double? longitude;
  final bool isLocating;
  final VoidCallback onLocate;
  final VoidCallback onEdit;

  @override
  Widget build(BuildContext context) {
    final hasCoordinates = latitude != null && longitude != null;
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
                Text(
                  hasCoordinates
                      ? 'Ubicación del reporte'
                      : 'Ubicación opcional',
                  style: const TextStyle(
                    color: ReVitaColors.ink,
                    fontWeight: FontWeight.w700,
                    fontSize: 13,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  hasCoordinates
                      ? '${latitude!.toStringAsFixed(4)}, '
                            '${longitude!.toStringAsFixed(4)}'
                      : 'Captura GPS o agrega coordenadas',
                  style: const TextStyle(
                    color: Color(0xFF68736A),
                    fontSize: 12,
                  ),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: isLocating ? null : onLocate,
            tooltip: 'Usar GPS',
            icon: isLocating
                ? const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.my_location_outlined, size: 19),
            color: const Color(0xFF4B8750),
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
