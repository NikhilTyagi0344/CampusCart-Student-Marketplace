import {
  BookOpen,
  BookMarked,
  Calculator,
  Laptop,
  Smartphone,
  Headphones,
  Cpu,
  Keyboard,
  LampDesk,
  Armchair,
  Bike,
  Trophy,
  PenTool,
  FlaskConical,
  Package,
} from 'lucide-react';

export const CATEGORY_ICON_MAP = {
  BookOpen,
  BookMarked,
  Calculator,
  Laptop,
  Smartphone,
  Headphones,
  Cpu,
  Keyboard,
  LampDesk,
  Armchair,
  Bike,
  Trophy,
  PenTool,
  FlaskConical,
  Package,
};

export function getCategoryIcon(iconName) {
  return CATEGORY_ICON_MAP[iconName] || Package;
}

export const PRODUCT_CONDITIONS = ['Brand New', 'Like New', 'Good', 'Fair', 'Used'];

export const CAMPUS_PICKUP_LOCATIONS = [
  'Main Library Steps',
  'Student Activity Center (SAC)',
  'Academic Block A Lobby',
  'Hostel Gate 1 (Boys Hostel)',
  'Hostel Gate 2 (Girls Hostel)',
  'Central Cafeteria Courtyard',
  'Engineering Workshop Plaza',
  'Sports Complex Entrance',
];

export const ENGINEERING_BRANCHES = [
  'Computer Science & Engineering',
  'Information Technology',
  'Electronics & Communication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Chemical Engineering',
  'Biotechnology',
];

export const ACADEMIC_YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate'];
