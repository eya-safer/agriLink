import { useState } from "react";
import { Sprout } from "lucide-react";

export default function ImageWithFallback({ src, alt = "", className = "" }) {
  const [failed, setFailed] = useState(false);
  if (failed || !src) return <div className={`image-fallback ${className}`} aria-label={alt}><Sprout size={24} /></div>;
  return <img className={className} src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />;
}
