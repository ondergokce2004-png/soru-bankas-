import {
  BookOpen,
  Calculator,
  FlaskConical,
  Globe,
  Landmark,
  Languages,
} from 'lucide-react';
import { SubjectIconKey } from '@/lib/types';

interface SubjectIconProps {
  iconKey: SubjectIconKey;
  className?: string;
}

export default function SubjectIcon({
  iconKey,
  className = 'w-6 h-6',
}: SubjectIconProps) {
  switch (iconKey) {
    case 'calculator':
      return <Calculator className={className} strokeWidth={1.8} aria-hidden="true" />;
    case 'flask':
      return <FlaskConical className={className} strokeWidth={1.8} aria-hidden="true" />;
    case 'book-open':
      return <BookOpen className={className} strokeWidth={1.8} aria-hidden="true" />;
    case 'globe':
      return <Globe className={className} strokeWidth={1.8} aria-hidden="true" />;
    case 'languages':
      return <Languages className={className} strokeWidth={1.8} aria-hidden="true" />;
    case 'landmark':
      return <Landmark className={className} strokeWidth={1.8} aria-hidden="true" />;
  }
}
