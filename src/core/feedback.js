// Compatibility categories are explicit buckets; old data gets no invented percent.
export function difficultyCategory(percent){return percent<40?'too_easy':percent>60?'too_hard':'good';}
