"use client";

import React, { useState } from "react";
import Image, { ImageProps } from "next/image";

interface ClinicalImageProps extends Omit<ImageProps, "onError"> {
  fallbackSrc?: string;
}

export function ClinicalImage({
  src,
  alt,
  fallbackSrc = "/images/fhir-interoperability.svg",
  ...props
}: ClinicalImageProps) {
  const [imgSrc, setImgSrc] = useState(src);

  return (
    <Image
      {...props}
      src={imgSrc}
      alt={alt}
      onError={() => {
        if (imgSrc !== fallbackSrc) {
          setImgSrc(fallbackSrc);
        }
      }}
    />
  );
}
