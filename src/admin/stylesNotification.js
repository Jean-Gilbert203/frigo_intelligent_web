import { Bell, Clock, DoorOpen, Info, Package, ShoppingCart, Thermometer } from 'lucide-react';

export const STYLES = {
  PORTE_OUVERTE: { icone: DoorOpen, couleur: 'bg-amber-100 text-amber-700' },
  PEREMPTION: { icone: Clock, couleur: 'bg-orange-100 text-orange-700' },
  STOCK_FAIBLE: { icone: Package, couleur: 'bg-amber-100 text-amber-700' },
  RUPTURE_STOCK: { icone: Package, couleur: 'bg-red-100 text-red-700' },
  TEMPERATURE: { icone: Thermometer, couleur: 'bg-sky-100 text-sky-700' },
  RAPPEL_COURSES: { icone: ShoppingCart, couleur: 'bg-emerald-100 text-emerald-700' },
  INFORMATION: { icone: Info, couleur: 'bg-slate-100 text-slate-700' },
  RESUME: { icone: Bell, couleur: 'bg-sky-100 text-sky-700' },
};