import React from 'react';
import {
  ArrowLeftRight,
  Home,
  Landmark,
  Plus,
  User,
} from 'lucide-react-native';

interface IconProps {
  color: string;
  size?: number;
  focused?: boolean;
}

export function HomeIcon({ color, size = 21, focused = false }: IconProps) {
  return (
    <Home
      color={color}
      size={size}
      strokeWidth={focused ? 2.25 : 1.75}
    />
  );
}

export function TxnsIcon({ color, size = 21, focused = false }: IconProps) {
  return (
    <ArrowLeftRight
      color={color}
      size={size}
      strokeWidth={focused ? 2.25 : 1.75}
    />
  );
}

export function SummaryIcon({ color, size = 21, focused = false }: IconProps) {
  return (
    <Landmark
      color={color}
      size={size}
      strokeWidth={focused ? 2.25 : 1.75}
    />
  );
}

export function MoreIcon({ color, size = 21, focused = false }: IconProps) {
  return (
    <User
      color={color}
      size={size}
      strokeWidth={focused ? 2.25 : 1.75}
    />
  );
}

export function AddPlusIcon({ color, size = 22 }: { color: string; size?: number }) {
  return <Plus color={color} size={size} strokeWidth={2.4} />;
}
