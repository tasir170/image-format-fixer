import {
  FileImage,
  FileText,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Minimize2,
  ShieldOff,
  Smartphone,
  Sparkles,
  Zap,
} from 'lucide-react';
import { ToolId } from '../data/tools';

export function ToolIcon({ toolId, className = 'w-5 h-5' }: { toolId: ToolId; className?: string }) {
  switch (toolId) {
    case 'heic-to-jpg':
      return <Smartphone className={className} aria-hidden="true" />;
    case 'heic-to-png':
      return <ImageIcon className={className} aria-hidden="true" />;
    case 'webp-to-jpg':
      return <FileImage className={className} aria-hidden="true" />;
    case 'webp-to-png':
      return <Layers className={className} aria-hidden="true" />;
    case 'avif-to-jpg':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'jpg-to-webp':
      return <Zap className={className} aria-hidden="true" />;
    case 'png-to-webp':
      return <Zap className={className} aria-hidden="true" />;
    case 'compress-image':
      return <Minimize2 className={className} aria-hidden="true" />;
    case 'resize-image':
      return <Maximize2 className={className} aria-hidden="true" />;
    case 'remove-exif':
      return <ShieldOff className={className} aria-hidden="true" />;
    case 'images-to-pdf':
      return <FileText className={className} aria-hidden="true" />;
  }
}
