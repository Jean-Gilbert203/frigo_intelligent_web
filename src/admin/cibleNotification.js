// Où mène une notification quand on la touche (null : pas de page cible)
export function cibleNotification(notification) {
  switch (notification.type) {
    case 'PORTE_OUVERTE':
    case 'TEMPERATURE':
      return '/admin';
    case 'PEREMPTION':
      return notification.idAliment ? `/admin/aliments/${notification.idAliment}` : '/admin';
    case 'STOCK_FAIBLE':
    case 'RUPTURE_STOCK':
      return notification.idAliment
        ? `/admin/courses?aliment=${notification.idAliment}`
        : '/admin/courses';
    case 'RAPPEL_COURSES':
      return '/admin/courses';
    default:
      return null;
  }
}