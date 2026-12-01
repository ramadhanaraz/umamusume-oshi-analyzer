import { Trainee } from '../types/trainee';
import rawTrainees from './trainees.json';

export const TRAINEES: Trainee[] = (rawTrainees as Trainee[]).map((t) => ({
  ...t,
  image: t.raceImage || t.image,
}));