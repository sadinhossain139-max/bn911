"use client";

import * as React from "react";

export interface AssetImageProps {
  src?: string | null;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  eager?: boolean;
  fallback: React.ReactNode;
}

export function AssetImage({
  src,
  alt,
  width,
  height,
  className,
  eager = false,
  fallback,
}: AssetImageProps) {
  const [ready, setReady] = React.useState(eager && Boolean(src));
  const [errored, setErrored] = React.useState(false);

  React.useEffect(() => {
    setErrored(false);
    if (!src) {
      setReady(false);
      return;
    }

    if (eager) {
      setReady(true);
      return;
    }

    let cancelled = false;
    setReady(false);

    const probe = new window.Image();
    probe.onload = () => {
      if (!cancelled) setReady(true);
    };
    probe.onerror = () => {
      if (!cancelled) setReady(false);
    };
    probe.src = src;

    return () => {
      cancelled = true;
    };
  }, [src, eager]);

  if (!src || errored || !ready) {
    return <>{fallback}</>;
  }

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onError={() => {
          setErrored(true);
          setReady(false);
        }}
        className={className}
      />
    </>
  );
}
