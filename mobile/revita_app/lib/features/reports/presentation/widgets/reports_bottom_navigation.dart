import 'package:material_ui/material_ui.dart';

class ReportsBottomNavigation extends StatelessWidget {
  const ReportsBottomNavigation({
    required this.selectedIndex,
    required this.totalPoints,
    required this.onDestinationSelected,
    super.key,
  });

  final int selectedIndex;
  final int totalPoints;
  final ValueChanged<int> onDestinationSelected;

  @override
  Widget build(BuildContext context) {
    return NavigationBar(
      selectedIndex: selectedIndex,
      backgroundColor: Colors.white,
      indicatorColor: const Color(0xFFEAF5D9),
      onDestinationSelected: (index) {
        if (index == 2) {
          showDialog<void>(
            context: context,
            builder: (context) => AlertDialog(
              title: const Text('Tus puntos'),
              content: Text(
                'Tienes $totalPoints puntos ganados por tus reportes recolectados.',
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.of(context).pop(),
                  child: const Text('Entendido'),
                ),
              ],
            ),
          );
          return;
        }
        onDestinationSelected(index);
      },
      destinations: const [
        NavigationDestination(
          icon: Icon(Icons.add_circle_outline),
          selectedIcon: Icon(Icons.add_circle),
          label: 'Reportar',
        ),
        NavigationDestination(
          icon: Icon(Icons.list_alt_outlined),
          selectedIcon: Icon(Icons.list_alt),
          label: 'Mis reportes',
        ),
        NavigationDestination(
          icon: Icon(Icons.star_border_rounded),
          selectedIcon: Icon(Icons.star_rounded),
          label: 'Puntos',
        ),
      ],
    );
  }
}
