import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Registro único de GSAP (SRP): ningún módulo registra plugins por su cuenta. */
gsap.registerPlugin(ScrollTrigger);
export { gsap, ScrollTrigger };
