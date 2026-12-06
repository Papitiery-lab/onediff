"use client";

import dynamic from "next/dynamic";

/**
 * The site's motion (motion-layer.tsx), loaded once the page is shown: GSAP and ScrollTrigger
 * (about 45 KB compressed) no longer hold up the first display, on phones above all.
 */
export const MotionLayer = dynamic(() => import("./motion-layer").then((m) => m.MotionLayer), { ssr: false });
