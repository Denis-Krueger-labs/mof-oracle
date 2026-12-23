import raw from './species.json';

export type FactMode = 'moth' | 'computing';
export type Shape = 'noctuid' | 'hawk' | 'tiger' | 'geom' | 'saturn' | 'silk' | 'moon' | 'comet' | 'atlas' | 'witch' | 'swallow' | 'leaf' | 'micro' | 'burnet';
export interface Source { label: string; url: string }
export interface Fact { title: string; text: string; sources: Source[] }
export interface Species {
  id: number;
  name: string;
  latin: string;
  shape: Shape;
  colors: [string, string, string, string];
  pattern: string;
  ref: string;
  facts: Record<FactMode, Fact>;
}
export const SPECIES = raw as Species[];
export const getSpecies = (id: number): Species => {
  const species = SPECIES[id - 1];
  if (!species || species.id !== id) throw new RangeError('Unknown species: ' + id);
  return species;
};
