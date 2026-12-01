import { Trainee } from '../types/trainee';
import { TRAINEES } from '../data/trainees';
import { TRAINEE_PORTRAITS } from '../data/traineePortraits';
import { normalizeTraineeId } from '../utils/traineeHelpers';

export interface ITraineeRepository {
  getAllTrainees(): Promise<Trainee[]>;
  getTraineeById(id: string): Promise<Trainee | null>;
  searchTrainees(query: string): Promise<Trainee[]>;
  getPortraitUrl(portraitPath?: string): string;
}

export class StaticTraineeRepository implements ITraineeRepository {
  private trainees: Trainee[];
  private portraitsMap: Record<string, string>;

  constructor(traineesData = TRAINEES, portraitsData = TRAINEE_PORTRAITS) {
    this.trainees = traineesData;
    this.portraitsMap = portraitsData;
  }

  async getAllTrainees(): Promise<Trainee[]> {
    return [...this.trainees];
  }

  async getTraineeById(id: string): Promise<Trainee | null> {
    const normalized = normalizeTraineeId(id);
    const found = this.trainees.find((t) => t.id === normalized);
    return found ? { ...found } : null;
  }

  async searchTrainees(query: string): Promise<Trainee[]> {
    if (!query.trim()) return this.getAllTrainees();
    const q = query.toLowerCase().trim();
    return this.trainees.filter(
      (t) =>
        t.nameEn.toLowerCase().includes(q) ||
        t.nameJp.includes(q) ||
        t.id.toLowerCase().includes(q)
    );
  }

  getPortraitUrl(portraitPath?: string): string {
    if (!portraitPath) return '/images/trainees/default.jpg';
    const normalized = normalizeTraineeId(portraitPath);
    return this.portraitsMap[portraitPath] || this.portraitsMap[normalized] || portraitPath;
  }

  getAllTraineesSync(): Trainee[] {
    return this.trainees;
  }

  getTraineeByIdSync(id: string): Trainee | null {
    const normalized = normalizeTraineeId(id);
    return this.trainees.find((t) => t.id === normalized) || null;
  }
}

export const traineeRepository = new StaticTraineeRepository();
