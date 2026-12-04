/*
 * The fictional test of the "Lire les chiffres de la santé" installation (Salle 3 / Aile des
 * Chiffres). One definition shared by the interactive panel and the 3D dot wall; every derived
 * number comes from `naturalFrequencies` in the engine package.
 */

export const POPULATION = 1000;
export const SENSITIVITY = 0.9;
export const FALSE_POSITIVE_RATE = 0.09;
export const PREVALENCES = [0.01, 0.05, 0.1, 0.2] as const;
export const DEFAULT_PREVALENCE = 0.01;
