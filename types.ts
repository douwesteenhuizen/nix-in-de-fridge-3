export interface Ingredient {
  name: string;
  amount?: string;
  isAvailable: boolean; // True if spotted in the image
}

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface Recipe {
  id: string; // unique identifier
  title: string;
  description: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  prepTimeMinutes: number;
  calories: number;
  ingredients: Ingredient[];
  miseEnPlace?: string[]; // New field for prep steps
  steps: string[];
  tags: string[]; // e.g., "Vegetarian", "Keto"
}

export interface DietaryFilter {
  id: string;
  label: string;
  active: boolean;
}

export type AppView = 'home' | 'recipes' | 'cooking' | 'shopping';

export interface AnalysisResult {
  detectedIngredients: string[];
  recipes: Recipe[];
}