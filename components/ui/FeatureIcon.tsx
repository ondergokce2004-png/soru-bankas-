import {
  BarChart3,
  BrainCircuit,
  ClipboardList,
  Layers,
} from 'lucide-react';
import { FeatureItem } from '@/lib/types';

interface FeatureIconProps {
  iconKey: FeatureItem['iconKey'];
  className?: string;
}

export default function FeatureIcon({
  iconKey,
  className = 'w-5 h-5',
}: FeatureIconProps) {
  switch (iconKey) {
    case 'layers':
      return <Layers className={className} strokeWidth={1.8} aria-hidden="true" />;
    case 'sparkles':
      return <BrainCircuit className={className} strokeWidth={1.8} aria-hidden="true" />;
    case 'chart':
      return <BarChart3 className={className} strokeWidth={1.8} aria-hidden="true" />;
    case 'clipboard':
      return <ClipboardList className={className} strokeWidth={1.8} aria-hidden="true" />;
  }
}
