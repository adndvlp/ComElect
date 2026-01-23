import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Registrar plugins
gsap.registerPlugin(ScrollTrigger);

export { gsap, useGSAP, ScrollTrigger };
